import { createFileRoute, Link } from "@tanstack/react-router";
import { formatoPesos, resumenLineas, usePedidos } from "@/lib/pedidos";
import { MarcaEmpresa } from "@/components/MarcaEmpresa";

export const Route = createFileRoute("/anulados")({
  head: () => ({
    meta: [
      { title: "Pedidos anulados | Tauro Control" },
      {
        name: "description",
        content: "Consulta los pedidos anulados, quién los anuló y el motivo.",
      },
    ],
  }),
  component: Anulados,
});

const fechaCorta = (iso: string) =>
  new Date(iso).toLocaleString("es-CO", {
    day: "numeric",
    month: "short",
    hour: "numeric",
    minute: "2-digit",
  });

function Anulados() {
  const { anulados, cargando } = usePedidos();

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl pb-10">
      <header className="superficie-cuero relative rounded-b-4xl px-5 md:px-8 pb-8 pt-8">
        <MarcaEmpresa className="pointer-events-none absolute right-5 top-7 h-20 w-20 md:right-8 object-contain" />
        <Link to="/" className="inline-block py-1 text-sm text-accent">
          ← Volver a pedidos
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Pedidos anulados</h1>
        <p className="mt-1 text-sm text-accent">
          {anulados.length === 1 ? "1 pedido anulado" : `${anulados.length} pedidos anulados`}
        </p>
      </header>

      <main className="px-5 py-6 md:px-8">
        {cargando ? (
          <p className="text-sm text-muted-foreground">Cargando pedidos anulados…</p>
        ) : anulados.length === 0 ? (
          <p className="text-sm text-muted-foreground">Todavía no hay pedidos anulados.</p>
        ) : (
          <ul className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
            {anulados.map((a) => (
              <li key={a.id} className="tarjeta-cuero p-4">
                <div className="flex items-start justify-between gap-3">
                  <div className="min-w-0">
                    <p className="text-lg font-semibold">{a.cliente}</p>
                    <p className="text-sm text-muted-foreground">{resumenLineas(a)}</p>
                  </div>
                  <p className="shrink-0 text-lg font-bold text-muted-foreground line-through">
                    {formatoPesos(a.total)}
                  </p>
                </div>
                <div className="mt-3 space-y-1 border-t border-border pt-3 text-sm">
                  <p>
                    <span className="font-bold">Anulado por: </span>
                    {a.anuladoPor}
                  </p>
                  <p>
                    <span className="font-bold">Motivo: </span>
                    {a.motivo}
                  </p>
                  <p className="text-xs text-muted-foreground">{fechaCorta(a.anuladoEn)}</p>
                </div>
              </li>
            ))}
          </ul>
        )}
      </main>
    </div>
  );
}
