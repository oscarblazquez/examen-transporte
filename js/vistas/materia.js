// Una materia con sus subtemas, y la lectura rápida de un subtema (pregunta y respuesta correcta, sin opciones).
import { h, vaciar, num, pct, plural } from "../ui.js";
import { B, item } from "../datos.js";
import { E, ir } from "../nucleo.js";
import { cabecera, panel, pastilla, LETRAS, vacio } from "../componentes.js";
import { resumen } from "../seleccion.js";
import { CAJA_DOMINADA } from "../srs.js";
import { MATERIAS, nombreSubtema, nombreMateria } from "../temario.js";
import { estudiarAhora, sesionLibre, tandaTarjetas } from "../acciones.js";

export function pantallaMateria(id) {
  const m = MATERIAS.find((x) => x.id === id);
  if (!m) {
    ir("/test");
    return h("div");
  }
  const hoy = E.hoy();
  const r = resumen(B.porMateria.p[id], E.d.p, hoy);
  const casos = B.porMateria.c[id].length;
  const origen = `/temario/${id}`;

  const que = [`${num(r.total)} preguntas`, casos ? `${num(casos)} supuestos` : ""].filter(Boolean).join(" y ");
  return h(
    "div",
    { class: "pagina pagina-estrecha" },
    cabecera(`${id}. ${m.nombre}`, {
      atras: () => ir("/test"),
      sub: `${que}. ${plural(r.acertadas, "acertada", "acertadas")} (${pct(r.total ? r.acertadas / r.total : 0)}).`,
    }),
    h(
      "div",
      { class: "tres-botones" },
      h("button", { class: "btn btn-primario", type: "button", onclick: () => estudiarAhora({ claves: [id], titulo: `Estudio de ${m.nombre}`, origen }) }, "Estudiar"),
      h("button", { class: "btn", type: "button", onclick: () => tandaTarjetas({ claves: [id], filtro: "guiada" }, { titulo: `Tarjetas de ${m.nombre}`, origen }) }, "Tarjetas"),
      casos ? h("a", { class: "btn", href: `#/casos/${id}` }, "Supuestos") : null,
    ),
    panel(
      "Subtemas",
      h(
        "div",
        { class: "subtemas" },
        m.subtemas.map((nombre, i) => {
          const clave = id + String(i + 1).padStart(2, "0");
          const cods = B.porSubtema.p[clave] || [];
          const rs = resumen(cods, E.d.p, hoy);
          const acertado = rs.total ? rs.acertadas / rs.total : 0;
          const dominado = rs.total ? rs.dominadas / rs.total : 0;
          const cuenta = [`${num(rs.total)} preguntas`, plural(rs.vistas, "vista", "vistas"), rs.falladas ? plural(rs.falladas, "fallada", "falladas") : ""].filter(Boolean).join(", ");
          return h(
            "div",
            { class: "subtema" },
            h(
              "div",
              { class: "subtema-cab" },
              h("span", { class: "cod" }, clave),
              h("span", { class: "subtema-nombre" }, nombre),
              h("span", { class: "num subtema-pct" }, pct(acertado)),
            ),
            h(
              "div",
              { class: "pista" },
              h("div", { class: "pista-relleno pista-acertado", style: `width:${acertado * 100}%` }),
              h("div", { class: "pista-relleno", style: `width:${dominado * 100}%` }),
            ),
            h(
              "div",
              { class: "subtema-pie" },
              h("span", null, cuenta),
              h(
                "span",
                { class: "subtema-acciones" },
                h("a", { class: "btn-texto", href: `#/leer/${clave}`, "aria-label": `Leer ${nombre}` }, "Leer"),
                h("button", { class: "btn-texto", type: "button", "aria-label": `Estudiar ${nombre}`, onclick: () => estudiarAhora({ claves: [clave], titulo: nombre, origen }) }, "Estudiar"),
                h(
                  "button",
                  { class: "btn-texto", type: "button", "aria-label": `Test de ${nombre}`, onclick: () => sesionLibre({ claves: [clave], n: 20 }, { titulo: `Test: ${nombre}`, origen }) },
                  "Test",
                ),
              ),
            ),
          );
        }),
      ),
    ),
  );
}

/** Lectura rápida: cada pregunta con su respuesta correcta a la vista. La primera pasada más rápida al banco. */
export function pantallaLeer(clave) {
  const cods = B.porSubtema.p[clave];
  if (!cods) {
    ir("/test");
    return h("div");
  }
  const hoy = E.hoy();
  let visibles = 30;
  const lista = h("div", { class: "lectura" });

  function pinta() {
    vaciar(
      lista,
      cods.slice(0, visibles).map((cod) => {
        const q = item("p", cod);
        const reg = E.d.p[cod];
        return h(
          "a",
          { class: "lectura-item", href: `#/ver/p/${cod}` },
          h(
            "p",
            { class: "item-meta" },
            h("span", { class: "cod" }, cod),
            reg ? pastilla(reg[4] ? (reg[0] >= CAJA_DOMINADA ? "Dominada" : "Acertada") : "Fallada", reg[4] ? (reg[0] >= CAJA_DOMINADA ? "positiva" : "") : "negativa") : null,
            E.d.marcas.p[cod] ? pastilla("Marcada") : null,
          ),
          h("p", { class: "lectura-pregunta" }, q.texto),
          h("p", { class: "lectura-respuesta" }, h("span", { class: "letra" }, LETRAS[q.sol]), q.ops[q.sol]),
          q.norma ? h("p", { class: "lectura-norma" }, q.norma) : null,
        );
      }),
      visibles < cods.length
        ? h(
            "button",
            {
              class: "btn btn-ancho",
              type: "button",
              onclick: () => {
                visibles += 30;
                pinta();
              },
            },
            `Ver más (quedan ${num(cods.length - visibles)})`,
          )
        : null,
    );
  }
  pinta();

  const r = resumen(cods, E.d.p, hoy);
  const origen = `/leer/${clave}`;
  return h(
    "div",
    { class: "pagina" },
    cabecera(nombreSubtema(clave), {
      atras: () => ir(`/temario/${clave[0]}`),
      sub: `${nombreMateria(clave[0])}. ${num(cods.length)} preguntas, ${num(r.vistas)} vistas.`,
    }),
    h(
      "div",
      { class: "dos-botones" },
      h("button", { class: "btn btn-primario", type: "button", onclick: () => estudiarAhora({ claves: [clave], titulo: nombreSubtema(clave), origen }) }, "Estudiar"),
      h(
        "button",
        { class: "btn", type: "button", onclick: () => tandaTarjetas({ claves: [clave], filtro: "guiada" }, { titulo: `Tarjetas: ${nombreSubtema(clave)}`, origen }) },
        "Tarjetas",
      ),
    ),
    h("p", { class: "texto-suave" }, "Lee la pregunta y su respuesta correcta. Las que van seguidas suelen preguntar lo mismo de otra forma: fíjate en qué cambia."),
    cods.length ? lista : vacio("Este subtema no tiene preguntas."),
  );
}
