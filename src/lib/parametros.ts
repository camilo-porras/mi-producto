// Parámetros de cada empresa (empresas.config, jsonb). El paso 5 del SQL llena todos;
// aquí se leen con valores por defecto por si a una empresa le falta alguno.

export type Parametros = {
  stockBajo: number;
  diasAnalisis: number;
  margenProduccion: number;
  pedidoGrandeMin: number;
  pedidoGrandeFraccion: number;
  formasPago: string[];
  moneda: string;
  locale: string;
  zonaHoraria: string;
  descripcionNegocio: string;
  tonoIa: string;
  comprobanteDespedida: string;
  usuarioPuedeAnular: boolean;
  usuarioPuedeVerCierre: boolean;
};

export const PARAMETROS_POR_DEFECTO: Parametros = {
  stockBajo: 5,
  diasAnalisis: 30,
  margenProduccion: 1.2,
  pedidoGrandeMin: 5,
  pedidoGrandeFraccion: 0.5,
  formasPago: ["efectivo", "transferencia"],
  moneda: "COP",
  locale: "es-CO",
  zonaHoraria: "America/Bogota",
  descripcionNegocio: "",
  tonoIa: "Cercano y respetuoso, español de Colombia",
  comprobanteDespedida: "¡Gracias por su compra!",
  usuarioPuedeAnular: false,
  usuarioPuedeVerCierre: false,
};

type Crudo = Record<string, unknown>;

const num = (v: unknown, def: number, min: number, max: number) => {
  const n = typeof v === "number" ? v : Number(v);
  return Number.isFinite(n) && n >= min && n <= max ? n : def;
};
const txt = (v: unknown, def: string, max = 300) =>
  typeof v === "string" ? v.trim().slice(0, max) : def;
const bool = (v: unknown, def: boolean) => (typeof v === "boolean" ? v : def);

// Convierte el jsonb de la base en Parametros válidos (nunca lanza error).
export function leerParametros(config: unknown): Parametros {
  const c = (config && typeof config === "object" ? config : {}) as Crudo;
  const d = PARAMETROS_POR_DEFECTO;
  const formas = Array.isArray(c["formas_pago"])
    ? c["formas_pago"]
        .filter((f): f is string => typeof f === "string")
        .map((f) => f.trim().toLowerCase())
        .filter(Boolean)
    : [];
  return {
    stockBajo: Math.round(num(c["stock_bajo"], d.stockBajo, 0, 100000)),
    diasAnalisis: Math.round(num(c["dias_analisis"], d.diasAnalisis, 1, 365)),
    margenProduccion: num(c["margen_produccion"], d.margenProduccion, 1, 10),
    pedidoGrandeMin: Math.round(num(c["pedido_grande_min"], d.pedidoGrandeMin, 1, 100000)),
    pedidoGrandeFraccion: num(c["pedido_grande_fraccion"], d.pedidoGrandeFraccion, 0.01, 1),
    formasPago: formas.length > 0 ? Array.from(new Set(formas)) : d.formasPago,
    moneda: txt(c["moneda"], d.moneda, 3).toUpperCase() || d.moneda,
    locale: txt(c["locale"], d.locale, 20) || d.locale,
    zonaHoraria: txt(c["zona_horaria"], d.zonaHoraria, 60) || d.zonaHoraria,
    descripcionNegocio: txt(c["descripcion_negocio"], d.descripcionNegocio),
    tonoIa: txt(c["tono_ia"], d.tonoIa),
    comprobanteDespedida: txt(c["comprobante_despedida"], d.comprobanteDespedida, 120),
    usuarioPuedeAnular: bool(c["usuario_puede_anular"], d.usuarioPuedeAnular),
    usuarioPuedeVerCierre: bool(c["usuario_puede_ver_cierre"], d.usuarioPuedeVerCierre),
  };
}

// Igual que forma_pago_inicial() en la base: "efectivo" -> "Efectivo"
export const capitalizar = (s: string) => (s ? s.charAt(0).toUpperCase() + s.slice(1) : s);

// El formato de dinero se fija cuando carga la empresa (ver EmpresaProvider).
let formato = { moneda: "COP", locale: "es-CO" };
export const fijarFormatoDinero = (moneda: string, locale: string) => {
  formato = { moneda, locale };
};
export function formatearDinero(valor: number): string {
  const v = Math.round(valor);
  if (formato.moneda === "COP") return "$" + v.toLocaleString("es-CO", { maximumFractionDigits: 0 });
  try {
    return new Intl.NumberFormat(formato.locale, {
      style: "currency",
      currency: formato.moneda,
      maximumFractionDigits: 0,
    }).format(v);
  } catch {
    return "$" + v.toLocaleString("es-CO", { maximumFractionDigits: 0 });
  }
}
