import type { ReactNode } from "react";
import { Link, useRouterState } from "@tanstack/react-router";
import { Banknote, ClipboardList, Package, Settings, Sparkles, Users, XCircle } from "lucide-react";
import { useAuth } from "@/lib/auth";
import { useEmpresa } from "@/lib/empresa";
import { MarcaEmpresa } from "@/components/MarcaEmpresa";

// Solo diseño: menú de navegación del personal (admin y usuario).
//  · Celular y tablet  -> barra de pestañas fija abajo
//  · Computador (lg+)  -> barra lateral a la izquierda
type Item = {
  to: "/" | "/inventario" | "/clientes" | "/anulados" | "/cierre" | "/asistente" | "/parametros";
  etiqueta: string;
  icono: typeof Package;
  // Rutas "hijas" que también deben marcar este ítem como activo
  incluye?: string[];
};

const ITEMS: Item[] = [
  {
    to: "/",
    etiqueta: "Pedidos",
    icono: ClipboardList,
    incluye: ["/nuevo", "/comprobante", "/editar"],
  },
  { to: "/inventario", etiqueta: "Inventario", icono: Package, incluye: ["/stock", "/producto", "/nuevo-producto"] },
  { to: "/clientes", etiqueta: "Clientes", icono: Users },
  { to: "/anulados", etiqueta: "Anulados", icono: XCircle },
  { to: "/cierre", etiqueta: "Cierre", icono: Banknote },
  { to: "/asistente", etiqueta: "Asistente", icono: Sparkles },
  { to: "/parametros", etiqueta: "Parámetros", icono: Settings },
];

export function NavegacionPersonal({ children }: { children: ReactNode }) {
  const { perfil, esAdmin, salir } = useAuth();
  const { empresa } = useEmpresa();
  // El cierre es del admin; el usuario lo ve solo si la empresa lo permite (usuario_puede_ver_cierre)
  const puedeVerCierre = esAdmin || empresa.parametros.usuarioPuedeVerCierre;
  const items = ITEMS.filter((i) => {
    if (i.to === "/cierre") return puedeVerCierre;
    if (i.to === "/parametros") return esAdmin; // solo el admin cambia los parámetros
    return true;
  });
  const ruta = useRouterState({ select: (s) => s.location.pathname });

  const activo = (i: Item) => {
    if (i.to === "/") return ruta === "/" || (i.incluye ?? []).some((r) => ruta.startsWith(r));
    return ruta.startsWith(i.to) || (i.incluye ?? []).some((r) => ruta.startsWith(r));
  };

  return (
    <>
      {/* Barra lateral: solo computador */}
      <aside className="superficie-cuero fixed inset-y-0 left-0 z-40 hidden w-60 flex-col px-4 py-6 lg:flex">
        <div className="relative flex flex-col items-center px-2 pb-6 text-center">
          <MarcaEmpresa className="h-20 w-20 object-contain" />
          <p className="mt-2 text-xs uppercase tracking-widest text-accent">{empresa.nombre}</p>
          <p className="text-lg font-semibold">{empresa.nombreApp}</p>
        </div>

        <nav aria-label="Navegación principal" className="flex-1 space-y-1">
          {items.map((i) => {
            const Icono = i.icono;
            return (
              <Link
                key={i.to}
                to={i.to}
                className={`flex h-12 items-center gap-3 rounded-2xl px-4 text-base font-bold transition-colors ${
                  activo(i)
                    ? "bg-accent text-accent-foreground"
                    : "text-primary-foreground/90 hover:bg-background/15"
                }`}
              >
                <Icono className="h-5 w-5" aria-hidden="true" />
                {i.etiqueta}
              </Link>
            );
          })}
        </nav>

        <div className="border-t border-background/20 pt-4 text-sm">
          <p className="truncate text-accent">Sesión: {perfil?.nombre}</p>
          <button type="button" onClick={salir} className="mt-1 py-1 font-semibold underline">
            Salir
          </button>
        </div>
      </aside>

      {/* Barra inferior: celular y tablet */}
      <nav
        aria-label="Navegación principal"
        className="fixed inset-x-0 bottom-0 z-40 border-t border-border bg-card pb-[env(safe-area-inset-bottom)] shadow-[0_-4px_16px_rgba(0,0,0,0.06)] lg:hidden"
      >
        <ul className="mx-auto grid h-16 max-w-3xl grid-flow-col auto-cols-fr">
          {items.map((i) => {
            const Icono = i.icono;
            const on = activo(i);
            return (
              <li key={i.to}>
                <Link
                  to={i.to}
                  aria-current={on ? "page" : undefined}
                  className={`flex h-16 flex-col items-center justify-center gap-0.5 text-[11px] font-bold ${
                    on ? "text-primary" : "text-muted-foreground"
                  }`}
                >
                  <span
                    className={`flex h-7 w-12 items-center justify-center rounded-full ${
                      on ? "bg-accent" : ""
                    }`}
                  >
                    <Icono className="h-5 w-5" aria-hidden="true" />
                  </span>
                  {i.etiqueta}
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      {/* Contenido: deja espacio para la barra lateral (lg) o la barra inferior (celular) */}
      <div className="pb-20 lg:pb-0 lg:pl-60">{children}</div>
    </>
  );
}
