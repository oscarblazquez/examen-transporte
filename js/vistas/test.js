// Pestaña Test: simulacros, test a medida por materias y acceso al temario.
import { h, vaciar, num, pct, selector, confirmar } from "../ui.js";
import { B } from "../datos.js";
import { E } from "../nucleo.js";
import { cabecera, panel, fila, enlaceIcono } from "../componentes.js";
import { resumen } from "../seleccion.js";
import { MATERIAS } from "../temario.js";
import { codsLibres, sesionLibre } from "../acciones.js";
import { crearSimulacro, descripcionVariante, resumenEnCurso } from "./simulacro.js";
import { VARIANTES } from "../examen.js";

// Lo último que se eligió en «Test a medida» se recuerda mientras la app está abierta.
const medida = { claves: [], filtro: "todas", n: 20 };

const FILTROS = [
  { valor: "todas", texto: "Todas" },
  { valor: "nuevas", texto: "Sin ver" },
  { valor: "falladas", texto: "Falladas" },
  { valor: "marcadas", texto: "Marcadas" },
  { valor: "cifras", texto: "Cifras y plazos" },
];

async function lanzar(variante) {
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
  crearSimulacro(variante);
}

export function pantalla() {
  const hoy = E.hoy();
  const rP = resumen(B.codsP, E.d.p, hoy);
  const marcadas = Object.keys(E.d.marcas.p).length;

  const enCurso = E.d.enCurso
    ? h(
        "a",
        { class: "banda banda-accion", href: "#/simulacro" },
        h("span", null, h("strong", null, "Simulacro a medias. "), resumenEnCurso(E.d.enCurso)),
        h("span", { class: "banda-ir" }, "Continuar"),
      )
    : null;

  const simulacros = panel(
    "Simulacro de examen",
    h("p", { class: "texto-suave" }, "Preguntas al azar de todo el banco, reloj y puntuación oficial. Sin corrección hasta entregar."),
    h(
      "div",
      { class: "lista" },
      ["completo", "test200", "test100", "test50", "test20"].map((v) =>
        fila({ titulo: VARIANTES[v].nombre, sub: descripcionVariante(v), onclick: () => lanzar(v) }),
      ),
    ),
  );

  // Test a medida
  const cuenta = h("p", { class: "texto-suave", "aria-live": "polite" });
  const empezar = h(
    "button",
    {
      class: "btn btn-primario btn-ancho",
      type: "button",
      onclick: () =>
        sesionLibre(
          { ...medida, claves: medida.claves.slice() },
          { titulo: medida.claves.length ? `Test de ${medida.claves.join(", ")}` : "Test de todo el banco", origen: "/test" },
        ),
    },
    "Empezar",
  );
  const actualiza = () => {
    const hay = codsLibres({ ...medida, n: 0, orden: "banco" }).length;
    cuenta.textContent = hay
      ? `${num(hay)} preguntas con este filtro. Corrección al momento, con la norma de cada una.`
      : "No hay preguntas con este filtro.";
    empezar.disabled = !hay;
    empezar.textContent = hay ? `Empezar ${num(Math.min(medida.n, hay))} preguntas` : "Empezar";
  };
  const aMedida = panel(
    "Test a medida",
    h("p", { class: "etiqueta" }, "Materias (ninguna marcada: todas)"),
    selector({
      etiqueta: "Materias",
      multiple: true,
      valor: medida.claves,
      opciones: MATERIAS.map((m) => ({ valor: m.id, texto: `${m.id} ${m.corto}` })),
      alCambiar: (v) => {
        medida.claves = v.sort();
        actualiza();
      },
    }),
    h("p", { class: "etiqueta" }, "Qué preguntas"),
    selector({
      etiqueta: "Qué preguntas",
      valor: medida.filtro,
      opciones: FILTROS,
      alCambiar: (v) => {
        medida.filtro = v;
        actualiza();
      },
    }),
    h("p", { class: "etiqueta" }, "Cuántas"),
    selector({
      etiqueta: "Cuántas",
      valor: medida.n,
      opciones: [10, 20, 50, 100].map((n) => ({ valor: n, texto: String(n) })),
      alCambiar: (v) => {
        medida.n = v;
        actualiza();
      },
    }),
    cuenta,
    empezar,
  );
  actualiza();

  const repasos = panel(
    "Repaso",
    h(
      "div",
      { class: "lista" },
      fila({
        titulo: "Repasos de hoy",
        sub: "Lo que toca volver a ver para no olvidarlo",
        valor: num(rP.vencidas),
        onclick: () => sesionLibre({ filtro: "vencidas", n: E.d.ajustes.porSesion }, { titulo: "Repasos de hoy", origen: "/test" }),
      }),
      fila({
        titulo: "Repasar fallos",
        sub: "Lo último que contestaste mal",
        valor: num(rP.falladas),
        onclick: () => sesionLibre({ filtro: "falladas", n: E.d.ajustes.porSesion }, { titulo: "Repaso de fallos", origen: "/test" }),
      }),
      fila({
        titulo: "Marcadas",
        sub: "Las que guardaste para volver a ver",
        valor: num(marcadas),
        onclick: () => sesionLibre({ filtro: "marcadas", n: E.d.ajustes.porSesion }, { titulo: "Marcadas", origen: "/test" }),
      }),
    ),
  );

  const temario = panel(
    "Temario",
    h("p", { class: "texto-suave" }, "Entra en una materia para leerla por subtemas o hacer test solo de una parte."),
    h(
      "div",
      { class: "lista" },
      MATERIAS.map((m) => {
        const r = resumen(B.porMateria.p[m.id], E.d.p, hoy);
        return fila({
          letra: m.id,
          titulo: m.nombre,
          sub: `${num(r.total)} preguntas en ${m.subtemas.length} subtemas`,
          valor: pct(r.total ? r.acertadas / r.total : 0),
          href: `#/temario/${m.id}`,
        });
      }),
    ),
  );

  return h(
    "div",
    { class: "pagina" },
    cabecera("Test", { acciones: [enlaceIcono("buscar", "Buscar en el banco", "#/buscar"), enlaceIcono("ajustes", "Ajustes", "#/ajustes")] }),
    enCurso,
    h("div", { class: "rejilla pareja" }, h("div", { class: "col" }, simulacros, repasos), h("div", { class: "col" }, aMedida, temario)),
  );
}
