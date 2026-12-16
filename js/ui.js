// Piezas mínimas para pintar pantallas sin librerías: crear elementos, iconos, avisos y diálogos.

/** h("div", { class: "x", onclick: fn }, hijos…) crea un elemento. Los hijos nulos o false se saltan. */
export function h(tag, props, ...hijos) {
  const el = document.createElement(tag);
  if (props) {
    for (const [k, v] of Object.entries(props)) {
      if (v === null || v === undefined || v === false) continue;
      if (k === "class") el.className = v;
      else if (k === "html") el.innerHTML = v;
      else if (k.startsWith("on")) el.addEventListener(k.slice(2), v);
      else if (k === "dataset") Object.assign(el.dataset, v);
      else if (k === "style") el.style.cssText = v;
      else if (v === true) el.setAttribute(k, "");
      else el.setAttribute(k, v);
    }
  }
  poner(el, hijos);
  return el;
}

function poner(el, hijos) {
  for (const c of hijos) {
    if (c === null || c === undefined || c === false) continue;
    if (Array.isArray(c)) poner(el, c);
    else el.append(c instanceof Node ? c : document.createTextNode(String(c)));
  }
}

export function vaciar(el, ...hijos) {
  el.replaceChildren();
  poner(el, hijos);
  return el;
}

// Iconos de línea, 24x24, trazo 1.75. Solo formas; el color lo pone el texto.
const TRAZOS = {
  inicio: '<path d="M4 11.5 12 4l8 7.5"/><path d="M6.5 10v9.5h11V10"/>',
  test: '<rect x="4" y="4" width="16" height="16" rx="2"/><path d="m8 12 3 3 5-6"/>',
  supuestos: '<path d="M6 3.5h9l4 4V20.5H6z"/><path d="M14.5 3.5V8H19"/><path d="M9 12h7M9 15.5h7"/>',
  tarjetas: '<rect x="3.5" y="7" width="13" height="12" rx="2"/><path d="M7.5 7V5.5a1 1 0 0 1 1-1h11a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1h-3"/>',
  progreso: '<path d="M4 20V4"/><path d="M4 20h16"/><path d="M8 16v-4M12 16V8M16 16v-6"/>',
  buscar: '<circle cx="11" cy="11" r="6.5"/><path d="m16 16 4.5 4.5"/>',
  ajustes:
    '<circle cx="12" cy="12" r="3"/><path d="M12 3v2.5M12 18.5V21M3 12h2.5M18.5 12H21M5.6 5.6l1.8 1.8M16.6 16.6l1.8 1.8M5.6 18.4l1.8-1.8M16.6 7.4l1.8-1.8"/>',
  volver: '<path d="M15 5 8 12l7 7"/>',
  cerrar: '<path d="M6 6l12 12M18 6 6 18"/>',
  marca: '<path d="M7 4h10v16l-5-3.5L7 20z"/>',
  nota: '<path d="M5 19.5V16L16 5l3 3L8 19.5z"/><path d="M13.5 7.5l3 3"/>',
  reloj: '<circle cx="12" cy="12" r="8.5"/><path d="M12 7.5V12l3 2"/>',
  rejilla: '<rect x="4" y="4" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="4" width="6.5" height="6.5" rx="1"/><rect x="4" y="13.5" width="6.5" height="6.5" rx="1"/><rect x="13.5" y="13.5" width="6.5" height="6.5" rx="1"/>',
  ir: '<path d="m9 5 7 7-7 7"/>',
  bien: '<path d="m5 12.5 4.5 4.5L19 7.5"/>',
  mal: '<path d="M6.5 6.5l11 11M17.5 6.5l-11 11"/>',
  info: '<circle cx="12" cy="12" r="8.5"/><path d="M12 11v5.5M12 7.5v.5"/>',
  bandera: '<path d="M6 21V4"/><path d="M6 5h11l-2 3.5 2 3.5H6"/>',
};

export function icono(nombre, tam = 20) {
  const span = document.createElement("span");
  span.className = "ico";
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = `<svg viewBox="0 0 24 24" width="${tam}" height="${tam}" fill="none" stroke="currentColor" stroke-width="1.75" stroke-linecap="round" stroke-linejoin="round">${TRAZOS[nombre] || ""}</svg>`;
  return span;
}

/** La marca: una hoja de test con cuatro respuestas y una señalada. */
export function logo(tam = 24) {
  const span = document.createElement("span");
  span.className = "logo";
  span.setAttribute("aria-hidden", "true");
  span.innerHTML = `<svg viewBox="0 0 24 24" width="${tam}" height="${tam}"><rect width="24" height="24" rx="5" class="logo-fondo"/><g class="logo-lineas"><rect x="5" y="5.5" width="14" height="2.5" rx="1"/><rect x="5" y="10.75" width="14" height="2.5" rx="1" class="logo-marcada"/><rect x="5" y="16" width="9" height="2.5" rx="1"/></g></svg>`;
  return span;
}

/** 4475 → «4.475». Siempre con punto de millar, también en números de cuatro cifras. */
export function num(n) {
  return String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ".");
}
/** Porcentaje sin decimales. El espacio antes de % no se parte al final de una línea. */
export const pct = (x) => Math.round(x * 100) + "\u00a0%";
/**
 * ¿Cuenta esta tecla como atajo de la pantalla? No con Ctrl, Cmd o Alt (copiar, buscar…), ni mientras se escribe,
 * ni con un diálogo abierto.
 */
export function esAtajo(e) {
  if (e.ctrlKey || e.metaKey || e.altKey || e.isComposing) return false;
  return !e.target.closest?.("textarea, input, select, dialog, [contenteditable]");
}
/** Intro o espacio sobre un botón o un enlace es pulsar ese botón, no un atajo de la pantalla. */
export const sobreControl = (e) => !!e.target.closest?.("button, a, summary");

export const plural = (n, uno, varios) => `${num(n)} ${n === 1 ? uno : varios}`;

export function fechaCorta(ms) {
  return new Date(ms).toLocaleDateString("es-ES", { day: "numeric", month: "short", year: "numeric" });
}
export function fechaHora(ms) {
  const d = new Date(ms);
  return (
    d.toLocaleDateString("es-ES", { day: "numeric", month: "short" }) +
    ", " +
    d.toLocaleTimeString("es-ES", { hour: "2-digit", minute: "2-digit" })
  );
}
/** 7323 s → «2:02:03»; por debajo de una hora, «12:05». */
export function reloj(seg) {
  const s = Math.max(0, Math.floor(seg));
  const hh = Math.floor(s / 3600);
  const mm = Math.floor((s % 3600) / 60);
  const ss = String(s % 60).padStart(2, "0");
  return hh ? `${hh}:${String(mm).padStart(2, "0")}:${ss}` : `${mm}:${ss}`;
}
/** Duración en palabras: «1 h 20 min», «35 min». */
export function duracion(min) {
  const hh = Math.floor(min / 60);
  const mm = Math.round(min % 60);
  if (!hh) return `${mm}\u00a0min`;
  return mm ? `${hh}\u00a0h ${mm}\u00a0min` : `${hh}\u00a0h`;
}

let avisoT = 0;
export function aviso(texto) {
  let el = document.getElementById("aviso");
  if (!el) {
    el = h("div", { id: "aviso", role: "status", "aria-live": "polite" });
    document.body.append(el);
  }
  el.textContent = texto;
  el.classList.add("visible");
  clearTimeout(avisoT);
  avisoT = setTimeout(() => el.classList.remove("visible"), 2000);
}
/** Quita el aviso sin esperar (al cambiar de pantalla). */
export function quitarAviso() {
  clearTimeout(avisoT);
  document.getElementById("aviso")?.classList.remove("visible");
}

/** Diálogo de confirmación propio (confirm() no existe en una app instalada en iOS). Devuelve true o false. */
export function confirmar({ titulo, texto, aceptar = "Aceptar", cancelar = "Cancelar", peligro = false }) {
  return new Promise((resolver) => {
    const dlg = h(
      "dialog",
      { class: "dialogo", "aria-labelledby": "dlg-t" },
      h("h2", { id: "dlg-t" }, titulo),
      texto ? h("p", null, texto) : null,
      h(
        "div",
        { class: "dialogo-botones" },
        cancelar ? h("button", { class: "btn", type: "button", onclick: () => cerrar(false) }, cancelar) : null,
        h("button", { class: "btn " + (peligro ? "btn-peligro" : "btn-primario"), type: "button", onclick: () => cerrar(true) }, aceptar),
      ),
    );
    function cerrar(v) {
      dlg.close();
      dlg.remove();
      resolver(v);
    }
    dlg.addEventListener("cancel", (e) => {
      e.preventDefault();
      cerrar(false);
    });
    document.body.append(dlg);
    dlg.showModal();
  });
}

/** Hoja que sube desde abajo (en pantallas anchas, un diálogo centrado). Devuelve { cerrar }. */
export function hoja(titulo, contenido, { alCerrar } = {}) {
  const dlg = h(
    "dialog",
    { class: "hoja", "aria-label": titulo },
    h(
      "div",
      { class: "hoja-cabecera" },
      h("h2", null, titulo),
      h("button", { class: "btn-icono", type: "button", "aria-label": "Cerrar", onclick: () => cerrar() }, icono("cerrar")),
    ),
    h("div", { class: "hoja-cuerpo" }, contenido),
  );
  function cerrar() {
    if (!dlg.isConnected) return;
    dlg.close();
    dlg.remove();
    alCerrar?.();
  }
  dlg.addEventListener("cancel", (e) => {
    e.preventDefault();
    cerrar();
  });
  dlg.addEventListener("click", (e) => {
    if (e.target === dlg) cerrar();
  });
  document.body.append(dlg);
  dlg.showModal();
  return { cerrar };
}

/** Grupo de botones de elección única o múltiple. opciones: [{ valor, texto, extra }] */
export function selector({ opciones, valor, multiple = false, alCambiar, etiqueta }) {
  let actual = multiple ? new Set(valor) : valor;
  const cont = h("div", { class: "selector", role: "group", "aria-label": etiqueta });
  const pinta = () => {
    vaciar(
      cont,
      opciones.map((o) => {
        const activo = multiple ? actual.has(o.valor) : actual === o.valor;
        return h(
          "button",
          {
            type: "button",
            class: "chip" + (activo ? " activo" : ""),
            "aria-pressed": String(activo),
            disabled: o.desactivada,
            onclick: () => {
              if (multiple) {
                if (actual.has(o.valor)) actual.delete(o.valor);
                else actual.add(o.valor);
                alCambiar?.([...actual]);
              } else {
                actual = o.valor;
                alCambiar?.(actual);
              }
              pinta();
            },
          },
          o.texto,
          o.extra !== undefined ? h("span", { class: "chip-extra num" }, o.extra) : null,
        );
      }),
    );
  };
  pinta();
  return cont;
}
