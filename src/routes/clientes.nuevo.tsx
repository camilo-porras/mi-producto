import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { usePedidos } from "@/lib/pedidos";
import { FormularioCliente } from "@/components/FormularioCliente";
import { MarcaEmpresa } from "@/components/MarcaEmpresa";

export const Route = createFileRoute("/clientes/nuevo")({
  head: () => ({
    meta: [
      { title: "Nuevo cliente | Tauro Control" },
      { name: "description", content: "Registra un cliente nuevo." },
    ],
  }),
  component: NuevoCliente,
});

function NuevoCliente() {
  const { crearCliente } = usePedidos();
  const navigate = useNavigate();

  return (
    <div className="mx-auto min-h-screen w-full max-w-6xl pb-10">
      <header className="superficie-cuero relative rounded-b-4xl px-5 md:px-8 pb-7 pt-8">
        <MarcaEmpresa />
        <Link to="/clientes" className="inline-block py-1 text-sm text-accent">
          ← Volver a clientes
        </Link>
        <h1 className="mt-2 text-2xl font-semibold">Nuevo cliente</h1>
      </header>

      <div className="mx-auto w-full max-w-2xl px-5 py-6 md:px-8">
        <FormularioCliente
          textoBoton="Guardar cliente"
          onGuardar={async (datos) => {
            await crearCliente(datos);
            navigate({ to: "/clientes" });
          }}
        />
      </div>
    </div>
  );
}
