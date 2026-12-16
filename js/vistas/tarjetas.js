// Pestaña Tarjetas: tandas para memorizar, por materia o por tipo.
import { h, num } from "../ui.js";
import { B, esCifra } from "../datos.js";
import { E } from "../nucleo.js";
import { cabecera, panel, fila, enlaceIcono } from "../componentes.js";
import { resumen } from "../seleccion.js";
import { MATERIAS } from "../temario.js";
import { tandaTarjetas, colaGuiada } from "../acciones.js";

export function pantalla() {
  const hoy = E.hoy();
  const r = resumen(B.codsP, E.d.p, hoy);
  const n = E.d.ajustes.porSesion;
  const cola = colaGuiada("p", [], n);
  const repasos = cola.filter((c) => E.d.p[c]).length;
  const cifras = B.codsP.filter(esCifra).length;
  const marcadas = Object.keys(E.d.marcas.p).length;

  const hoyPanel = panel(
    "Tarjetas de hoy",
    h(
      "div",
      { class: "cifras" },
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(r.vencidas)), h("span", { class: "cifra-nombre" }, r.vencidas === 1 ? "repaso pendiente" : "repasos pendientes")),
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(r.acertadas)), h("span", { class: "cifra-nombre" }, r.acertadas === 1 ? "acertada" : "acertadas")),
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(r.nuevas)), h("span", { class: "cifra-nombre" }, "sin ver")),
    ),
    h(
      "button",
      { class: "btn btn-primario btn-ancho btn-grande", type: "button", onclick: () => tandaTarjetas({ filtro: "guiada" }, { titulo: "Tarjetas de hoy" }) },
      `Empezar ${num(cola.length)} tarjetas`,
    ),
    h("p", { class: "texto-suave centro" }, `${num(repasos)} de repaso y ${num(cola.length - repasos)} nuevas.`),
  );

  const metodo = panel(
    "Cómo usarlas",
    h(
      "ol",
      { class: "pasos" },
      h("li", null, "Lee la pregunta y di la respuesta para ti, sin ver las opciones."),
      h("li", null, "Gira la tarjeta y compara."),
      h("li", null, "Califícate con sinceridad. Lo que sabes vuelve a salir a los 7, 15 y 30 días; lo que no, mañana."),
    ),
    h(
      "p",
      { class: "texto-suave" },
      "Recordar sin pistas cuesta más que elegir entre cuatro opciones y por eso se queda mejor. Las tarjetas y los test comparten el mismo progreso.",
    ),
  );

  const especiales = panel(
    "Tandas especiales",
    h(
      "div",
      { class: "lista" },
      fila({
        titulo: "Falladas",
        sub: "Lo último que no supiste",
        valor: num(r.falladas),
        onclick: () => tandaTarjetas({ filtro: "falladas" }, { titulo: "Tarjetas falladas" }),
      }),
      fila({
        titulo: "Cifras y plazos",
        sub: "Preguntas cuya respuesta es un número: días, importes, pesos, porcentajes",
        valor: num(cifras),
        onclick: () => tandaTarjetas({ filtro: "cifras" }, { titulo: "Cifras y plazos" }),
      }),
      fila({
        titulo: "Marcadas",
        valor: num(marcadas),
        onclick: () => tandaTarjetas({ filtro: "marcadas" }, { titulo: "Tarjetas marcadas" }),
      }),
    ),
  );

  const materias = panel(
    "Por materia",
    h(
      "div",
      { class: "lista" },
      MATERIAS.map((m) => {
        const rm = resumen(B.porMateria.p[m.id], E.d.p, hoy);
        return fila({
          letra: m.id,
          titulo: m.nombre,
          sub: `${num(rm.vencidas)} de repaso, ${num(rm.nuevas)} sin ver`,
          onclick: () => tandaTarjetas({ claves: [m.id], filtro: "guiada" }, { titulo: `Tarjetas de ${m.nombre}` }),
        });
      }),
    ),
  );

  return h(
    "div",
    { class: "pagina" },
    cabecera("Tarjetas", { acciones: [enlaceIcono("buscar", "Buscar en el banco", "#/buscar"), enlaceIcono("ajustes", "Ajustes", "#/ajustes")] }),
    h("div", { class: "rejilla" }, h("div", { class: "col" }, hoyPanel, especiales), h("div", { class: "col" }, metodo, materias)),
  );
}
