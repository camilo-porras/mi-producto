import { useEffect, useState, type FormEvent } from "react";
import { createFileRoute, Link } from "@tanstack/react-router";
import { useAuth } from "@/lib/auth";
import { useEmpresa } from "@/lib/empresa";
import { supabase } from "@/lib/supabase";
import { leerParametros, type Parametros } from "@/lib/parametros";
import { MarcaEmpresa } from "@/components/MarcaEmpresa";

export const Route = createFileRoute("/parametros")({
  head: () => ({
    meta: [
      { title: "Parámetros | Tauro Control" },
      { name: "description", content: "Reglas de inventario, pagos, IA y mensajes de tu empresa." },
    ],
  }),
  component: PanelParametros,
});

const etiqueta = "block text-sm font-bold text-muted-foreground mb-2";
const campo =
  "w-full rounded-2xl border border-border bg-card px-4 py-3 text-base outline-none focus:border-primary";
const ayuda = "mt-1 text-xs text-muted-foreground";

// Lo que se edita en pantalla (todo como texto para poder escribir libremente)
type Form = {
  stockBajo: string;
  diasAnalisis: string;
  margenProduccion: string;
  pedidoGrandeMin: string;
  pedidoGrandeFraccion: string;
  formasPago: string;
  moneda: string;
  locale: string;
  zonaHoraria: string;
  descripcionNegocio: string;
  tonoIa: string;
  comprobanteDespedida: string;
  usuarioPuedeAnular: boolean;
  usuarioPuedeVerCierre: boolean;
};

const aForm = (p: Parametros): Form => ({
  stockBajo: String(p.stockBajo),
  diasAnalisis: String(p.diasAnalisis),
  margenProduccion: String(p.margenProduccion),
  pedidoGrandeMin: String(p.pedidoGrandeMin),
  pedidoGrandeFraccion: String(Math.round(p.pedidoGrandeFraccion * 100)), // se edita como %
  formasPago: p.formasPago.join(", "),
  moneda: p.moneda,
  locale: p.locale,
  zonaHoraria: p.zonaHoraria,
  descripcionNegocio: p.descripcionNegocio,
  tonoIa: p.tonoIa,
  comprobanteDespedida: p.comprobanteDespedida,
  usuarioPuedeAnular: p.usuarioPuedeAnular,
  usuarioPuedeVerCierre: p.usuarioPuedeVerCierre,
});

function PanelParametros() {
  const { esAdmin, perfil } = useAuth();
  const { empresa, recargar } = useEmpresa();
  const [f, setF] = useState<Form>(() => aForm(empresa.parametros));
  const [guardando, setGuardando] = useState(false);
  const [mensaje, setMensaje] = useState<{ tipo: "ok" | "error"; texto: string } | null>(null);

  // Si la empresa termina de cargar después de abrir la pantalla, se muestran sus valores
  useEffect(() => {
    setF(aForm(empresa.parametros));
  }, [empresa.parametros]);

  if (!esAdmin) {
    return (
      <div className="mx-auto flex min-h-screen max-w-md flex-col items-center justify-center gap-4 px-6 text-center">
        <h1 className="text-2xl font-semibold">Parámetros</h1>
        <p className="text-sm text-muted-foreground">Solo el administrador puede cambiar los parámetros.</p>
        <Link to="/" className="superficie-cuero rounded-2xl px-6 py-4 font-bold">
          Volver a pedidos
        </Link>
      </div>
    );
  }

  const poner = <K extends keyof Form>(k: K, v: Form[K]) => setF((x) => ({ ...x, [k]: v }));

  const guardar = async (e: FormEvent) => {
    e.preventDefault();
    if (!perfil?.empresaId) return;
    setGuardando(true);
    setMensaje(null);

    // Se valida con las mismas reglas con que la app lee los parámetros: lo inválido se rechaza aquí
    const formas = f.formasPago
      .split(",")
      .map((x) => x.trim().toLowerCase())
      .filter(Boolean);
    if (formas.length === 0) {
      setGuardando(false);
      return setMensaje({ tipo: "error", texto: "Escribe al menos una forma de pago." });
    }
    const nuevo = {
      stock_bajo: Number(f.stockBajo),
      dias_analisis: Number(f.diasAnalisis),
      margen_produccion: Number(f.margenProduccion.replace(",", ".")),
      pedido_grande_min: Number(f.pedidoGrandeMin),
      pedido_grande_fraccion: Number(f.pedidoGrandeFraccion) / 100,
      formas_pago: formas,
      moneda: f.moneda.trim().toUpperCase(),
      locale: f.locale.trim(),
      zona_horaria: f.zonaHoraria.trim(),
      descripcion_negocio: f.descripcionNegocio.trim(),
      tono_ia: f.tonoIa.trim(),
      comprobante_despedida: f.comprobanteDespedida.trim(),
      usuario_puede_anular: f.usuarioPuedeAnular,
      usuario_puede_ver_cierre: f.usuarioPuedeVerCierre,
    };
    const leido = leerParametros(nuevo);
    const revisado = aForm(leido);
    const cambiados = (Object.keys(revisado) as (keyof Form)[]).filter(
      (k) => k !== "formasPago" && String(revisado[k]) !== String(f[k]) && typeof f[k] !== "boolean",
    );
    if (cambiados.length > 0) {
      setGuardando(false);
      return setMensaje({
        tipo: "error",
        texto: "Hay valores fuera de rango (por ejemplo días entre 1 y 365, margen entre 1 y 10, % entre 1 y 100). Revísalos.",
      });
    }

    try {
      // Se conserva lo que ya tenga la empresa en config (por ejemplo nombre_app) y solo se pisan estos campos.
      // La política «admin edita mi empresa» de la base es la que permite este cambio.
      const { data: actual, error: e1 } = await supabase
        .from("empresas")
        .select("config")
        .eq("id", perfil.empresaId)
        .maybeSingle();
      if (e1) throw e1;
      const base = (actual?.config && typeof actual.config === "object" ? actual.config : {}) as Record<
        string,
        unknown
      >;
      const { error: e2 } = await supabase
        .from("empresas")
        .update({ config: { ...base, ...nuevo } })
        .eq("id", perfil.empresaId);
      if (e2) throw e2;
      recargar();
      setMensaje({ tipo: "ok", texto: "Parámetros guardados." });
    } catch {
      setMensaje({ tipo: "error", texto: "No pudimos guardar los parámetros. Intenta de nuevo." });
    } finally {
      setGuardando(false);
    }
  };

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl pb-10">
      <header className="superficie-cuero relative rounded-b-4xl px-5 md:px-8 pb-7 pt-8">
        <MarcaEmpresa />
        <Link to="/" className="inline-block py-1 text-sm text-accent">
          ← Volver
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Parámetros</h1>
        <p className="mt-1 text-sm text-accent">Las reglas de {empresa.nombre}</p>
      </header>

      <form onSubmit={guardar} className="mx-auto w-full max-w-2xl space-y-6 px-5 py-6 md:px-8">
        <section className="tarjeta-cuero space-y-4 p-5">
          <h2 className="text-lg font-semibold">Inventario</h2>
          <div>
            <label className={etiqueta} htmlFor="stock">Stock bajo (unidades)</label>
            <input id="stock" inputMode="numeric" className={campo} value={f.stockBajo} onChange={(e) => poner("stockBajo", e.target.value)} />
            <p className={ayuda}>Un producto con esta cantidad o menos se marca como «stock bajo».</p>
          </div>
          <div>
            <label className={etiqueta} htmlFor="dias">Días de análisis de ventas</label>
            <input id="dias" inputMode="numeric" className={campo} value={f.diasAnalisis} onChange={(e) => poner("diasAnalisis", e.target.value)} />
          </div>
          <div>
            <label className={etiqueta} htmlFor="margen">Margen de producción recomendado</label>
            <input id="margen" inputMode="decimal" className={campo} value={f.margenProduccion} onChange={(e) => poner("margenProduccion", e.target.value)} />
            <p className={ayuda}>1,2 significa fabricar un 20 % por encima de lo vendido.</p>
          </div>
          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className={etiqueta} htmlFor="gmin">Pedido «muy grande»: unidades</label>
              <input id="gmin" inputMode="numeric" className={campo} value={f.pedidoGrandeMin} onChange={(e) => poner("pedidoGrandeMin", e.target.value)} />
            </div>
            <div>
              <label className={etiqueta} htmlFor="gfrac">…y % del stock</label>
              <input id="gfrac" inputMode="numeric" className={campo} value={f.pedidoGrandeFraccion} onChange={(e) => poner("pedidoGrandeFraccion", e.target.value)} />
            </div>
          </div>
        </section>

        <section className="tarjeta-cuero space-y-4 p-5">
          <h2 className="text-lg font-semibold">Pagos y formato</h2>
          <div>
            <label className={etiqueta} htmlFor="pagos">Formas de pago (separadas por coma)</label>
            <input id="pagos" className={campo} value={f.formasPago} onChange={(e) => poner("formasPago", e.target.value)} />
            <p className={ayuda}>Ejemplo: efectivo, transferencia, nequi. La primera es la que se usa en las solicitudes de clientes.</p>
          </div>
          <div className="grid grid-cols-3 gap-3">
            <div>
              <label className={etiqueta} htmlFor="moneda">Moneda</label>
              <input id="moneda" maxLength={3} className={campo} value={f.moneda} onChange={(e) => poner("moneda", e.target.value)} />
            </div>
            <div>
              <label className={etiqueta} htmlFor="locale">Idioma</label>
              <input id="locale" className={campo} value={f.locale} onChange={(e) => poner("locale", e.target.value)} />
            </div>
            <div>
              <label className={etiqueta} htmlFor="zona">Zona horaria</label>
              <input id="zona" className={campo} value={f.zonaHoraria} onChange={(e) => poner("zonaHoraria", e.target.value)} />
            </div>
          </div>
          <div>
            <label className={etiqueta} htmlFor="despedida">Despedida del comprobante</label>
            <input id="despedida" maxLength={120} className={campo} value={f.comprobanteDespedida} onChange={(e) => poner("comprobanteDespedida", e.target.value)} />
          </div>
        </section>

        <section className="tarjeta-cuero space-y-4 p-5">
          <h2 className="text-lg font-semibold">Asistente de IA</h2>
          <div>
            <label className={etiqueta} htmlFor="desc">¿Qué vende tu negocio?</label>
            <input id="desc" maxLength={120} className={campo} value={f.descripcionNegocio} onChange={(e) => poner("descripcionNegocio", e.target.value)} placeholder="Ej: artículos de cuero" />
          </div>
          <div>
            <label className={etiqueta} htmlFor="tono">Tono del asistente</label>
            <input id="tono" maxLength={120} className={campo} value={f.tonoIa} onChange={(e) => poner("tonoIa", e.target.value)} />
          </div>
        </section>

        <section className="tarjeta-cuero space-y-4 p-5">
          <h2 className="text-lg font-semibold">Permisos de tus usuarios</h2>
          <label className="flex items-center gap-3 text-base font-semibold">
            <input type="checkbox" className="h-5 w-5" checked={f.usuarioPuedeAnular} onChange={(e) => poner("usuarioPuedeAnular", e.target.checked)} />
            Los usuarios pueden anular pedidos
          </label>
          <label className="flex items-center gap-3 text-base font-semibold">
            <input type="checkbox" className="h-5 w-5" checked={f.usuarioPuedeVerCierre} onChange={(e) => poner("usuarioPuedeVerCierre", e.target.checked)} />
            Los usuarios pueden ver el cierre de caja
          </label>
        </section>

        {mensaje ? (
          <p
            role={mensaje.tipo === "error" ? "alert" : "status"}
            className={`rounded-2xl px-4 py-3 text-sm font-bold ${
              mensaje.tipo === "error" ? "bg-destructive/10 text-destructive" : "bg-accent text-accent-foreground"
            }`}
          >
            {mensaje.texto}
          </p>
        ) : null}

        <button
          type="submit"
          disabled={guardando}
          className="superficie-cuero h-16 w-full rounded-2xl text-xl font-bold shadow-lg disabled:cursor-not-allowed disabled:opacity-60"
        >
          {guardando ? "Guardando…" : "Guardar parámetros"}
        </button>
      </form>
    </div>
  );
}
