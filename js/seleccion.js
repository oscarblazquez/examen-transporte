// Qué preguntas tocan: cola de estudio, filtros, recuentos, nota estimada y plan diario. Sin DOM.
import { CAJA_DOMINADA, estaVencida } from "./srs.js";
import { barajar, esperadoPorPregunta, PUNTOS_CASO } from "./examen.js";

/** Recuento de un conjunto de códigos según su progreso. */
export function resumen(cods, prog, hoy) {
  // acertadas: la última respuesta fue buena (incluye las dominadas). dominadas: además, confirmadas en un repaso.
  const r = { total: cods.length, vistas: 0, acertadas: 0, dominadas: 0, aprendiendo: 0, vencidas: 0, nuevas: 0, falladas: 0 };
  for (const cod of cods) {
    const reg = prog[cod];
    if (!reg) {
      r.nuevas++;
      continue;
    }
    r.vistas++;
    if (reg[0] >= CAJA_DOMINADA) r.dominadas++;
    else r.aprendiendo++;
    if (reg[1] <= hoy) r.vencidas++;
    if (reg[4] === 0) r.falladas++;
    else r.acertadas++;
  }
  return r;
}

/** Filtros de las listas: todas, nuevas, vistas, falladas, vencidas, marcadas, cifras. */
export function filtrar(cods, filtro, { prog = {}, hoy = 0, marcas = {}, esCifra = () => false } = {}) {
  switch (filtro) {
    case "nuevas":
      return cods.filter((c) => !prog[c]);
    case "vistas":
      return cods.filter((c) => prog[c]);
    case "falladas":
      return cods.filter((c) => prog[c] && prog[c][4] === 0);
    case "vencidas":
      return cods.filter((c) => estaVencida(prog[c], hoy));
    case "marcadas":
      return cods.filter((c) => marcas[c]);
    case "cifras":
      return cods.filter((c) => esCifra(c));
    default:
      return cods.slice();
  }
}

/**
 * Cola de una sesión de estudio de n preguntas.
 * Primero los repasos que tocan (lo que peor se lleva, antes). Mientras queden preguntas sin ver se
 * reserva sitio para nuevas, que entran en el orden del banco: así las que hablan de lo mismo van juntas.
 */
export function colaEstudio({ cods, prog, hoy, n, rnd = Math.random, cuotaNuevas = 0.4 }) {
  const vencidas = [];
  const nuevas = [];
  const resto = [];
  for (const cod of cods) {
    const reg = prog[cod];
    if (!reg) nuevas.push(cod);
    else if (reg[1] <= hoy) vencidas.push(cod);
    else resto.push(cod);
  }
  // Lo que peor se lleva (caja baja) y lo que más tiempo lleva esperando, primero.
  const orden = barajar(vencidas, rnd).sort((a, b) => prog[a][0] - prog[b][0] || prog[a][1] - prog[b][1]);
  const reservadas = Math.min(nuevas.length, Math.round(n * cuotaNuevas));
  const nRepasos = Math.min(orden.length, n - reservadas);
  const nNuevas = Math.min(nuevas.length, n - nRepasos); // si sobran huecos de repaso, se llenan con nuevas
  const cola = [...orden.slice(0, nRepasos), ...nuevas.slice(0, nNuevas)];
  if (cola.length < n) {
    // Nada pendiente: se adelanta lo que antes vence.
    const adelanto = barajar(resto, rnd).sort((a, b) => prog[a][0] - prog[b][0] || prog[a][1] - prog[b][1]);
    cola.push(...adelanto.slice(0, n - cola.length));
  }
  return cola;
}

/**
 * Probabilidad media de acierto «si el examen fuera hoy»: lo ya visto cuenta según la última respuesta
 * y lo no visto según el porcentaje de acierto a la primera (primeras[materia] = [intentos, aciertos]).
 * Devuelve null si aún no hay respuestas suficientes para decir nada.
 */
export function probabilidadMedia(cods, prog, primeras, minimo = 40) {
  let n1 = 0;
  let ok1 = 0;
  for (const k in primeras) {
    n1 += primeras[k][0];
    ok1 += primeras[k][1];
  }
  if (n1 < minimo) return null;
  const global = ok1 / n1;
  let suma = 0;
  for (const cod of cods) {
    const reg = prog[cod];
    if (reg) suma += reg[4];
    else {
      const m = primeras[cod[1]];
      suma += m && m[0] >= 10 ? m[1] / m[0] : global;
    }
  }
  return cods.length ? suma / cods.length : null;
}

/** Puntos esperados en un test de 200 preguntas con probabilidad de acierto p, contestándolas todas. */
export const notaTestEstimada = (p, total = 200) => total * esperadoPorPregunta(p);
/** Puntos esperados en 4 supuestos con probabilidad de acierto p, contestándolos todos. */
export const notaSupuestosEstimada = (p, total = 4) => total * PUNTOS_CASO * esperadoPorPregunta(p);

/** Nuevas por día para ver todo el banco antes del examen, dejando los últimos días para repasar. */
export function planDiario(sinVer, diasQueFaltan, diasDeRepaso = 3) {
  if (diasQueFaltan === null || diasQueFaltan === undefined) return null;
  const dias = Math.max(1, diasQueFaltan - diasDeRepaso);
  return Math.ceil(sinVer / dias);
}

/** Días seguidos con estudio, contando hoy (o ayer, si hoy todavía no se ha estudiado). */
export function racha(dias, hoy) {
  let d = dias[hoy] ? hoy : hoy - 1;
  let n = 0;
  while (dias[d]) {
    n++;
    d--;
  }
  return n;
}
