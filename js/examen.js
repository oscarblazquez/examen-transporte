// Reglas oficiales del examen: Anexo II del RD 1211/1990 (ROTT), apartados 7, 8 y 9. Sin DOM.
//   Test: 200 preguntas, 4 respuestas, 2 horas. Acierto 1 punto, fallo resta 1/3.
//   Supuestos: 4 casos, 8 respuestas, 2 horas. Acierto 50 puntos, fallo resta 1/3 de 50.
//   Aprueba quien saca al menos el 50 % en cada prueba y el 60 % del total.
export const PUNTOS_CASO = 50;
export const MINIMO_PRUEBA = 0.5;
export const MINIMO_TOTAL = 0.6;

export const VARIANTES = {
  completo: { nombre: "Examen completo", test: 200, minTest: 120, casos: 4, minCasos: 120 },
  test200: { nombre: "Solo test", test: 200, minTest: 120, casos: 0, minCasos: 0 },
  test100: { nombre: "Medio test", test: 100, minTest: 60, casos: 0, minCasos: 0 },
  test50: { nombre: "Test rápido", test: 50, minTest: 30, casos: 0, minCasos: 0 },
  test20: { nombre: "Exprés", test: 20, minTest: 12, casos: 0, minCasos: 0 },
  casos4: { nombre: "Solo supuestos", test: 0, minTest: 0, casos: 4, minCasos: 120 },
};

/** Elige n elementos al azar, sin repetir. rnd() devuelve un número en [0, 1). */
export function elegirAlAzar(lista, n, rnd = Math.random) {
  const a = lista.slice();
  const k = Math.min(n, a.length);
  for (let i = 0; i < k; i++) {
    const j = i + Math.floor(rnd() * (a.length - i));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a.slice(0, k);
}

export function barajar(lista, rnd = Math.random) {
  return elegirAlAzar(lista, lista.length, rnd);
}

/** Cuenta aciertos, fallos y blancos. respuestas[i] es el índice elegido o null/undefined si está en blanco. */
export function corregir(cods, respuestas, solucionDe) {
  const r = { aciertos: 0, fallos: 0, blancos: 0, porMateria: {} };
  cods.forEach((cod, i) => {
    const m = (r.porMateria[cod[1]] ||= [0, 0, 0]);
    const resp = respuestas[i];
    if (resp === null || resp === undefined) {
      r.blancos++;
      m[2]++;
    } else if (resp === solucionDe(cod)) {
      r.aciertos++;
      m[0]++;
    } else {
      r.fallos++;
      m[1]++;
    }
  });
  return r;
}

function nota(puntos, max) {
  const pct = max ? puntos / max : 0;
  // Margen mínimo para que 1/3 + 1/3 + 1/3 no deje a nadie a una milésima del corte.
  return { puntos, max, pct, minimo: max * MINIMO_PRUEBA, supera: puntos >= max * MINIMO_PRUEBA - 1e-9 };
}

export function puntuarTest(aciertos, fallos, total) {
  return nota(aciertos - fallos / 3, total);
}

export function puntuarSupuestos(aciertos, fallos, total) {
  return nota(aciertos * PUNTOS_CASO - (fallos * PUNTOS_CASO) / 3, total * PUNTOS_CASO);
}

/** Resultado del examen completo. test y sup son lo que devuelven puntuarTest y puntuarSupuestos. */
export function veredicto(test, sup) {
  const puntos = test.puntos + sup.puntos;
  const max = test.max + sup.max;
  const minimo = max * MINIMO_TOTAL;
  const motivos = [];
  if (!test.supera) motivos.push("No llegas al 50\u00a0% en el test.");
  if (!sup.supera) motivos.push("No llegas al 50\u00a0% en los supuestos.");
  if (puntos < minimo - 1e-9) motivos.push("No llegas al 60\u00a0% entre las dos pruebas.");
  return { puntos, max, minimo, pct: max ? puntos / max : 0, aprobado: motivos.length === 0, motivos };
}

/** Puntos esperados por pregunta si la probabilidad de acertar es p (penalización de 1/3). */
export const esperadoPorPregunta = (p) => p - (1 - p) / 3;

/** Número con coma decimal y como mucho dos decimales: 132,67. */
export function formatoPuntos(x) {
  const r = Math.round(x * 100) / 100;
  return r.toLocaleString("es-ES", { minimumFractionDigits: 0, maximumFractionDigits: 2, useGrouping: false });
}
