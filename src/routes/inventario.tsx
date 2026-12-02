import { createFileRoute, Link } from "@tanstack/react-router";
import { formatoPesos, usePedidos } from "@/lib/pedidos";
import { useParametros } from "@/lib/empresa";
import { MarcaEmpresa } from "@/components/MarcaEmpresa";

export const Route = createFileRoute("/inventario")({
  head: () => ({
    meta: [
      { title: "Inventario | Tauro Control" },
      {
        name: "description",
        content: "Consulta el stock disponible de cada producto y las alertas de stock bajo.",
      },
    ],
  }),
  component: Inventario,
});

function Inventario() {
  const { productos, cargando } = usePedidos();
  const { stockBajo } = useParametros();
  const ordenados = [...productos].sort((a, b) => a.disponible - b.disponible);
  const porAgotarse = productos.filter((p) => p.disponible <= stockBajo).length;

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl pb-48 md:pb-32">
      <header className="superficie-cuero relative rounded-b-4xl px-5 md:px-8 pb-8 pt-8">
        <MarcaEmpresa className="pointer-events-none absolute right-5 top-7 h-20 w-20 md:right-8 object-contain" />
        <Link to="/" className="inline-block py-1 text-sm text-accent">
          ← Volver a pedidos
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Inventario</h1>
        <p className="mt-1 pr-24 text-sm text-accent">Lo que realmente puedes ofrecer hoy</p>
      </header>

      <main className="px-5 py-6 md:px-8">
        {porAgotarse > 0 ? (
          <p
            role="alert"
            className="rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-bold text-destructive"
          >
            {porAgotarse === 1
              ? "1 producto con stock bajo"
              : `${porAgotarse} productos con stock bajo`}
          </p>
        ) : null}

        {cargando ? (
          <p className="mt-4 text-sm text-muted-foreground">Cargando inventario…</p>
        ) : productos.length === 0 ? (
          <p className="mt-4 text-sm text-muted-foreground">No hay productos registrados.</p>
        ) : (
          <ul className="tarjeta-cuero mt-4 divide-y divide-border md:hidden">
            {ordenados.map((p) => (
              <li key={p.id} className="flex items-center justify-between gap-3 px-4 py-3">
                <div className="min-w-0">
                  <p className="truncate">{p.nombre}</p>
                  <p className="text-xs text-muted-foreground">
                    {p.precio > 0 ? formatoPesos(p.precio) : "Sin precio"} ·{" "}
                    <Link
                      to="/producto/$id"
                      params={{ id: p.id }}
                      className="font-semibold text-primary underline"
                    >
                      Editar
                    </Link>
                  </p>
                  {p.comprometido > 0 ? (
                    <p className="text-xs text-muted-foreground">
                      {p.stock} en bodega · {p.comprometido} apartado
                      {p.comprometido === 1 ? "" : "s"} por pedidos
                    </p>
                  ) : null}
                </div>
                <span className="flex shrink-0 items-center gap-2">
                  {p.disponible <= stockBajo ? (
                    <span
                      className={`rounded-full px-3 py-1 text-xs font-bold ${
                        p.disponible === 0
                          ? "bg-destructive text-destructive-foreground"
                          : "bg-destructive/10 text-destructive"
                      }`}
                    >
                      {p.disponible === 0 ? "Agotado" : "Stock bajo"}
                    </span>
                  ) : null}
                  <span className="text-lg font-bold text-primary">{p.disponible}</span>
                </span>
              </li>
            ))}
          </ul>
        )}

        {!cargando && productos.length > 0 ? (
          <div className="tarjeta-cuero mt-4 hidden overflow-x-auto md:block">
            <table className="w-full text-left">
              <thead className="border-b border-border text-sm text-muted-foreground">
                <tr>
                  <th className="px-5 py-3 font-bold">Producto</th>
                  <th className="px-5 py-3 font-bold">Precio</th>
                  <th className="px-5 py-3 text-right font-bold">En bodega</th>
                  <th className="px-5 py-3 text-right font-bold">Apartados</th>
                  <th className="px-5 py-3 text-right font-bold">Disponible</th>
                  <th className="px-5 py-3 font-bold">Estado</th>
                  <th className="px-5 py-3" />
                </tr>
              </thead>
              <tbody className="divide-y divide-border">
                {ordenados.map((p) => (
                  <tr key={p.id}>
                    <td className="px-5 py-3 font-semibold">{p.nombre}</td>
                    <td className="px-5 py-3">
                      {p.precio > 0 ? formatoPesos(p.precio) : "Sin precio"}
                    </td>
                    <td className="px-5 py-3 text-right">{p.stock}</td>
                    <td className="px-5 py-3 text-right">{p.comprometido}</td>
                    <td className="px-5 py-3 text-right text-lg font-bold text-primary">
                      {p.disponible}
                    </td>
                    <td className="px-5 py-3">
                      {p.disponible <= stockBajo ? (
                        <span
                          className={`rounded-full px-3 py-1 text-xs font-bold ${
                            p.disponible === 0
                              ? "bg-destructive text-destructive-foreground"
                              : "bg-destructive/10 text-destructive"
                          }`}
                        >
                          {p.disponible === 0 ? "Agotado" : "Stock bajo"}
                        </span>
                      ) : (
                        <span className="text-sm text-muted-foreground">Normal</span>
                      )}
                    </td>
                    <td className="px-5 py-3 text-right">
                      <Link
                        to="/producto/$id"
                        params={{ id: p.id }}
                        className="font-semibold text-primary underline"
                      >
                        Editar
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        ) : null}
      </main>

      <div className="barra-accion">
        <div className="mx-auto grid max-w-2xl gap-3 md:grid-cols-2">
          <Link
            to="/stock"
            className="superficie-cuero flex h-16 items-center justify-center rounded-2xl text-xl font-bold shadow-lg"
          >
            Registrar entrada o salida
          </Link>
          <Link
            to="/nuevo-producto"
            className="flex h-14 items-center justify-center rounded-2xl border-2 border-primary bg-card text-lg font-bold text-primary"
          >
            + Agregar producto
          </Link>
        </div>
      </div>
    </div>
  );
}
