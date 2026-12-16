// Repaso espaciado por cajas (método Leitner). Sin DOM: se prueba con node.
// Registro de una pregunta: [caja, vence, aciertos, fallos, ultimo, dia]
//   caja 1-5, vence = número de día en que toca repasar, ultimo = 1 si la última vez se supo, dia = último día visto.
export const INTERVALOS = [0, 1, 3, 7, 15, 30];
export const CAJA_MAX = 5;
/** Caja a la que va lo que se acierta la primera vez que se ve: se da por sabido, a falta de confirmarlo. */
export const CAJA_PRIMERA = 3;
/** «Dominada»: se acertó otra vez en un repaso posterior. Un solo acierto no basta (puede ser suerte). */
export const CAJA_DOMINADA = 4;

/** Número de día local (los días cambian a medianoche del móvil, no en UTC). */
export function numDia(fecha = new Date()) {
  return Math.floor((fecha.getTime() - fecha.getTimezoneOffset() * 60000) / 86400000);
}

/** Días que faltan hasta una fecha «AAAA-MM-DD» (0 si es hoy, negativo si ya pasó). null si no hay fecha. */
export function diasHasta(fechaIso, hoy) {
  if (!fechaIso || !/^\d{4}-\d{2}-\d{2}$/.test(fechaIso)) return null;
  const [a, m, d] = fechaIso.split("-").map(Number);
  return Math.round(Date.UTC(a, m - 1, d) / 86400000) - hoy;
}

/**
 * Aplica una respuesta. resultado: "bien", "mal" o "duda" (tarjeta que no se sabía del todo).
 * tope: máximo de días hasta el siguiente repaso (para que todo vuelva a salir antes del examen).
 */
export function responder(reg, resultado, hoy, tope = Infinity) {
  const [caja0, , ok0, ko0] = reg || [0, 0, 0, 0];
  let caja;
  if (resultado === "bien") caja = reg ? Math.min(CAJA_MAX, caja0 + 1) : CAJA_PRIMERA;
  else if (resultado === "duda") caja = reg ? Math.max(1, Math.min(2, caja0 - 1)) : 1;
  else caja = 1;
  const salto = Math.max(1, Math.min(INTERVALOS[caja], tope));
  return [
    caja,
    hoy + salto,
    ok0 + (resultado === "bien" ? 1 : 0),
    ko0 + (resultado === "mal" ? 1 : 0),
    resultado === "bien" ? 1 : 0,
    hoy,
  ];
}

export const esNueva = (reg) => !reg;
export const estaDominada = (reg) => !!reg && reg[0] >= CAJA_DOMINADA;
export const estaVencida = (reg, hoy) => !!reg && reg[1] <= hoy;
export const estaFallada = (reg) => !!reg && reg[4] === 0;
