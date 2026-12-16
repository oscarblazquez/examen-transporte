// Piezas que comparten varias pantallas: cabecera, paneles, barras, la pregunta y el supuesto.
import { h, icono, num, pct, hoja, aviso, vaciar } from "./ui.js";
import { MATERIAS, nombreMateria, nombreSubtema } from "./temario.js";
import { B } from "./datos.js";
import { E, volver } from "./nucleo.js";
import { resumen } from "./seleccion.js";
import { formatoPuntos } from "./examen.js";
import { descomponer, compatibles } from "./partes.js";
import { INTERVALOS } from "./srs.js";

export const LETRAS = "ABCDEFGH";

export function cabecera(titulo, { atras = false, acciones = [], sub = null } = {}) {
  return h(
    "header",
    { class: "cab" },
    atras
      ? h(
          "button",
          { class: "btn-icono", type: "button", "aria-label": "Volver", onclick: typeof atras === "function" ? atras : () => volver() },
          icono("volver"),
        )
      : null,
    h("div", { class: "cab-titulo" }, h("h1", { tabindex: "-1" }, titulo), sub ? h("p", { class: "cab-sub" }, sub) : null),
    acciones.length ? h("div", { class: "cab-acciones" }, acciones) : null,
  );
}

export const botonIcono = (nombre, etiqueta, onclick) =>
  h("button", { class: "btn-icono", type: "button", "aria-label": etiqueta, title: etiqueta, onclick }, icono(nombre));
export const enlaceIcono = (nombre, etiqueta, href) =>
  h("a", { class: "btn-icono", href, "aria-label": etiqueta, title: etiqueta }, icono(nombre));

export function panel(titulo, ...hijos) {
  return h("section", { class: "panel" }, titulo ? h("h2", { class: "panel-titulo" }, titulo) : null, hijos);
}

/** Fila de lista que lleva a otra pantalla o lanza una acción. */
export function fila({ titulo, sub, valor, href, onclick, letra, estado }) {
  const cuerpo = [
    letra ? h("span", { class: "fila-letra" }, letra) : null,
    h("span", { class: "fila-texto" }, h("span", { class: "fila-titulo" }, titulo), sub ? h("span", { class: "fila-sub" }, sub) : null),
    estado || null,
    valor !== undefined && valor !== null ? h("span", { class: "fila-valor num" }, valor) : null,
    icono("ir", 16),
  ];
  return href
    ? h("a", { class: "fila", href }, cuerpo)
    : h("button", { class: "fila", type: "button", onclick }, cuerpo);
}

export function pastilla(texto, clase = "") {
  return h("span", { class: "pastilla " + clase }, texto);
}

/**
 * Barra del banco: un tramo por materia, tan ancho como preguntas tiene (lo que pesa en el examen).
 * Azul claro: lo acertado. Azul: lo dominado (acertado otra vez en un repaso posterior). Es la seña de la app.
 */
export function barraBanco(tipo = "p") {
  const hoy = E.hoy();
  const total = (tipo === "c" ? B.codsC : B.codsP).length;
  return h(
    "div",
    { class: "banco", role: "img", "aria-label": "Dominio del banco por materias" },
    MATERIAS.map((m) => {
      const cods = B.porMateria[tipo][m.id];
      const r = resumen(cods, E.d[tipo], hoy);
      const acertado = cods.length ? r.acertadas / cods.length : 0;
      const dominado = cods.length ? r.dominadas / cods.length : 0;
      const peso = cods.length / total;
      return h(
        "div",
        { class: "banco-tramo", style: `flex:${peso} 1 0`, title: `${m.nombre}: ${pct(acertado)} acertado, ${pct(dominado)} dominado` },
        h(
          "div",
          { class: "banco-pista" },
          h("div", { class: "banco-relleno banco-acertado", style: `width:${acertado * 100}%` }),
          h("div", { class: "banco-relleno", style: `width:${dominado * 100}%` }),
        ),
        // Un tramo muy estrecho no tiene sitio para su letra: se quedaría encima de la de al lado.
        h("span", { class: "banco-letra" }, peso >= 0.035 ? m.id : ""),
      );
    }),
  );
}

/** Qué significa cada tono de la barra del banco. */
export function claveBanco(tipo = "p") {
  const o = tipo === "c" ? "o" : "a";
  return h(
    "p",
    { class: "banco-clave" },
    h("span", null, h("i", { class: "suave" }), `Acertad${o}`),
    h("span", null, h("i"), `Dominad${o}: acertad${o} otra vez en un repaso`),
  );
}

/** El banco entero con lo que llevas: para el final de una sesión. */
export function panelBanco(tipo = "p") {
  const r = resumen(tipo === "c" ? B.codsC : B.codsP, E.d[tipo], E.hoy());
  const que = tipo === "c" ? "supuestos" : "preguntas";
  const o = tipo === "c" ? "o" : "a";
  return panel(
    "Tu banco",
    barraBanco(tipo),
    claveBanco(tipo),
    h(
      "p",
      { class: "texto-suave" },
      `Llevas vist${o}s ${num(r.vistas)} de ${num(r.total)} ${que}: ${num(r.acertadas)} acertad${o}s (${num(r.dominadas)} ya dominad${o}s) y ${num(r.falladas)} por repasar.`,
    ),
  );
}

/** Barra de nota con la marca del mínimo para superar la prueba. */
export function barraNota({ etiqueta, puntos, max, minimo, detalle, estimada = false, provisional = false, grande = false }) {
  const frac = Math.max(0, Math.min(1, puntos / max));
  const supera = puntos >= minimo - 1e-9;
  return h(
    "div",
    { class: "nota" + (grande ? " nota-grande" : "") },
    h(
      "div",
      { class: "nota-cab" },
      h("span", { class: "nota-etiqueta" }, etiqueta),
      h(
        "span",
        { class: "nota-valor num" },
        h("strong", null, (estimada ? "≈ " : "") + formatoPuntos(estimada ? Math.round(puntos) : puntos)),
        ` de ${num(max)}`,
      ),
    ),
    h(
      "div",
      { class: "nota-pista" },
      h("div", { class: "nota-relleno" + (provisional ? " provisional" : supera ? " supera" : ""), style: `width:${frac * 100}%` }),
      h("div", { class: "nota-corte", style: `left:${(minimo / max) * 100}%` }),
    ),
    h(
      "div",
      { class: "nota-pie" },
      h("span", null, detalle || ""),
      h("span", { class: "num" }, `mínimo ${formatoPuntos(minimo)}`),
    ),
  );
}

export function metaItem(tipo, cod) {
  return h(
    "p",
    { class: "item-meta" },
    h("span", { class: "cod" }, cod),
    h("span", null, nombreMateria(cod[1])),
    h("span", { class: "item-sub" }, nombreSubtema(cod.slice(1, 4))),
  );
}

function botonOpcion({ letra, titulo, cuerpo, elegida, revelada, correcta, alElegir, descartada }) {
  let clase = "opcion";
  let estado = null;
  if (revelada) {
    if (correcta) {
      clase += " correcta";
      estado = elegida ? "Correcta: tu respuesta" : "Correcta";
    } else if (elegida) {
      clase += " incorrecta";
      estado = "Tu respuesta";
    }
  } else if (elegida) clase += " elegida";
  if (descartada && !revelada) clase += " descartada";
  return h(
    "button",
    {
      class: clase,
      type: "button",
      role: "radio",
      "aria-checked": String(!!elegida),
      disabled: revelada || !alElegir,
      onclick: alElegir,
    },
    titulo ? null : h("span", { class: "letra" }, letra),
    h("span", { class: "opcion-texto" }, titulo ? h("span", { class: "opcion-titulo" }, titulo) : null, cuerpo, estado ? h("span", { class: "opcion-estado" }, estado) : null),
  );
}

/** Pregunta de test. elegida: índice o null. revelada: enseña cuál es la correcta. */
export function vistaPregunta(q, { elegida = null, revelada = false, alElegir = null } = {}) {
  return h(
    "article",
    { class: "item" },
    metaItem("p", q.cod),
    h("h2", { class: "enunciado" }, q.texto),
    h(
      "div",
      { class: "opciones", role: "radiogroup", "aria-label": "Respuestas" },
      q.ops.map((texto, i) =>
        botonOpcion({
          letra: LETRAS[i],
          cuerpo: texto,
          elegida: elegida === i,
          revelada,
          correcta: q.sol === i,
          alElegir: alElegir ? () => alElegir(i) : null,
        }),
      ),
    ),
  );
}

const parrafos = (texto) => texto.split("\n").filter((l) => l.trim()).map((l) => h("p", null, l));

function cuerpoRespuesta(c, i) {
  const r = c.resp[i];
  if (!c.letras) return parrafos(r[0]);
  return r.map((parte, k) => h("span", { class: "parte" }, h("span", { class: "parte-letra" }, LETRAS[k] + ")"), " ", parte));
}

/**
 * Supuesto práctico con sus ocho respuestas. Con porPartes, además, deja contestar cada cuestión por
 * separado y va descartando las respuestas que ya no encajan.
 */
export function vistaCaso(c, { elegida = null, revelada = false, alElegir = null, porPartes = false, eleccion = [], alCambiarEleccion = null } = {}) {
  const cuestiones = porPartes ? descomponer(c.resp) : null;
  const vivas = cuestiones ? new Set(compatibles(cuestiones, eleccion, c.resp.length)) : null;
  const bloques = [
    metaItem("c", c.cod),
    h("div", { class: "enunciado-caso" }, parrafos(c.texto)),
  ];

  if (cuestiones) {
    bloques.push(
      h(
        "div",
        { class: "cuestiones" },
        cuestiones.map((ops, qi) =>
          h(
            "fieldset",
            { class: "cuestion" },
            h("legend", null, `Cuestión ${LETRAS[qi]}`),
            ops.map((o, oi) => {
              const marcada = eleccion[qi] === oi;
              const esCorrecta = o.respuestas.includes(c.sol);
              let clase = "contestacion";
              if (revelada) clase += esCorrecta ? " correcta" : marcada ? " incorrecta" : "";
              else if (marcada) clase += " elegida";
              return h(
                "button",
                {
                  class: clase,
                  type: "button",
                  "aria-pressed": String(marcada),
                  disabled: revelada,
                  onclick: () => {
                    const nueva = eleccion.slice();
                    nueva[qi] = marcada ? null : oi;
                    alCambiarEleccion?.(nueva);
                  },
                },
                o.texto,
              );
            }),
          ),
        ),
      ),
    );
    if (!revelada) {
      const n = vivas.size;
      bloques.push(
        h(
          "p",
          { class: "compatibles", "aria-live": "polite" },
          n === c.resp.length
            ? "Contesta cada cuestión y se irán descartando respuestas."
            : n === 0
              ? "Ninguna respuesta combina lo que has elegido. Cambia alguna cuestión."
              : n === 1
                ? "Queda una sola respuesta compatible."
                : `Quedan ${n} respuestas compatibles de ${c.resp.length}.`,
        ),
      );
    }
  }

  bloques.push(
    h(
      "div",
      { class: "opciones opciones-caso", role: "radiogroup", "aria-label": "Respuestas" },
      c.resp.map((_, i) => {
        const fuera = vivas ? !vivas.has(i) : false;
        if (fuera && !revelada) return null;
        if (cuestiones && revelada && i !== c.sol && i !== elegida) return null;
        // «Respuesta B», con todas las letras: dentro lleva sus propias A), B) y C) y no deben confundirse.
        return botonOpcion({
          letra: LETRAS[i],
          titulo: `Respuesta ${LETRAS[i]}`,
          cuerpo: cuerpoRespuesta(c, i),
          elegida: elegida === i,
          revelada,
          correcta: c.sol === i,
          alElegir: alElegir ? () => alElegir(i) : null,
        });
      }),
    ),
  );
  return h("article", { class: "item item-caso" }, bloques);
}

/** ¿Se puede resolver este supuesto por partes? */
export const tienePartes = (c) => !!descomponer(c.resp);

function textoRepaso(reg, hoy) {
  if (!reg) return "Sin contestar todavía.";
  const veces = reg[2] + reg[3];
  const faltan = reg[1] - hoy;
  const cuando = faltan <= 0 ? "toca repaso ya" : faltan === 1 ? "vuelve a salir mañana" : `vuelve a salir en ${faltan} días`;
  const hechas = veces === 0 ? "Vista sin contestar" : `Contestada ${veces} ${veces === 1 ? "vez" : "veces"}, ${reg[2]} bien`;
  return `${hechas}; ${cuando} (nivel ${reg[0]} de ${INTERVALOS.length - 1}).`;
}

/** Lo que se enseña al corregir: norma, referencia, nota propia y los botones de marcar y anotar. */
export function pieSolucion(tipo, it, { conHistoria = false } = {}) {
  const cont = h("div", { class: "solucion" });
  const pinta = () => {
    const marcada = !!E.d.marcas[tipo][it.cod];
    const nota = E.d.notas[tipo][it.cod];
    vaciar(
      cont,
      h(
        "dl",
        { class: "norma" },
        it.norma ? [h("dt", null, "Norma"), h("dd", null, it.norma)] : null,
        it.ref && it.ref !== it.norma ? [h("dt", null, "Referencia"), h("dd", null, it.ref)] : null,
        nota ? [h("dt", null, "Mi nota"), h("dd", { class: "nota-propia" }, nota)] : null,
        conHistoria ? [h("dt", null, "Repaso"), h("dd", null, textoRepaso(E.d[tipo][it.cod], E.hoy()))] : null,
      ),
      h(
        "div",
        { class: "solucion-acciones" },
        h(
          "button",
          {
            class: "btn btn-suave" + (marcada ? " activo" : ""),
            type: "button",
            "aria-pressed": String(marcada),
            onclick: () => {
              const ahora = E.alternarMarca(tipo, it.cod);
              aviso(ahora ? "Marcada para repasar" : "Marca quitada");
              pinta();
            },
          },
          icono("marca", 16),
          marcada ? "Marcada" : "Marcar",
        ),
        h(
          "button",
          { class: "btn btn-suave", type: "button", onclick: () => editarNota(tipo, it.cod, pinta) },
          icono("nota", 16),
          nota ? "Editar nota" : "Añadir nota",
        ),
      ),
    );
  };
  pinta();
  return cont;
}

function editarNota(tipo, cod, alGuardar) {
  const area = h("textarea", { rows: "5", maxlength: "2000", placeholder: "Tu regla para acordarte, un ejemplo, el artículo…" });
  area.value = E.d.notas[tipo][cod] || "";
  const hj = hoja(
    "Mi nota",
    h(
      "form",
      {
        class: "form-nota",
        onsubmit: (e) => {
          e.preventDefault();
          E.ponerNota(tipo, cod, area.value);
          hj.cerrar();
          alGuardar();
          aviso("Nota guardada");
        },
      },
      h("label", { class: "campo" }, h("span", null, `Nota para ${cod}`), area),
      h("button", { class: "btn btn-primario btn-ancho", type: "submit" }, "Guardar"),
    ),
  );
  area.focus();
}

/** Barra de avance de una sesión. */
export function avance(hechas, total) {
  return h(
    "div",
    { class: "avance", role: "progressbar", "aria-valuemin": "0", "aria-valuemax": String(total), "aria-valuenow": String(hechas) },
    h("div", { class: "avance-relleno", style: `width:${total ? (hechas / total) * 100 : 0}%` }),
  );
}

/** Lista con los datos del dominio de una materia o subtema. */
export function textoDominio(r) {
  if (!r.total) return "Sin preguntas";
  if (!r.vistas) return `${num(r.total)} sin ver`;
  return `${num(r.acertadas)} de ${num(r.total)} acertadas`;
}

export function vacio(texto, accion = null) {
  return h("div", { class: "vacio" }, h("p", null, texto), accion);
}
