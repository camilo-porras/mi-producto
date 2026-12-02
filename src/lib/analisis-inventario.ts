// Lógica de negocio de la función IA: se calcula en CÓDIGO (exacto, gratis y al instante).
// Gemini no calcula nada: solo redacta y prioriza a partir de estos números.
import type { Pedido, ProductoVista } from "@/lib/pedidos";
import type { Parametros } from "@/lib/parametros";

// Las reglas (stock bajo, días de análisis, margen, pedido "muy grande") ya no están fijas:
// son parámetros de cada empresa (ver lib/parametros.ts y empresas.config).
// Se muestran como máximo estos productos (solo los relevantes viajan a Gemini).
// El plan de la empresa puede bajar este tope (max_productos_ia); el servidor lo vuelve a aplicar.
export const MAX_PRODUCTOS_IA = 10;

export type AlertaPedidoGrande = {
  pedidoId: string;
  cliente: string;
  productoId: string;
  producto: string;
  cantidad: number;
  stock: number;
};

export type SugerenciaProduccion = {
  productoId: string;
  producto: string;
  stock: number;
  disponible: number;
  comprometido: number;
  vendido30d: number;
  producir: number;
};

const esPendiente = (p: Pedido) => !p.entregado && !p.solicitado;

// Pedido pendiente grande que dejó un producto sin unidades disponibles.
export function detectarAlertas(
  productos: ProductoVista[],
  pedidos: Pedido[],
  par: Pick<Parametros, "pedidoGrandeMin" | "pedidoGrandeFraccion">,
): AlertaPedidoGrande[] {
  const pendientes = pedidos.filter(esPendiente);
  const alertas: AlertaPedidoGrande[] = [];

  for (const prod of productos) {
    if (prod.disponible !== 0 || prod.comprometido <= 0) continue;

    // La línea más grande de este producto entre los pedidos pendientes.
    let mayor: { pedido: Pedido; cantidad: number } | null = null;
    for (const ped of pendientes) {
      for (const l of ped.lineas) {
        if (l.productoId === prod.id && (!mayor || l.cantidad > mayor.cantidad)) {
          mayor = { pedido: ped, cantidad: l.cantidad };
        }
      }
    }
    if (!mayor) continue;

    const esGrande =
      mayor.cantidad >= par.pedidoGrandeMin && mayor.cantidad >= prod.stock * par.pedidoGrandeFraccion;
    if (!esGrande) continue;

    alertas.push({
      pedidoId: mayor.pedido.id,
      cliente: mayor.pedido.cliente,
      productoId: prod.id,
      producto: prod.nombre,
      cantidad: mayor.cantidad,
      stock: prod.stock,
    });
  }
  return alertas;
}

// Productos con stock bajo/agotado + cuánto fabricar el próximo mes.
export function calcularSugerencias(
  productos: ProductoVista[],
  pedidos: Pedido[],
  par: Pick<Parametros, "stockBajo" | "diasAnalisis" | "margenProduccion">,
): SugerenciaProduccion[] {
  const desde = Date.now() - par.diasAnalisis * 24 * 60 * 60 * 1000;
  const vendido = new Map<string, number>();
  for (const ped of pedidos) {
    if (!ped.entregado) continue;
    // La base guarda la fecha de creación del pedido; se usa como aproximación de la venta.
    if (new Date(ped.fecha).getTime() < desde) continue;
    for (const l of ped.lineas) vendido.set(l.productoId, (vendido.get(l.productoId) ?? 0) + l.cantidad);
  }

  return productos
    .filter((p) => p.disponible <= par.stockBajo)
    .map((p) => {
      const vendido30d = vendido.get(p.id) ?? 0;
      // Meta del próximo mes: lo vendido + margen, y nunca menos que "stock bajo + 1"
      // para que el producto no vuelva a quedar en cero. (vendido30d: nombre histórico; son los últimos diasAnalisis días)
      const meta = Math.max(Math.ceil(vendido30d * par.margenProduccion), par.stockBajo + 1);
      return {
        productoId: p.id,
        producto: p.nombre,
        stock: p.stock,
        disponible: p.disponible,
        comprometido: p.comprometido,
        vendido30d,
        producir: Math.max(meta - p.disponible, 0),
      };
    })
    .sort((a, b) => a.disponible - b.disponible || b.vendido30d - a.vendido30d)
    .slice(0, MAX_PRODUCTOS_IA);
}
