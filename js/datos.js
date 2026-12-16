// Carga el banco oficial (datos/preguntas.json y datos/supuestos.json) y lo deja listo para consultar.
import { MATERIAS } from "./temario.js";

export const B = {
  listo: false,
  version: "",
  fecha: "",
  P: new Map(), // preguntas de test por código
  C: new Map(), // supuestos por código
  codsP: [],
  codsC: [],
  porMateria: { p: {}, c: {} },
  porSubtema: { p: {}, c: {} },
};

function indexar(tipo, cod) {
  (B.porMateria[tipo][cod[1]] ||= []).push(cod);
  (B.porSubtema[tipo][cod.slice(1, 4)] ||= []).push(cod);
}

export async function cargarBanco() {
  const pedir = async (f) => {
    const r = await fetch(f);
    if (!r.ok) throw new Error(`No se pudo cargar ${f} (${r.status})`);
    return r.json();
  };
  const [jp, jc] = await Promise.all([pedir("datos/preguntas.json"), pedir("datos/supuestos.json")]);
  B.version = jp.version;
  B.fecha = jp.fecha;
  for (const m of MATERIAS) {
    B.porMateria.p[m.id] = [];
    B.porMateria.c[m.id] = [];
  }
  for (const [cod, texto, a, b, c, d, sol, norma, ref] of jp.items) {
    B.P.set(cod, { t: "p", cod, texto, ops: [a, b, c, d], sol, norma, ref: ref || "" });
    B.codsP.push(cod);
    indexar("p", cod);
  }
  for (const [cod, texto, resp, sol, norma, ref, letras] of jc.items) {
    B.C.set(cod, { t: "c", cod, texto, resp, sol, norma, ref: ref || "", letras: !!letras });
    B.codsC.push(cod);
    indexar("c", cod);
  }
  B.listo = true;
}

export const item = (tipo, cod) => (tipo === "c" ? B.C : B.P).get(cod);
export const codsDe = (tipo) => (tipo === "c" ? B.codsC : B.codsP);

/** Códigos de un conjunto de materias o subtemas («A», «E07»…). Sin claves, todo el banco. */
export function codsDeClaves(tipo, claves) {
  if (!claves || !claves.length) return codsDe(tipo).slice();
  const out = [];
  for (const k of claves) out.push(...((k.length === 1 ? B.porMateria : B.porSubtema)[tipo][k] || []));
  return out;
}

const cifras = new Map();
/** Pregunta «de cifras»: las cuatro respuestas llevan números (plazos, importes, porcentajes, pesos…). */
export function esCifra(cod) {
  if (!cifras.has(cod)) cifras.set(cod, B.P.get(cod).ops.every((o) => /\d/.test(o)));
  return cifras.get(cod);
}

export const sinAcentos = (s) =>
  s
    .toLowerCase()
    .normalize("NFD")
    .replace(/[̀-ͯ]/g, "");

let indice = null;
/** Busca en enunciados, respuestas, normas y códigos. Todas las palabras tienen que aparecer. */
export function buscar(consulta, limite = 60) {
  const palabras = sinAcentos(consulta).split(/\s+/).filter(Boolean);
  if (!palabras.length) return { total: 0, resultados: [] };
  if (!indice) {
    indice = [];
    for (const q of B.P.values()) indice.push(["p", q.cod, sinAcentos(`${q.cod} ${q.texto} ${q.ops.join(" ")} ${q.norma}`)]);
    for (const c of B.C.values()) indice.push(["c", c.cod, sinAcentos(`${c.cod} ${c.texto} ${c.norma}`)]);
  }
  const resultados = [];
  let total = 0;
  for (const [tipo, cod, texto] of indice) {
    if (palabras.every((w) => texto.includes(w))) {
      total++;
      if (resultados.length < limite) resultados.push({ tipo, cod });
    }
  }
  return { total, resultados };
}
