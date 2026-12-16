// Arranques de sesión que usan varias pantallas.
import { aviso } from "./ui.js";
import { codsDeClaves, esCifra } from "./datos.js";
import { E } from "./nucleo.js";
import { colaEstudio, filtrar } from "./seleccion.js";
import { barajar } from "./examen.js";
import { iniciarEstudio } from "./vistas/estudio.js";
import { iniciarTarjetas } from "./vistas/tarjeta.js";

export const SUPUESTOS_POR_SESION = 3;

const contexto = (tipo) => ({ prog: E.d[tipo], hoy: E.hoy(), marcas: E.d.marcas[tipo], esCifra: tipo === "p" ? esCifra : () => false });

/** Cola de la sesión guiada: repasos que tocan y, después, preguntas nuevas. */
export function colaGuiada(tipo = "p", claves = [], n = null) {
  return colaEstudio({
    cods: codsDeClaves(tipo, claves),
    prog: E.d[tipo],
    hoy: E.hoy(),
    n: n || (tipo === "p" ? E.d.ajustes.porSesion : SUPUESTOS_POR_SESION),
  });
}

/** «Estudiar ahora»: la app decide qué toca. */
export function estudiarAhora({ tipo = "p", claves = [], titulo = null, origen = "/" } = {}) {
  const repetir = () => colaGuiada(tipo, claves);
  const ok = iniciarEstudio({
    tipo,
    titulo: titulo || (tipo === "p" ? "Estudio guiado" : "Supuestos guiados"),
    cods: repetir(),
    origen,
    repetir,
  });
  if (!ok) aviso("No hay nada que estudiar aquí.");
  return ok;
}

/** Sesión a medida: materias, filtro, cantidad y orden. */
export function codsLibres({ tipo = "p", claves = [], filtro = "todas", n = 20, orden = "azar" }) {
  let cods = filtrar(codsDeClaves(tipo, claves), filtro, contexto(tipo));
  if (orden === "azar") cods = barajar(cods);
  return n ? cods.slice(0, n) : cods;
}

export function sesionLibre(opciones, { titulo, origen = "/test" } = {}) {
  const repetir = () => codsLibres(opciones);
  const ok = iniciarEstudio({ tipo: opciones.tipo || "p", titulo, cods: repetir(), origen, repetir });
  if (!ok) aviso("No hay preguntas con ese filtro.");
  return ok;
}

/** Tanda de tarjetas. filtro "guiada" = repasos que tocan y nuevas; si no, uno de los filtros de las listas. */
export function codsTarjetas({ claves = [], filtro = "guiada" }) {
  const n = E.d.ajustes.porSesion;
  if (filtro === "guiada") return colaGuiada("p", claves, n);
  return barajar(filtrar(codsDeClaves("p", claves), filtro, contexto("p"))).slice(0, n);
}

export function tandaTarjetas(opciones, { titulo, origen = "/tarjetas" } = {}) {
  const repetir = () => codsTarjetas(opciones);
  const ok = iniciarTarjetas({ titulo, cods: repetir(), origen, repetir });
  if (!ok) aviso("No hay tarjetas con ese filtro.");
  return ok;
}
