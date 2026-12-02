import type { ReactNode } from "react";
import { Navigate, useRouterState } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { slugDeRuta } from "@/lib/empresa-ruta";
import { Acceso } from "@/components/Acceso";
import { AppCliente } from "@/components/AppCliente";

// Decide qué ve cada persona:
//  · sin sesión            -> pantalla de acceso
//  · cliente               -> área del cliente (productos y solicitudes)
//  · admin o usuario       -> la aplicación completa de su empresa
// La seguridad real está en la base (RLS): aunque alguien cambie la dirección en el
// navegador, la base no le entrega datos de personal.
export function PuertaDeAcceso({ children }: { children: ReactNode }) {
  const { cargando, sesion, perfil, esPersonal, esSuperadmin, salir } = useAuth();
  const ruta = useRouterState({ select: (st) => st.location.pathname });

  if (cargando) {
    return (
      <div className="mx-auto flex min-h-screen w-full max-w-md items-center justify-center px-5">
        <p className="text-sm text-muted-foreground">Cargando…</p>
      </div>
    );
  }

  if (!sesion) return <Acceso />;

  // Con sesión, el enlace /slug no tiene página propia: va al inicio
  if (slugDeRuta(ruta)) return <Navigate to="/" replace />;

  if (!perfil) return <Aviso texto="Tu cuenta todavía no tiene un rol asignado. Avísale al administrador de tu empresa." salir={salir} />;

  if (!perfil.activo) return <Aviso texto="Tu cuenta está desactivada. Habla con el administrador de tu empresa." salir={salir} />;

  if (perfil.empresaEstado === "suspendida")
    return <Aviso texto="El acceso de tu empresa está suspendido. Comunícate con el soporte del servicio." salir={salir} />;

  // El panel del superadmin llega en el paso 6
  if (esSuperadmin)
    return <Aviso texto="Sesión de superadministrador. El panel de empresas llega en el paso 6." salir={salir} />;

  if (!esPersonal) return <AppCliente />;

  return <>{children}</>;
}

function Aviso({ texto, salir }: { texto: string; salir: () => Promise<void> }) {
  return (
    <div className="mx-auto min-h-screen w-full max-w-md space-y-4 px-5 py-10">
      <p className="rounded-2xl bg-destructive/10 px-4 py-4 text-sm font-bold text-destructive">{texto}</p>
      <button
        type="button"
        onClick={salir}
        className="h-14 w-full rounded-2xl border-2 border-primary bg-card text-base font-bold text-primary"
      >
        Cerrar sesión
      </button>
    </div>
  );
}
