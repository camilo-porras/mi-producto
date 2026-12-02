import { useEmpresa } from "@/lib/empresa";

const base =
  "pointer-events-none absolute right-4 top-1/2 h-28 w-28 -translate-y-1/2 object-contain";

// Logo de la empresa; si no tiene, un círculo con su inicial.
export function MarcaEmpresa({ className = base }: { className?: string }) {
  const { empresa } = useEmpresa();
  if (empresa.logoUrl) {
    return <img src={empresa.logoUrl} alt={`Logo de ${empresa.nombre}`} className={className} />;
  }
  return (
    <div
      aria-hidden="true"
      className={`${className} flex items-center justify-center rounded-full bg-background/15 text-3xl font-bold`}
    >
      {empresa.nombre.trim().charAt(0).toUpperCase()}
    </div>
  );
}
