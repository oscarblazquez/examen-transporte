// Resolver un supuesto por partes. Casi todos los supuestos hacen dos o tres cuestiones (A, B, C) y sus ocho
// respuestas son combinaciones de las mismas contestaciones. Aquí se separan para poder descartar. Sin DOM.

/** Dos textos cuentan como la misma contestación si solo cambian espacios, mayúsculas o el punto final. */
export function clave(texto) {
  return texto
    .toLowerCase()
    .replace(/\s+/g, " ")
    .replace(/[\s.;,:]+$/g, "")
    .trim();
}

/**
 * respuestas: las 8 respuestas, cada una como lista de partes.
 * Devuelve null si no se puede descartar por partes; si no, por cada cuestión, sus contestaciones distintas:
 *   [ [ { texto, respuestas: [índices de las respuestas que la contienen] }, … ], … ]
 */
export function descomponer(respuestas) {
  const n = respuestas[0]?.length || 0;
  if (n < 2 || respuestas.some((r) => r.length !== n)) return null;
  const cuestiones = [];
  for (let i = 0; i < n; i++) {
    const grupos = new Map();
    respuestas.forEach((r, idx) => {
      const k = clave(r[i]);
      if (!grupos.has(k)) grupos.set(k, { texto: r[i], respuestas: [] });
      grupos.get(k).respuestas.push(idx);
    });
    cuestiones.push([...grupos.values()]);
  }
  // Si todas las cuestiones tienen ocho contestaciones distintas no hay nada que descartar.
  if (cuestiones.every((c) => c.length === respuestas.length)) return null;
  return cuestiones;
}

/** Índices de las respuestas compatibles con lo elegido. eleccion[i] = índice de contestación o null. */
export function compatibles(cuestiones, eleccion, total = 8) {
  let vivos = Array.from({ length: total }, (_, i) => i);
  cuestiones.forEach((opciones, i) => {
    const e = eleccion[i];
    if (e === null || e === undefined) return;
    const validos = new Set(opciones[e].respuestas);
    vivos = vivos.filter((x) => validos.has(x));
  });
  return vivos;
}

/** Valor esperado de contestar al azar entre k respuestas que quedan (acierto +1, fallo -1/3), en tanto por uno. */
export const valorEsperado = (k) => (k > 0 ? 1 / k - (k - 1) / (3 * k) : 0);
