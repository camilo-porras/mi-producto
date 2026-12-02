import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { useRouterState } from "@tanstack/react-router";
import { supabase } from "@/lib/supabase";
import { useAuth } from "@/lib/auth";
import { slugDeRuta } from "@/lib/empresa-ruta";

export type Empresa = {
  slug: string | null;
  nombre: string;
  nombreApp: string;
  logoUrl: string | null;
  colorPrincipal: string | null;
  colorAcento: string | null;
};

type Ctx = {
  empresa: Empresa;
  slug: string | null;
  estado: "cargando" | "lista" | "no-encontrada";
};

const PRODUCTO = "Tauro Control";
const POR_DEFECTO: Empresa = {
  slug: null,
  nombre: PRODUCTO,
  nombreApp: PRODUCTO,
  logoUrl: null,
  colorPrincipal: null,
  colorAcento: null,
};
const LLAVE_SLUG = "tauro:empresa";

const EmpresaContext = createContext<Ctx | null>(null);

const esHex = (c: string | null): c is string => !!c && /^#[0-9a-fA-F]{6}$/.test(c);

// Texto claro u oscuro según el brillo del color de fondo
const textoSobre = (hex: string) => {
  const n = parseInt(hex.slice(1), 16);
  const [r, g, b] = [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  return 0.299 * r + 0.587 * g + 0.114 * b > 150 ? "#1c1917" : "#fffaf3";
};

type Fila = {
  slug: string;
  nombre: string;
  logo_url: string | null;
  color_principal: string | null;
  color_acento: string | null;
  nombre_app: string | null;
};

const aEmpresa = (f: Fila): Empresa => ({
  slug: f.slug,
  nombre: f.nombre,
  nombreApp: f.nombre_app?.trim() || PRODUCTO,
  logoUrl: f.logo_url,
  colorPrincipal: f.color_principal,
  colorAcento: f.color_acento,
});

// Qué marca se muestra:
//  · con sesión  -> la empresa del perfil (la lee con RLS: solo puede leer la suya)
//  · sin sesión  -> la del enlace (/tauro) o, si no hay, la última que se usó en este equipo
export function EmpresaProvider({ children }: { children: ReactNode }) {
  const { sesion, perfil, cargando: cargandoAuth } = useAuth();
  const ruta = useRouterState({ select: (s) => s.location.pathname });
  const [empresa, setEmpresa] = useState<Empresa>(POR_DEFECTO);
  const [estado, setEstado] = useState<Ctx["estado"]>("cargando");

  const slugEnlace = slugDeRuta(ruta);
  const empresaId = perfil?.empresaId ?? null;

  useEffect(() => {
    if (cargandoAuth) return;
    let vigente = true;
    const fin = (e: Empresa | null) => {
      if (!vigente) return;
      setEmpresa(e ?? POR_DEFECTO);
      setEstado(e ? "lista" : "no-encontrada");
    };

    if (sesion) {
      if (!empresaId) {
        // superadmin (sin empresa): marca del producto
        setEmpresa(POR_DEFECTO);
        setEstado("lista");
        return;
      }
      setEstado("cargando");
      supabase
        .from("empresas")
        .select("slug, nombre, logo_url, color_principal, color_acento, config")
        .eq("id", empresaId)
        .maybeSingle()
        .then(({ data }) => {
          if (!data) return fin(null);
          const cfg = (data.config ?? {}) as { nombre_app?: string };
          fin(aEmpresa({ ...data, nombre_app: cfg.nombre_app ?? null } as Fila));
        });
    } else {
      let slug = slugEnlace;
      if (!slug) {
        try {
          slug = localStorage.getItem(LLAVE_SLUG);
        } catch {
          slug = null;
        }
      }
      if (!slug) {
        setEmpresa(POR_DEFECTO);
        setEstado("lista");
        return;
      }
      setEstado("cargando");
      supabase.rpc("empresa_publica", { p_slug: slug }).then(({ data }) => {
        const fila = (data as Fila[] | null)?.[0];
        if (!fila) return fin(null);
        try {
          localStorage.setItem(LLAVE_SLUG, fila.slug);
        } catch {
          /* sin almacenamiento: no pasa nada */
        }
        fin(aEmpresa(fila));
      });
    }
    return () => {
      vigente = false;
    };
  }, [cargandoAuth, sesion, empresaId, slugEnlace]);

  // Colores de la empresa -> variables CSS (si no define colores, queda el café original)
  useEffect(() => {
    const el = document.documentElement;
    const vars: Record<string, string> = {};
    if (esHex(empresa.colorPrincipal)) {
      const p = empresa.colorPrincipal;
      vars["--primary"] = p;
      vars["--primary-foreground"] = textoSobre(p);
      vars["--cuero"] = p;
      vars["--ring"] = p;
      vars["--gradiente-cuero"] =
        `linear-gradient(135deg, color-mix(in oklab, ${p} 78%, black), ${p})`;
    }
    if (esHex(empresa.colorAcento)) {
      vars["--accent"] = empresa.colorAcento;
      vars["--accent-foreground"] = textoSobre(empresa.colorAcento);
    }
    Object.entries(vars).forEach(([k, v]) => el.style.setProperty(k, v));
    return () => Object.keys(vars).forEach((k) => el.style.removeProperty(k));
  }, [empresa.colorPrincipal, empresa.colorAcento]);

  // Título de la pestaña en la pantalla de acceso (dentro de la app lo pone cada ruta)
  useEffect(() => {
    if (!sesion && estado === "lista") document.title = `${empresa.nombre} · ${empresa.nombreApp}`;
  }, [sesion, estado, empresa.nombre, empresa.nombreApp]);

  const valor = useMemo<Ctx>(
    () => ({ empresa, slug: empresa.slug, estado }),
    [empresa, estado],
  );
  return <EmpresaContext.Provider value={valor}>{children}</EmpresaContext.Provider>;
}

export function useEmpresa() {
  const ctx = useContext(EmpresaContext);
  if (!ctx) throw new Error("useEmpresa debe usarse dentro de EmpresaProvider");
  return ctx;
}
