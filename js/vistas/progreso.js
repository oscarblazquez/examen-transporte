// Pestaña Progreso: nota estimada, dominio por materias, actividad de las dos últimas semanas e historial de simulacros.
import { h, num, pct, plural, fechaCorta } from "../ui.js";
import { B } from "../datos.js";
import { E } from "../nucleo.js";
import { cabecera, panel, fila, enlaceIcono, pastilla, barraBanco, claveBanco } from "../componentes.js";
import { resumen, racha } from "../seleccion.js";
import { MATERIAS } from "../temario.js";
import { VARIANTES, formatoPuntos } from "../examen.js";
import { panelEstimacion } from "./inicio.js";
import { textoVeredicto, puntosDe } from "./resultado.js";

const RECIENTES = 5;

function actividad(hoy) {
  const dias = [];
  for (let d = hoy - 13; d <= hoy; d++) dias.push({ d, n: E.d.dias[d]?.[0] || 0, ok: E.d.dias[d]?.[1] || 0 });
  const max = Math.max(1, ...dias.map((x) => x.n));
  const total = dias.reduce((s, x) => s + x.n, 0);
  const nombre = (d) => new Date(d * 86400000).toLocaleDateString("es-ES", { weekday: "narrow", timeZone: "UTC" });
  if (!total) return panel("Actividad de 14 días", h("p", { class: "texto-suave" }, "Todavía no hay respuestas. Cada día que estudies aparecerá aquí como una barra."));
  return panel(
    "Actividad de 14 días",
    h(
      "div",
      { class: "barras", role: "img", "aria-label": `Preguntas contestadas en los últimos 14 días: ${num(total)}` },
      dias.map((x) =>
        h(
          "div",
          { class: "barra-dia" + (x.d === hoy ? " hoy" : ""), title: `${num(x.n)} contestadas` },
          h("span", { class: "barra-valor num" }, x.n ? num(x.n) : ""),
          h("div", { class: "barra-via" }, h("div", { class: "barra-cuerpo", style: `height:${x.n ? Math.max(4, (x.n / max) * 100) : 0}%` })),
          h("span", { class: "barra-pie" }, nombre(x.d).toUpperCase()),
        ),
      ),
    ),
    h("p", { class: "texto-suave" }, `${plural(total, "respuesta", "respuestas")} en 14 días. Hoy, en azul.`),
  );
}

export function pantalla() {
  const hoy = E.hoy();
  const rP = resumen(B.codsP, E.d.p, hoy);
  const rC = resumen(B.codsC, E.d.c, hoy);
  let respondidas = 0;
  let aciertos = 0;
  for (const k in E.d.dias) {
    respondidas += E.d.dias[k][0];
    aciertos += E.d.dias[k][1];
  }
  const dias = racha(E.d.dias, hoy);

  const cifras = panel(
    "En total",
    h(
      "div",
      { class: "cifras cifras-4" },
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(respondidas)), h("span", { class: "cifra-nombre" }, respondidas === 1 ? "respuesta" : "respuestas")),
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, respondidas ? pct(aciertos / respondidas) : "0\u00a0%"), h("span", { class: "cifra-nombre" }, "de acierto")),
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(dias)), h("span", { class: "cifra-nombre" }, dias === 1 ? "día seguido" : "días seguidos")),
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(E.d.historial.length)), h("span", { class: "cifra-nombre" }, E.d.historial.length === 1 ? "simulacro" : "simulacros")),
    ),
  );

  // Una fila por materia: en un móvil no caben cinco columnas de números sin partir los nombres.
  const porMaterias = (tipo, titulo, r) => {
    const o = tipo === "c" ? "o" : "a";
    return panel(
      titulo,
      h(
        "p",
        { class: "texto-suave" },
        r.vistas
          ? `${plural(r.vistas, `vist${o}`, `vist${o}s`)} de ${num(r.total)}: ${plural(r.acertadas, `acertad${o}`, `acertad${o}s`)}, ${plural(r.dominadas, `dominad${o}`, `dominad${o}s`)} y ${plural(r.falladas, `fallad${o}`, `fallad${o}s`)}.`
          : `${num(r.total)} sin ver todavía.`,
      ),
      barraBanco(tipo),
      claveBanco(tipo),
      h(
        "div",
        { class: "lista" },
        MATERIAS.map((m) => {
          const rm = resumen(B.porMateria[tipo][m.id], E.d[tipo], hoy);
          return fila({
            letra: m.id,
            titulo: m.nombre,
            sub: rm.vistas
              ? `${num(rm.vistas)} de ${num(rm.total)} vist${o}s. ${plural(rm.falladas, `fallad${o}`, `fallad${o}s`)}, ${plural(rm.dominadas, `dominad${o}`, `dominad${o}s`)}`
              : `${num(rm.total)} sin ver`,
            valor: pct(rm.total ? rm.acertadas / rm.total : 0),
            href: tipo === "p" ? `#/temario/${m.id}` : `#/casos/${m.id}`,
          });
        }),
      ),
    );
  };

  // Los cinco últimos a la vista; el resto se despliega, para que la lista no empuje todo lo demás.
  const filaSimulacro = (res) => {
    const { puntos, max } = puntosDe(res);
    return fila({
      titulo: `${VARIANTES[res.variante].nombre}: ${formatoPuntos(puntos)} de ${num(max)}`,
      sub: fechaCorta(res.fecha),
      estado: pastilla(textoVeredicto(res), res.aprobado ? "positiva" : "negativa"),
      href: `#/resultado/${res.id}`,
    });
  };
  const anteriores = E.d.historial.slice(RECIENTES);
  const listaSimulacros = h("div", { class: "lista" }, E.d.historial.slice(0, RECIENTES).map(filaSimulacro));
  if (anteriores.length) {
    const mas = fila({
      titulo: anteriores.length === 1 ? "Ver el anterior" : `Ver los ${num(anteriores.length)} anteriores`,
      onclick: () => mas.replaceWith(...anteriores.map(filaSimulacro)),
    });
    listaSimulacros.append(mas);
  }
  const historial = panel(
    "Simulacros",
    E.d.historial.length
      ? listaSimulacros
      : h("p", { class: "texto-suave" }, "Aún no has hecho ningún simulacro. Cuando lleves medio banco visto, haz uno completo para medir el tiempo."),
    h("div", { class: "lista" }, fila({ titulo: "Hacer un simulacro", href: "#/test" })),
  );

  return h(
    "div",
    { class: "pagina" },
    cabecera("Progreso", { acciones: [enlaceIcono("buscar", "Buscar en el banco", "#/buscar"), enlaceIcono("ajustes", "Ajustes", "#/ajustes")] }),
    h(
      "div",
      { class: "rejilla" },
      h("div", { class: "col" }, panelEstimacion(), cifras, porMaterias("p", "Preguntas de test", rP)),
      h("div", { class: "col" }, actividad(hoy), historial, porMaterias("c", "Supuestos", rC)),
    ),
  );
}
