import { NextResponse } from 'next/server';
import { responderError } from '@/lib/respuesta-formulario';
import { db } from '@/lib/db';
import { combustibleSchema } from '@/lib/validation/maestros';
import { exigirAdminApi } from '@/lib/sesion';

/**
 * Corrige el nombre de un producto. Precios, tanques, máquinas y lecturas lo referencian por id,
 * así que renombrarlo no altera ningún dato.
 */
export async function POST(request: Request, { params }: { params: Promise<{ combustibleId: string }> }) {
  const denegado = await exigirAdminApi();
  if (denegado) return denegado;

  const { combustibleId } = await params;
  const id = Number(combustibleId);
  if (!Number.isInteger(id) || id <= 0) {
    return responderError(request, 'Producto inválido.', 400);
  }

  try {
    const contentType = request.headers.get('content-type') ?? '';
    const rawData = contentType.includes('application/json')
      ? await request.json()
      : Object.fromEntries((await request.formData()).entries());

    const parsed = combustibleSchema.safeParse(rawData);
    if (!parsed.success) {
      return responderError(request, parsed.error.issues[0]?.message ?? 'Datos inválidos.', 400);
    }

    const existe = await db.combustible.findUnique({ where: { id }, select: { id: true } });
    if (!existe) {
      return responderError(request, 'El producto no existe.', 404);
    }

    const repetido = await db.combustible.findFirst({
      where: { id: { not: id }, nombre: { equals: parsed.data.nombre, mode: 'insensitive' } },
      select: { id: true },
    });
    if (repetido) {
      return responderError(request, `Ya existe otro producto llamado ${parsed.data.nombre}.`, 409);
    }

    const combustible = await db.combustible.update({ where: { id }, data: { nombre: parsed.data.nombre } });

    if (!contentType.includes('application/json')) {
      return NextResponse.redirect(new URL('/productos', request.url), 303);
    }
    return NextResponse.json({ ok: true, combustible });
  } catch (error) {
    console.error('COMBUSTIBLE_UPDATE_ERROR', error);
    return responderError(request, 'No se pudo guardar el producto.', 500);
  }
}
