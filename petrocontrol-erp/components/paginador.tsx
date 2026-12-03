import Link from 'next/link';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import type { paginar } from '@/lib/paginacion';

/**
 * Navegación "Anterior / Siguiente" bajo una lista paginada (ver lib/paginacion.ts).
 * No se muestra si todo cabe en una página.
 */
export function Paginador({
  paginacion,
  total,
  href,
  etiqueta = 'Páginas',
}: {
  paginacion: ReturnType<typeof paginar>;
  total: number;
  /** Enlace a la página n conservando los filtros de la URL. */
  href: (pagina: number) => string;
  etiqueta?: string;
}) {
  if (paginacion.totalPaginas <= 1) return null;
  const { pagina, totalPaginas } = paginacion;

  return (
    <nav aria-label={etiqueta} className="mt-4 flex items-center justify-between gap-3 border-t border-border pt-4 text-sm">
      <p className="tabular-nums text-muted">
        {paginacion.desde}–{paginacion.hasta} de {total}
      </p>
      <div className="flex items-center gap-2">
        {pagina > 1 ? (
          <Link href={href(pagina - 1)} scroll={false} className="btn-ghost px-3 py-2" rel="prev">
            <ChevronLeft className="h-4 w-4" aria-hidden />Anterior
          </Link>
        ) : (
          <span aria-disabled className="btn-ghost pointer-events-none px-3 py-2 opacity-40">
            <ChevronLeft className="h-4 w-4" aria-hidden />Anterior
          </span>
        )}
        <span className="tabular-nums text-muted" aria-current="page">
          {pagina} / {totalPaginas}
        </span>
        {pagina < totalPaginas ? (
          <Link href={href(pagina + 1)} scroll={false} className="btn-ghost px-3 py-2" rel="next">
            Siguiente<ChevronRight className="h-4 w-4" aria-hidden />
          </Link>
        ) : (
          <span aria-disabled className="btn-ghost pointer-events-none px-3 py-2 opacity-40">
            Siguiente<ChevronRight className="h-4 w-4" aria-hidden />
          </span>
        )}
      </div>
    </nav>
  );
}

/** Arma "/ruta?clave=valor&pagina=n", omitiendo valores vacíos y la página 1. */
export function hrefConPagina(ruta: string, filtros: Record<string, string | number | null | undefined>, pagina: number) {
  const query = new URLSearchParams();
  for (const [clave, valor] of Object.entries(filtros)) {
    if (valor !== null && valor !== undefined && valor !== '') query.set(clave, String(valor));
  }
  if (pagina > 1) query.set('pagina', String(pagina));
  const texto = query.toString();
  return texto ? `${ruta}?${texto}` : ruta;
}
