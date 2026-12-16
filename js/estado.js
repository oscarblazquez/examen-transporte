// Lo que se guarda en el móvil: progreso, ajustes, simulacros hechos y el simulacro a medias.
// El almacenamiento se pasa desde fuera para poder probar esto con node.
import { responder, numDia, diasHasta, CAJA_MAX } from "./srs.js";
import { VARIANTES } from "./examen.js";

export const CLAVE = "transportista.v1";
export const CLAVE_ILEGIBLE = CLAVE + ".ilegible";
export const POR_SESION = [10, 20, 30, 50];
const MAX_HISTORIAL = 60;
const MAX_NOTA = 2000;

export function estadoVacio() {
  return {
    v: 1,
    creado: Date.now(),
    ajustes: { fechaExamen: "", porSesion: 20, tema: "auto", letra: 0 },
    p: {}, // progreso de las preguntas de test: código → [caja, vence, aciertos, fallos, ultimo, dia]
    c: {}, // progreso de los supuestos
    marcas: { p: {}, c: {} },
    notas: { p: {}, c: {} },
    dias: {}, // número de día → [respondidas, aciertos, nuevas]
    primeras: { p: {}, c: {} }, // materia → [vistas por primera vez, acertadas a la primera]
    historial: [], // simulacros terminados, el más reciente primero
    enCurso: null, // simulacro a medias
  };
}

// ---------- Limpieza de lo guardado ----------
// Lo que llega del almacenamiento o de una copia de seguridad puede venir incompleto, de otra versión o tocado
// a mano. Aquí se deja solo lo que tiene la forma esperada, para que ninguna pantalla se rompa después.
const esObj = (x) => !!x && typeof x === "object" && !Array.isArray(x);
const esCod = (k) => typeof k === "string" && /^[0-9][A-Z][0-9A-Z]{2,10}$/.test(k);
const numeros = (v, n) => Array.isArray(v) && v.length >= n && v.slice(0, n).every((x) => Number.isFinite(x));

/** Copia de un objeto solo con las claves válidas y los valores que `limpia` no devuelve como undefined. */
function filtrado(x, claveOk, limpia) {
  const out = {};
  if (!esObj(x)) return out;
  for (const [k, v] of Object.entries(x)) {
    if (!claveOk(k)) continue;
    const w = limpia(v);
    if (w !== undefined) out[k] = w;
  }
  return out;
}
const registro = (r) =>
  numeros(r, 6)
    ? [Math.max(1, Math.min(CAJA_MAX, Math.round(r[0]))), Math.round(r[1]), Math.max(0, Math.round(r[2])), Math.max(0, Math.round(r[3])), r[4] ? 1 : 0, Math.round(r[5])]
    : undefined;
const contadores = (n) => (v) => (numeros(v, n) && v.slice(0, n).every((x) => x >= 0) ? v.slice(0, n).map(Math.round) : undefined);
const nota = (v) => (typeof v === "string" && v.trim() ? v.trim().slice(0, MAX_NOTA) : undefined);

function ajustesLimpios(a) {
  const base = estadoVacio().ajustes;
  if (!esObj(a)) return base;
  return {
    fechaExamen: typeof a.fechaExamen === "string" && /^\d{4}-\d{2}-\d{2}$/.test(a.fechaExamen) ? a.fechaExamen : "",
    porSesion: POR_SESION.includes(a.porSesion) ? a.porSesion : base.porSesion,
    tema: ["auto", "claro", "oscuro"].includes(a.tema) ? a.tema : base.tema,
    letra: [0, 1, 2].includes(a.letra) ? a.letra : base.letra,
  };
}

const respuestasValidas = (resp) => Array.isArray(resp) && resp.every((r) => r === null || (Number.isInteger(r) && r >= 0 && r <= 7));
function cuentaLimpia(c) {
  if (!esObj(c) || !["n", "aciertos", "fallos", "blancos", "puntos", "max"].every((k) => Number.isFinite(c[k]))) return null;
  return { n: c.n, aciertos: c.aciertos, fallos: c.fallos, blancos: c.blancos, puntos: c.puntos, max: c.max, porMateria: filtrado(c.porMateria, (k) => /^[A-Z]$/.test(k), contadores(3)) };
}
function detalleLimpio(d) {
  if (!esObj(d) || !Array.isArray(d.cods) || !d.cods.every(esCod) || !respuestasValidas(d.resp) || d.resp.length !== d.cods.length) return null;
  return { cods: d.cods, resp: d.resp };
}
/** Un simulacro terminado, o null si no tiene la forma mínima para enseñarlo. */
function simulacroLimpio(r) {
  if (!esObj(r) || !Number.isFinite(r.id) || !Number.isFinite(r.fecha) || !VARIANTES[r.variante]) return null;
  const test = cuentaLimpia(r.test);
  const casos = cuentaLimpia(r.casos);
  if (!test && !casos) return null;
  const out = { id: r.id, fecha: r.fecha, variante: r.variante, durMs: Number.isFinite(r.durMs) ? r.durMs : 0, aprobado: !!r.aprobado };
  if (test) out.test = test;
  if (casos) out.casos = casos;
  if (esObj(r.detalle)) {
    const detalle = {};
    const dt = test && detalleLimpio(r.detalle.test);
    const dc = casos && detalleLimpio(r.detalle.casos);
    if (dt) detalle.test = dt;
    if (dc) detalle.casos = dc;
    if (dt || dc) out.detalle = detalle;
  }
  return out;
}

function faseValida(f) {
  return (
    esObj(f) && Array.isArray(f.cods) && Array.isArray(f.dudas) && respuestasValidas(f.resp) && f.resp.length === f.cods.length && f.dudas.length === f.cods.length &&
    f.cods.length > 0 && f.cods.every(esCod) && Number.isInteger(f.i) && f.i >= 0 && f.i < f.cods.length && Number.isFinite(f.totalMs) && Number.isFinite(f.restanteMs) &&
    f.restanteMs >= 0 && f.restanteMs <= f.totalMs && (f.finMs === undefined || f.finMs === null || Number.isFinite(f.finMs))
  );
}
function enCursoValido(s) {
  if (!esObj(s) || !VARIANTES[s.variante] || !Number.isFinite(s.id)) return false;
  if (!["test", "descanso", "casos"].includes(s.fase)) return false;
  if (s.test && !faseValida(s.test)) return false;
  if (s.casos && !faseValida(s.casos)) return false;
  if (s.fase === "test" && !s.test) return false;
  if ((s.fase === "casos" || s.fase === "descanso") && !s.casos) return false;
  return true;
}

/** Mezcla lo guardado con la forma actual, para que una copia antigua, incompleta o dañada no rompa nada. */
export function normalizar(crudo) {
  const base = estadoVacio();
  if (!esObj(crudo) || crudo.v !== 1) return base;
  return {
    ...base,
    creado: Number(crudo.creado) || base.creado,
    ajustes: ajustesLimpios(crudo.ajustes),
    p: filtrado(crudo.p, esCod, registro),
    c: filtrado(crudo.c, esCod, registro),
    marcas: { p: filtrado(crudo.marcas?.p, esCod, (v) => (v ? 1 : undefined)), c: filtrado(crudo.marcas?.c, esCod, (v) => (v ? 1 : undefined)) },
    notas: { p: filtrado(crudo.notas?.p, esCod, nota), c: filtrado(crudo.notas?.c, esCod, nota) },
    dias: filtrado(crudo.dias, (k) => /^\d{1,6}$/.test(k), contadores(3)),
    primeras: { p: filtrado(crudo.primeras?.p, (k) => /^[A-Z]$/.test(k), contadores(2)), c: filtrado(crudo.primeras?.c, (k) => /^[A-Z]$/.test(k), contadores(2)) },
    historial: Array.isArray(crudo.historial) ? crudo.historial.map(simulacroLimpio).filter(Boolean).slice(0, MAX_HISTORIAL) : [],
    enCurso: enCursoValido(crudo.enCurso) ? crudo.enCurso : null,
  };
}

export function crearEstado(almacen, ahora = () => new Date()) {
  let d = estadoVacio();
  let persistente = true;
  let temporizador = 0;
  let alFallar = () => {};

  try {
    const crudo = almacen.getItem(CLAVE);
    if (crudo) {
      let leido = null;
      try {
        leido = JSON.parse(crudo);
      } catch {
        // texto que no se puede leer: se trata abajo
      }
      // Lo que no se entiende (dañado o de una versión posterior) no se pisa sin más: se aparta una copia.
      if (!esObj(leido) || leido.v !== 1) almacen.setItem(CLAVE_ILEGIBLE, crudo);
      d = normalizar(leido);
    }
  } catch {
    persistente = false;
  }

  function guardarYa() {
    clearTimeout(temporizador);
    temporizador = 0;
    try {
      almacen.setItem(CLAVE, JSON.stringify(d));
      persistente = true;
    } catch {
      if (persistente) alFallar();
      persistente = false;
    }
  }
  function guardar() {
    if (!temporizador) temporizador = setTimeout(guardarYa, 400);
  }

  const hoy = () => numDia(ahora());
  /** Máximo de días hasta el siguiente repaso: que todo vuelva a salir antes del examen. */
  function topeRepaso() {
    const faltan = diasHasta(d.ajustes.fechaExamen, hoy());
    return faltan === null || faltan < 1 ? Infinity : Math.max(1, faltan - 1);
  }

  /** Anota una respuesta. tipo "p" (test) o "c" (supuesto); resultado "bien", "mal" o "duda". */
  function anotar(tipo, cod, resultado) {
    const dia = hoy();
    const previo = d[tipo][cod];
    d[tipo][cod] = responder(previo, resultado, dia, topeRepaso());
    const log = (d.dias[dia] ||= [0, 0, 0]);
    log[0]++;
    if (resultado === "bien") log[1]++;
    if (!previo) {
      log[2]++;
      const m = (d.primeras[tipo][cod[1]] ||= [0, 0]);
      m[0]++;
      if (resultado === "bien") m[1]++;
    }
    guardar();
  }

  function alternarMarca(tipo, cod) {
    if (d.marcas[tipo][cod]) delete d.marcas[tipo][cod];
    else d.marcas[tipo][cod] = 1;
    guardar();
    return !!d.marcas[tipo][cod];
  }
  function ponerNota(tipo, cod, texto) {
    const t = texto.trim();
    if (t) d.notas[tipo][cod] = t.slice(0, MAX_NOTA);
    else delete d.notas[tipo][cod];
    guardar();
  }
  function ajustar(cambios) {
    d.ajustes = ajustesLimpios({ ...d.ajustes, ...cambios });
    guardarYa();
  }
  function guardarSimulacro(enCurso) {
    d.enCurso = enCurso;
    guardarYa();
  }
  function archivar(resultado) {
    d.historial.unshift(resultado);
    // Los simulacros antiguos conservan la nota, pero no el detalle pregunta a pregunta.
    d.historial.forEach((r, i) => {
      if (i >= 20) delete r.detalle;
    });
    d.historial.length = Math.min(d.historial.length, MAX_HISTORIAL);
    d.enCurso = null;
    guardarYa();
  }

  function exportar() {
    return JSON.stringify({ app: "transportista", exportado: new Date().toISOString(), estado: d });
  }
  /** Sustituye todo el progreso por el de una copia. Devuelve false si el texto no es una copia válida. */
  function importar(texto) {
    let obj;
    try {
      obj = JSON.parse(texto);
    } catch {
      return false;
    }
    if (!obj || obj.app !== "transportista" || !obj.estado || obj.estado.v !== 1) return false;
    d = normalizar(obj.estado);
    guardarYa();
    return true;
  }
  function borrarTodo() {
    const ajustes = d.ajustes;
    d = estadoVacio();
    d.ajustes = { ...d.ajustes, tema: ajustes.tema, letra: ajustes.letra };
    guardarYa();
  }

  return {
    get d() {
      return d;
    },
    get persistente() {
      return persistente;
    },
    set alFallar(fn) {
      alFallar = fn;
    },
    hoy,
    topeRepaso,
    anotar,
    alternarMarca,
    ponerNota,
    ajustar,
    guardar,
    guardarYa,
    guardarSimulacro,
    archivar,
    exportar,
    importar,
    borrarTodo,
  };
}
