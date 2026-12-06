import {
  calcularGalonesContador,
  calcularImporte,
  contadorRetrocede,
  type DireccionContador,
} from './calculos';
import { ErrorNegocio } from './errores';

export type LecturaJornadaInput = {
  galones: bigint;
  precioUnitario: bigint;
};

/** Valores en centésimas (galones) de una fila de la planilla: un producto en una jornada. */
export type LecturaProducto = {
  entradaAtras: bigint;
  entradaAdelante: bigint;
  salidaAtras: bigint;
  salidaAdelante: bigint;
  huboReinicio: boolean;
};

export class LecturaInvalidaError extends ErrorNegocio {}

/**
 * Calcula los galones despachados por un producto en la jornada según la dirección de su contador.
 * SUBE usa (ACTUAL - ANTERIOR); BAJA usa (ANTERIOR - ACTUAL), por cada manguera.
 * Si alguna manguera "retrocede" solo se acepta cuando el usuario confirma que el
 * contador pasó por 0 (huboReinicio); en otro caso es un error de digitación.
 */
export function calcularGalonesLectura(
  lectura: LecturaProducto,
  { modulo, direccion, producto }: { modulo: bigint; direccion: DireccionContador; producto: string }
): bigint {
  const mangueras = [
    { nombre: 'atrás', entrada: lectura.entradaAtras, salida: lectura.salidaAtras },
    { nombre: 'adelante', entrada: lectura.entradaAdelante, salida: lectura.salidaAdelante },
  ];

  let total = 0n;
  for (const manguera of mangueras) {
    if (contadorRetrocede({ entrada: manguera.entrada, salida: manguera.salida, direccion }) && !lectura.huboReinicio) {
      throw new LecturaInvalidaError(
        `${producto}: la lectura ACTUAL de la manguera de ${manguera.nombre} es ${
          direccion === 'SUBE' ? 'menor' : 'mayor'
        } que la ANTERIOR. Corrige el valor o marca "el contador pasó por 0".`
      );
    }
    total += calcularGalonesContador({ entrada: manguera.entrada, salida: manguera.salida, modulo, direccion });
  }
  return total;
}

export function calcularResumenJornada({
  lecturas,
  pagos,
}: {
  lecturas: LecturaJornadaInput[];
  pagos: bigint[];
}) {
  const galonesProductos = lecturas.reduce((total, lectura) => total + lectura.galones, 0n);

  const importeEsperado = lecturas.reduce(
    (total, lectura) => total + calcularImporte(lectura.galones, lectura.precioUnitario),
    0n
  );

  const importeDeclarado = pagos.reduce((total, monto) => total + monto, 0n);
  const diferenciaCaja = importeEsperado - importeDeclarado;

  return {
    galonesProductos,
    importeEsperado,
    importeDeclarado,
    diferenciaCaja,
  };
}

/**
 * Plazo para eliminar una jornada: 24 horas desde que se registró.
 * Eliminarla devuelve al tanque lo que vendió; pasado un día ya puede haber recargas, ajustes de
 * medición o reportes que la tomaron en cuenta, y devolver ese combustible descuadraría el stock.
 * Después del plazo se corrige con "Editar jornada".
 */
export const PLAZO_ELIMINAR_JORNADA_MS = 24 * 60 * 60 * 1000;

export function puedeEliminarJornada(registradaEn: Date, ahora = new Date()) {
  // Sin mínimo: una diferencia de reloj de unos segundos no debe impedir borrar una recién creada
  return ahora.getTime() - registradaEn.getTime() <= PLAZO_ELIMINAR_JORNADA_MS;
}
