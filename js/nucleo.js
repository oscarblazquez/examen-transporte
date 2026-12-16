// Estado compartido por todas las pantallas.
import { crearEstado } from "./estado.js";

function almacen() {
  try {
    const k = "__prueba__";
    localStorage.setItem(k, "1");
    localStorage.removeItem(k);
    return localStorage;
  } catch {
    // Navegación privada o almacenamiento bloqueado: se trabaja en memoria y se avisa.
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, v), removeItem: (k) => m.delete(k), enMemoria: true };
  }
}

export const ALMACEN = almacen();
export const E = crearEstado(ALMACEN);

/** Estado de la instalación: contenido ya guardado para usar sin conexión, y aviso de instalación del navegador. */
export const red = { lista: false, instalar: null };

/** Sesiones en marcha (se pierden al cerrar la app; el simulacro no, que va guardado). */
export const sesiones = { estudio: null, tarjetas: null };

export function ir(ruta) {
  if (location.hash === "#" + ruta) window.dispatchEvent(new HashChangeEvent("hashchange"));
  else location.hash = ruta;
}
/** Rutas visitadas, la actual al final. La mantiene main.js. */
export const pila = [];

/** Sale de una pantalla completa (sesión, simulacro) hacia ruta, sin que el botón Atrás vuelva a meterse en ella. */
export function salirA(ruta) {
  if (pila.length > 1 && pila[pila.length - 2] === ruta) history.back();
  else location.replace("#" + ruta);
}

export function volver(porDefecto = "/") {
  if (history.length > 1) history.back();
  else ir(porDefecto);
}
