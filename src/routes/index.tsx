import { createFileRoute, Link } from "@tanstack/react-router";
import { formatoPesos, resumenLineas, usePedidos } from "@/lib/pedidos";
import { useAuth } from "@/lib/auth";
import { useEmpresa } from "@/lib/empresa";
import { MarcaEmpresa } from "@/components/MarcaEmpresa";
import { AlertasIA } from "@/components/AlertasIA";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "Pedidos | Tauro Control" },
      {
        name: "description",
        content:
          "Registra pedidos, genera comprobantes y controla entregas e inventario desde el celular.",
      },
      { property: "og:title", content: "Pedidos | Tauro Control" },
      {
        property: "og:description",
        content: "Pedidos, comprobantes y cierre de caja para tu negocio.",
      },
    ],
  }),
  component: Inicio,
});

function Inicio() {
  const { pedidos, productos } = usePedidos();
  const { empresa } = useEmpresa();
  const { stockBajo } = empresa.parametros;
  const { perfil, salir } = useAuth();
  const porAgotarse = productos.filter((p) => p.disponible <= stockBajo).length;
  // Primero las solicitudes por confirmar, luego los pendientes y al final los entregados
  const grupo = (p: { solicitado: boolean; entregado: boolean }) =>
    p.solicitado ? 0 : p.entregado ? 2 : 1;
  const ordenados = [...pedidos].sort((a, b) => grupo(a) - grupo(b));
  const solicitudes = pedidos.filter((p) => p.solicitado).length;
  const pendientes = pedidos.filter((p) => !p.entregado && !p.solicitado);
  const totalPendiente = pendientes.reduce((s, p) => s + p.total, 0);

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl pb-32">
      <header className="superficie-cuero relative rounded-b-4xl px-5 md:px-8 pb-8 pt-8">
        <MarcaEmpresa className="pointer-events-none absolute right-5 top-7 h-20 w-20 md:right-8 object-contain" />
        <p className="text-sm uppercase tracking-widest text-accent">{empresa.nombre}</p>
        <h1 className="mt-1 pr-24 text-3xl font-semibold">{empresa.nombreApp} — Pedidos</h1>
        <p className="mt-2 pr-24 text-sm text-accent">
          Sesión: {perfil?.nombre} ·{" "}
          <button type="button" onClick={salir} className="font-semibold underline">
            Salir
          </button>
        </p>
        <div className="mt-6 rounded-2xl bg-background/15 p-4 backdrop-blur">
          <p className="text-sm text-accent">Pedidos pendientes hoy</p>
          <div className="mt-1 flex items-end justify-between">
            <span className="text-4xl font-bold">{pendientes.length}</span>
            <span className="text-lg font-semibold">{formatoPesos(totalPendiente)}</span>
          </div>
        </div>
      </header>

      <main className="px-5 md:px-8">
        {solicitudes > 0 ? (
          <p
            role="status"
            className="mt-6 rounded-2xl bg-accent px-4 py-3 text-sm font-bold text-accent-foreground"
          >
            {solicitudes === 1
              ? "1 solicitud de cliente por confirmar"
              : `${solicitudes} solicitudes de clientes por confirmar`}
          </p>
        ) : null}

        {porAgotarse > 0 ? (
          <Link
            to="/inventario"
            role="alert"
            className="mt-6 block rounded-2xl bg-destructive/10 px-4 py-3 text-sm font-bold text-destructive"
          >
            {porAgotarse === 1
              ? "1 producto con stock bajo"
              : `${porAgotarse} productos con stock bajo`}{" "}
            · Ver inventario
          </Link>
        ) : null}

        <AlertasIA />

        <div className="mt-6">
          <h2 className="text-xl font-semibold">Pedidos del día</h2>
        </div>

        <ul className="mt-4 grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
          {ordenados.map((p) => {
            const totalPedido = p.total;
            const esPendienteAlto = !p.entregado && !p.solicitado && totalPedido > 50000;

            return (
              <li key={p.id}>
                <Link
                  to="/comprobante/$id"
                  params={{ id: p.id }}
                  className="tarjeta-cuero flex items-center justify-between gap-3 p-4"
                >
                  <div className="min-w-0">
                    <p className="truncate text-lg font-semibold">{p.cliente}</p>
                    <p className="truncate text-sm text-muted-foreground">{resumenLineas(p)}</p>
                    <span
                      className={`mt-2 inline-block rounded-full px-3 py-1 text-xs font-bold ${
                        p.entregado
                          ? "bg-muted text-muted-foreground"
                          : p.solicitado
                            ? "border-2 border-primary bg-card text-primary"
                            : "bg-accent text-accent-foreground"
                      }`}
                    >
                      {p.entregado ? "Entregado" : p.solicitado ? "Por confirmar" : "Pendiente"}
                    </span>
                  </div>
                  <span
                    className={`shrink-0 text-lg font-bold ${
                      esPendienteAlto ? "text-destructive" : "text-primary"
                    }`}
                  >
                    {p.solicitado && totalPedido === 0 ? "Sin precio" : formatoPesos(totalPedido)}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </main>

      <div className="barra-accion">
        <Link
          to="/nuevo"
          className="superficie-cuero mx-auto flex h-16 items-center justify-center rounded-2xl text-xl font-bold shadow-lg md:max-w-sm"
        >
          + Nuevo pedido
        </Link>
      </div>
    </div>
  );
}
