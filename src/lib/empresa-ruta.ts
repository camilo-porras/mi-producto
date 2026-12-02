// Primer tramo de la ruta que NO es una página de la app: es el slug de una empresa.
// Ejemplo: /tauro -> "tauro". Si agregas una ruta nueva en src/routes, agrégala aquí
// y en la restricción empresas_slug_reservado_check de la base.
export const RUTAS_APP = new Set([
  "anulados",
  "asistente",
  "cierre",
  "clientes",
  "comprobante",
  "editar",
  "inventario",
  "nuevo",
  "nuevo-producto",
  "parametros",
  "producto",
  "stock",
]);

export function slugDeRuta(pathname: string): string | null {
  const tramos = pathname.split("/").filter(Boolean);
  if (tramos.length !== 1) return null;
  const s = (tramos[0] ?? "").toLowerCase();
  if (RUTAS_APP.has(s) || !/^[a-z0-9-]+$/.test(s)) return null;
  return s;
}
