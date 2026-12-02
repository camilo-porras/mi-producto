import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SupabaseClient } from "@supabase/supabase-js";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";

// La llave de Gemini vive SOLO en el servidor (variable GEMINI_API_KEY, sin prefijo VITE_).
// El navegador nunca la ve. El modelo se puede cambiar con GEMINI_MODEL sin tocar código.
const MODELO_POR_DEFECTO = "gemini-3.5-flash";

const entradaSchema = z.object({
  productos: z
    .array(
      z.object({
        nombre: z.string().trim().max(120),
        stock: z.number().int().min(0),
        disponible: z.number().int().min(0),
        comprometido: z.number().int().min(0),
        vendido30d: z.number().int().min(0),
        producir: z.number().int().min(0),
      }),
    )
    .max(50),
  alertas: z
    .array(z.object({ producto: z.string().trim().max(120), cantidad: z.number().int().min(1) }))
    .max(50),
});

// Lo que devuelve consumir_llamada_ia() (paso 5 del SQL)
type Contexto = {
  nombre: string;
  descripcion: string;
  tono: string;
  max_productos: number;
  usadas: number;
  limite: number;
};

// Texto que escribe el admin de la empresa: una sola línea y corto, para que no
// pueda convertirse en instrucciones largas dentro del prompt.
const limpiar = (t: string, max: number) => t.replace(/\s+/g, " ").trim().slice(0, max);

// La instrucción base es de TODAS las empresas; solo cambian nombre, descripción y tono.
function armarInstruccion(c: Contexto) {
  const nombre = limpiar(c.nombre, 80) || "el negocio";
  const negocio = limpiar(c.descripcion, 120);
  const tono = limpiar(c.tono, 120) || "Cercano y respetuoso, español de Colombia";
  return `Eres el asistente de producción de ${nombre}${negocio ? `, un negocio de ${negocio}` : ""}.
Tono: ${tono}. Usa frases cortas. Solo hablas de inventario y producción.
REGLAS:
- Usa ÚNICAMENTE los números de los datos. Nunca inventes cifras.
- El campo "producir" ya viene calculado: úsalo tal cual, no lo recalcules.
- Si "alertas" trae elementos, empieza con una línea avisando cuál producto se quedó sin unidades por un pedido grande.
- Luego una viñeta por producto (máximo 5), del más urgente al menos urgente: producto, por qué (vendido en el periodo y cuánto queda) y cuántas unidades fabricar.
- Cierra con una frase corta de resumen.
- Si no hay productos, di que el inventario está tranquilo.`;
}

export const analizarInventarioIA = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((data) => entradaSchema.parse(data))
  .handler(async ({ data, context }) => {
    const sb = context.supabase as unknown as SupabaseClient;

    const llave = process.env["GEMINI_API_KEY"];
    if (!llave) throw new Error("Falta configurar GEMINI_API_KEY en el servidor.");
    const modelo = process.env["GEMINI_MODEL"] || MODELO_POR_DEFECTO;

    // 1) La base decide: ¿es personal?, ¿el plan incluye IA?, ¿quedan consultas este mes?
    //    Si todo está bien, descuenta UNA consulta y entrega los datos de la empresa.
    const { data: ctx, error: errorPlan } = await sb.rpc("consumir_llamada_ia");
    if (errorPlan || !ctx) {
      throw new Error(errorPlan?.message || "No se pudo usar el asistente de IA.");
    }
    const c = ctx as Contexto;

    // Si algo falla después de descontar, la consulta se devuelve
    const devolver = async () => {
      const { error } = await sb.rpc("devolver_llamada_ia");
      if (error) console.error("No se pudo devolver la consulta de IA:", error.message);
    };

    // El plan limita cuántos productos analiza la IA
    const maximo = Math.max(1, c.max_productos || 10);
    const entrada = {
      productos: data.productos.slice(0, maximo),
      alertas: data.alertas.slice(0, maximo),
    };

    let respuesta: Response;
    try {
      respuesta = await fetch(
        `https://generativelanguage.googleapis.com/v1beta/models/${modelo}:generateContent`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json", "x-goog-api-key": llave },
          body: JSON.stringify({
            systemInstruction: { parts: [{ text: armarInstruccion(c) }] },
            contents: [
              {
                role: "user",
                parts: [
                  {
                    text: `Datos del inventario (JSON):\n${JSON.stringify(entrada)}\n\nDame el análisis y la recomendación de producción para el próximo mes.`,
                  },
                ],
              },
            ],
            generationConfig: { temperature: 0.3, maxOutputTokens: 2048 },
          }),
          signal: AbortSignal.timeout(25000),
        },
      );
    } catch {
      await devolver();
      throw new Error("Gemini tardó demasiado o no hay conexión. Intenta de nuevo.");
    }

    if (!respuesta.ok) {
      console.error("Gemini respondió", respuesta.status, await respuesta.text().catch(() => ""));
      await devolver();
      throw new Error("Gemini no pudo responder ahora. Intenta de nuevo en un momento.");
    }

    const json = (await respuesta.json()) as {
      candidates?: { content?: { parts?: { text?: string }[] } }[];
    };
    const texto = (json.candidates?.[0]?.content?.parts ?? [])
      .map((p) => p.text ?? "")
      .join("")
      .trim();
    if (!texto) {
      await devolver();
      throw new Error("Gemini devolvió una respuesta vacía. Intenta de nuevo.");
    }
    return { texto, usadas: c.usadas, limite: c.limite };
  });
