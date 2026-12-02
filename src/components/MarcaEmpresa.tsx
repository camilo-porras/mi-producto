import { useEffect, useState } from "react";
import { useEmpresa } from "@/lib/empresa";
import logoTauro from "@/assets/tauro-logo.png";

const base =
  "pointer-events-none absolute right-4 top-1/2 h-28 w-28 -translate-y-1/2 object-contain";

// Una ruta relativa ("tauro.png") se rompe en páginas como /comprobante/123:
// se vuelve absoluta ("/tauro.png"). Las URL completas (https:, data:) no se tocan.
const normalizar = (url: string) => {
  const u = url.trim();
  return /^(https?:|data:|blob:|\/)/i.test(u) ? u : `/${u}`;
};

// Logo de la empresa. Si no tiene o no carga: el logo de Tauro (para "tauro" o sin empresa)
// y, para las demás empresas, un círculo con su inicial.
export function MarcaEmpresa({ className = base }: { className?: string }) {
  const { empresa } = useEmpresa();
  const [fallo, setFallo] = useState(false);
  useEffect(() => setFallo(false), [empresa.logoUrl]);

  if (empresa.logoUrl && !fallo) {
    return (
      <img
        src={normalizar(empresa.logoUrl)}
        alt={`Logo de ${empresa.nombre}`}
        className={className}
        onError={() => setFallo(true)}
      />
    );
  }
  // Sin empresa (pantalla de acceso sin enlace) es la marca del producto, Tauro Control
  if (empresa.slug === null || empresa.slug === "tauro") {
    return <img src={logoTauro} alt={`Logo de ${empresa.nombre}`} className={className} />;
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
