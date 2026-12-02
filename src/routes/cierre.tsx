import { createFileRoute, Link } from "@tanstack/react-router";
import { formatoPesos, usePedidos, resumenLineas } from "@/lib/pedidos";
import { MarcaEmpresa } from "@/components/MarcaEmpresa";
import { useParametros } from "@/lib/empresa";
import { useAuth } from "@/lib/auth";

export const Route = createFileRoute("/cierre")({
  head: () => ({
    meta: [
      { title: "Cierre de caja | Tauro Control" },
      {
        name: "description",
        content:
          "Resumen del día: dinero recibido por cada forma de pago, con pedidos entregados y pendientes.",
      },
      { property: "og:title", content: "Cierre de caja | Tauro Control" },
      { property: "og:description", content: "Cuánto dinero entró hoy en el negocio." },
    ],
  }),
  component: Cierre,
});

function Cierre() {
  const { pedidos } = usePedidos();
  const { formasPago, usuarioPuedeVerCierre } = useParametros();
  const { esAdmin } = useAuth();
  if (!esAdmin && !usuarioPuedeVerCierre) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-semibold">Cierre de caja</h1>
        <p className="text-sm text-muted-foreground">
          Tu empresa dejó el cierre de caja solo para el administrador.
        </p>
        <Link to="/" className="superficie-cuero rounded-2xl px-6 py-4 font-bold">
          Volver a pedidos
        </Link>
      </div>
    );
  }
  const total = (lista: typeof pedidos) => lista.reduce((s, p) => s + p.total, 0);

  const entregados = pedidos.filter((p) => p.entregado);
  const pendientes = pedidos.filter((p) => !p.entregado);
  // Una fila por cada forma de pago de la empresa (y las que aparezcan en pedidos viejos)
  const formas = Array.from(new Set([...formasPago, ...entregados.map((p) => p.formaPago)]));
  const porForma = formas.map((f) => ({
    forma: f,
    total: total(entregados.filter((p) => p.formaPago === f)),
  }));
  const recibido = porForma.reduce((s, x) => s + x.total, 0);

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl pb-10">
      <header className="superficie-cuero relative rounded-b-4xl px-5 md:px-8 pb-8 pt-8">
        <MarcaEmpresa className="pointer-events-none absolute right-5 top-7 h-20 w-20 md:right-8 object-contain" />
        <Link to="/" className="inline-block py-1 text-sm text-accent">
          ← Volver a pedidos
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Cierre de caja</h1>
        <div className="mt-5 rounded-2xl bg-background/15 p-4 backdrop-blur">
          <p className="text-sm text-accent">Dinero recibido hoy</p>
          <p className="mt-1 text-4xl font-bold">{formatoPesos(recibido)}</p>
        </div>
      </header>

      <main className="mx-auto grid max-w-4xl grid-cols-1 gap-4 px-5 py-6 md:grid-cols-2 md:px-8">
        {porForma.map((x) => (
          <div key={x.forma} className="tarjeta-cuero flex items-center justify-between p-5">
            <span className="text-lg font-semibold capitalize">{x.forma}</span>
            <span className="text-2xl font-bold text-primary">{formatoPesos(x.total)}</span>
          </div>
        ))}

        <div className="grid grid-cols-2 gap-4 md:col-span-2">
          <div className="tarjeta-cuero p-5 text-center">
            <p className="text-4xl font-bold text-exito">{entregados.length}</p>
            <p className="mt-1 text-sm font-semibold text-muted-foreground">Entregados</p>
          </div>
          <div className="tarjeta-cuero p-5 text-center">
            <p className="text-4xl font-bold text-primary">{pendientes.length}</p>
            <p className="mt-1 text-sm font-semibold text-muted-foreground">Pendientes</p>
          </div>
        </div>

        <div className="tarjeta-cuero min-w-0 p-5 md:col-span-2">
          <h2 className="text-lg font-semibold">Por cobrar (pendientes)</h2>
          <p className="mt-2 text-2xl font-bold text-primary">{formatoPesos(total(pendientes))}</p>
          <ul className="mt-3 space-y-2 text-sm text-muted-foreground">
            {pendientes.length === 0 ? (
              <li>Todo entregado. ¡Buen día de trabajo!</li>
            ) : (
              pendientes.map((p) => (
                <li key={p.id} className="flex min-w-0 justify-between gap-3">
                  <span className="truncate">
                    {p.cliente} · {resumenLineas(p)}
                  </span>
                  <span className="font-semibold">{formatoPesos(p.total)}</span>
                </li>
              ))
            )}
          </ul>
        </div>
      </main>
    </div>
  );
}
