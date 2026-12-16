// Pestaña Supuestos: práctica guiada, simulacro de la segunda prueba y la lista de casos por materia.
import { h, vaciar, num, pct, plural, selector, confirmar } from "../ui.js";
import { B, item } from "../datos.js";
import { E, ir } from "../nucleo.js";
import { cabecera, panel, fila, enlaceIcono, pastilla, vacio, barraBanco, claveBanco } from "../componentes.js";
import { resumen, filtrar } from "../seleccion.js";
import { CAJA_DOMINADA } from "../srs.js";
import { MATERIAS, nombreSubtema } from "../temario.js";
import { estudiarAhora, sesionLibre, SUPUESTOS_POR_SESION } from "../acciones.js";
import { iniciarEstudio } from "./estudio.js";
import { crearSimulacro, descripcionVariante } from "./simulacro.js";

async function lanzarSimulacro() {
  if (E.d.enCurso) {
    const ok = await confirmar({
      titulo: "Ya tienes un simulacro a medias",
      texto: "Si empiezas otro, el que tienes a medias se pierde sin corregir.",
      aceptar: "Empezar otro",
      cancelar: "Cancelar",
      peligro: true,
    });
    if (!ok) return;
  }
  crearSimulacro("casos4");
}

export function pantalla() {
  const hoy = E.hoy();
  const r = resumen(B.codsC, E.d.c, hoy);
  const marcados = Object.keys(E.d.marcas.c).length;

  const practicar = panel(
    "Practicar",
    h(
      "div",
      { class: "cifras" },
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(r.vencidas)), h("span", { class: "cifra-nombre" }, r.vencidas === 1 ? "repaso pendiente" : "repasos pendientes")),
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(r.acertadas)), h("span", { class: "cifra-nombre" }, r.acertadas === 1 ? "acertado" : "acertados")),
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(r.nuevas)), h("span", { class: "cifra-nombre" }, "sin ver")),
    ),
    h(
      "button",
      { class: "btn btn-primario btn-ancho btn-grande", type: "button", onclick: () => estudiarAhora({ tipo: "c", origen: "/supuestos" }) },
      `Practicar ${SUPUESTOS_POR_SESION} supuestos`,
    ),
    h(
      "p",
      { class: "texto-suave" },
      "Corrección al momento. Casi todos preguntan dos o tres cuestiones: contéstalas por partes y la app descarta las respuestas que ya no encajan.",
    ),
  );

  const prueba = panel(
    "Simulacro de la segunda prueba",
    h(
      "div",
      { class: "lista" },
      fila({ titulo: "4 supuestos al azar", sub: descripcionVariante("casos4") + ", puntuación oficial", onclick: lanzarSimulacro }),
      fila({
        titulo: "Repasar fallados",
        sub: "Los últimos que contestaste mal",
        valor: num(r.falladas),
        onclick: () => sesionLibre({ tipo: "c", filtro: "falladas", n: SUPUESTOS_POR_SESION }, { titulo: "Supuestos fallados", origen: "/supuestos" }),
      }),
      fila({
        titulo: "Marcados",
        valor: num(marcados),
        onclick: () => sesionLibre({ tipo: "c", filtro: "marcadas", n: SUPUESTOS_POR_SESION }, { titulo: "Supuestos marcados", origen: "/supuestos" }),
      }),
    ),
  );

  const estrategia = panel(
    "La cuenta que decide esta prueba",
    h(
      "p",
      null,
      "Son solo 4 supuestos y hacen falta 100 puntos de 200. Dos aciertos y dos en blanco aprueban la prueba; dos aciertos y un fallo, no.",
    ),
    h(
      "p",
      { class: "texto-suave" },
      "Contestar a ciegas entre ocho respuestas resta. Contesta cuando, descartando por partes, te queden tres respuestas o menos.",
    ),
    h("div", { class: "lista" }, fila({ titulo: "Reglas y estrategia", href: "#/reglas" })),
  );

  const materias = panel(
    "Supuestos por materia",
    barraBanco("c"),
    claveBanco("c"),
    h(
      "div",
      { class: "lista" },
      MATERIAS.map((m) => {
        const cods = B.porMateria.c[m.id];
        const rm = resumen(cods, E.d.c, hoy);
        return fila({
          letra: m.id,
          titulo: m.nombre,
          sub: `${num(rm.total)} supuestos, ${plural(rm.vistas, "visto", "vistos")}`,
          valor: pct(rm.total ? rm.acertadas / rm.total : 0),
          href: `#/casos/${m.id}`,
        });
      }),
    ),
  );

  return h(
    "div",
    { class: "pagina" },
    cabecera("Supuestos", { acciones: [enlaceIcono("buscar", "Buscar en el banco", "#/buscar"), enlaceIcono("ajustes", "Ajustes", "#/ajustes")] }),
    h("div", { class: "rejilla" }, h("div", { class: "col" }, practicar, prueba), h("div", { class: "col" }, estrategia, materias)),
  );
}

const estados = { filtro: "todas" };

/** Lista de los supuestos de una materia. */
export function pantallaCasos(id) {
  const m = MATERIAS.find((x) => x.id === id);
  if (!m) {
    ir("/supuestos");
    return h("div");
  }
  const hoy = E.hoy();
  const todos = B.porMateria.c[id];
  const origen = `/casos/${id}`;
  const lista = h("div", { class: "lista lista-panel" });
  let visibles = 40;

  function pinta() {
    const cods = filtrar(todos, estados.filtro, { prog: E.d.c, hoy, marcas: E.d.marcas.c });
    vaciar(
      lista,
      cods.length
        ? cods.slice(0, visibles).map((cod) => {
            const c = item("c", cod);
            const reg = E.d.c[cod];
            return fila({
              titulo: c.texto.replace(/\s+/g, " ").slice(0, 96),
              sub: `${cod}. ${nombreSubtema(cod.slice(1, 4))}`,
              estado: reg ? pastilla(reg[4] ? (reg[0] >= CAJA_DOMINADA ? "Dominado" : "Acertado") : "Fallado", reg[4] ? (reg[0] >= CAJA_DOMINADA ? "positiva" : "") : "negativa") : null,
              onclick: () => iniciarEstudio({ tipo: "c", titulo: `Supuesto ${cod}`, cods: [cod], origen }),
            });
          })
        : vacio("Ningún supuesto con este filtro."),
      cods.length > visibles
        ? h(
            "button",
            {
              class: "btn btn-ancho",
              type: "button",
              onclick: () => {
                visibles += 40;
                pinta();
              },
            },
            `Ver más (quedan ${num(cods.length - visibles)})`,
          )
        : null,
    );
  }
  pinta();

  return h(
    "div",
    { class: "pagina" },
    cabecera(`Supuestos de ${m.nombre}`, { atras: () => ir("/supuestos"), sub: `${num(todos.length)} supuestos` }),
    todos.length
      ? [
          h(
            "div",
            { class: "dos-botones" },
            h(
              "button",
              { class: "btn btn-primario", type: "button", onclick: () => estudiarAhora({ tipo: "c", claves: [id], titulo: `Supuestos de ${m.nombre}`, origen }) },
              "Practicar",
            ),
            h("a", { class: "btn", href: `#/temario/${id}` }, "Ver la materia"),
          ),
          selector({
            etiqueta: "Filtro",
            valor: estados.filtro,
            opciones: [
              { valor: "todas", texto: "Todos" },
              { valor: "nuevas", texto: "Sin ver" },
              { valor: "falladas", texto: "Fallados" },
              { valor: "marcadas", texto: "Marcados" },
            ],
            alCambiar: (v) => {
              estados.filtro = v;
              visibles = 40;
              pinta();
            },
          }),
          lista,
        ]
      : vacio("Esta materia no tiene supuestos en el banco."),
  );
}
