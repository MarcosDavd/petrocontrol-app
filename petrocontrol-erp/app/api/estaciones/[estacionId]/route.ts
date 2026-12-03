import { NextResponse } from 'next/server';
import { responderError } from '@/lib/respuesta-formulario';
import { db } from '@/lib/db';
import { estacionEdicionSchema } from '@/lib/validation/maestros';
import { exigirAdminApi } from '@/lib/sesion';

/**
 * Corrige el nombre y la dirección de una estación. Todo (máquinas, jornadas, precios, tanques)
 * la referencia por id, así que renombrarla no altera ningún dato.
 */
export async function POST(request: Request, { params }: { params: Promise<{ estacionId: string }> }) {
  const denegado = await exigirAdminApi();
  if (denegado) return denegado;

  const { estacionId } = await params;
  const id = Number(estacionId);
  if (!Number.isInteger(id) || id <= 0) {
    return responderError(request, 'Estación inválida.', 400);
  }

  try {
    const contentType = request.headers.get('content-type') ?? '';
    const rawData = contentType.includes('application/json')
      ? await request.json()
      : Object.fromEntries((await request.formData()).entries());

    const parsed = estacionEdicionSchema.safeParse(rawData);
    if (!parsed.success) {
      return responderError(request, parsed.error.issues[0]?.message ?? 'Datos inválidos.', 400);
    }

    const existe = await db.estacion.findUnique({ where: { id }, select: { id: true } });
    if (!existe) {
      return responderError(request, 'La estación no existe.', 404);
    }

    const repetida = await db.estacion.findFirst({
      where: { id: { not: id }, nombre: { equals: parsed.data.nombre, mode: 'insensitive' } },
      select: { id: true },
    });
    if (repetida) {
      return responderError(request, `Ya existe otra estación llamada ${parsed.data.nombre}.`, 409);
    }

    const estacion = await db.estacion.update({
      where: { id },
      data: { nombre: parsed.data.nombre, direccion: parsed.data.direccion || null },
    });

    if (!contentType.includes('application/json')) {
      return NextResponse.redirect(new URL('/estaciones', request.url), 303);
    }
    return NextResponse.json({ ok: true, estacion });
  } catch (error) {
    console.error('ESTACION_UPDATE_ERROR', error);
    return responderError(request, 'No se pudo guardar la estación.', 500);
  }
}
