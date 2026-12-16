// Corrección de un simulacro: nota de cada prueba con su mínimo, veredicto, desglose por materias y repaso.
import { h, vaciar, fechaHora, duracion, selector, num } from "../ui.js";
import { item } from "../datos.js";
import { E, ir } from "../nucleo.js";
import { cabecera, panel, barraNota, pastilla, vistaPregunta, vistaCaso, pieSolucion, vacio } from "../componentes.js";
import { VARIANTES, puntuarTest, puntuarSupuestos, veredicto, formatoPuntos } from "../examen.js";
import { MATERIAS } from "../temario.js";
import { crearSimulacro } from "./simulacro.js";

export function textoVeredicto(res) {
  const completo = res.test && res.casos;
  if (completo) return res.aprobado ? "Aprobado" : "Suspenso";
  return res.aprobado ? "Prueba superada" : "Prueba no superada";
}

export function puntosDe(res) {
  const p = (res.test?.puntos || 0) + (res.casos?.puntos || 0);
  const m = (res.test?.max || 0) + (res.casos?.max || 0);
  return { puntos: p, max: m };
}

export function pantalla(id) {
  const res = E.d.historial.find((r) => String(r.id) === id);
  if (!res) {
    ir("/progreso");
    return h("div");
  }
  const nt = res.test ? puntuarTest(res.test.aciertos, res.test.fallos, res.test.n) : null;
  const nc = res.casos ? puntuarSupuestos(res.casos.aciertos, res.casos.fallos, res.casos.n) : null;
  const v = nt && nc ? veredicto(nt, nc) : null;
  const detalleCuenta = (r) => `${r.aciertos} bien, ${r.fallos} mal, ${r.blancos} en blanco`;

  const resumen = panel(
    null,
    h(
      "div",
      { class: "veredicto-examen" },
      pastilla(textoVeredicto(res), res.aprobado ? "positiva" : "negativa"),
      h("p", { class: "texto-suave" }, `${VARIANTES[res.variante].nombre}, ${fechaHora(res.fecha)}. Tiempo usado: ${duracion(Math.max(1, Math.round(res.durMs / 60000)))}.`),
    ),
    nt ? barraNota({ grande: true, etiqueta: "Test", puntos: nt.puntos, max: nt.max, minimo: nt.minimo, detalle: detalleCuenta(res.test) }) : null,
    nc ? barraNota({ grande: true, etiqueta: "Supuestos", puntos: nc.puntos, max: nc.max, minimo: nc.minimo, detalle: detalleCuenta(res.casos) }) : null,
    v ? barraNota({ grande: true, etiqueta: "Total", puntos: v.puntos, max: v.max, minimo: v.minimo, detalle: "Hace falta el 60\u00a0% entre las dos" }) : null,
    v && v.motivos.length ? h("ul", { class: "motivos" }, v.motivos.map((m) => h("li", null, m))) : null,
    !v && nt && res.test.n < 200
      ? h("p", { class: "texto-suave" }, `Con este ritmo, en un test de 200 preguntas sacarías unos ${formatoPuntos(Math.round((nt.puntos / nt.max) * 200))} puntos.`)
      : null,
  );

  const porMateria = res.test
    ? panel(
        "Test por materias",
        h(
          "table",
          { class: "tabla" },
          h("thead", null, h("tr", null, h("th", null, "Materia"), h("th", { class: "num" }, "Bien"), h("th", { class: "num" }, "Mal"), h("th", { class: "num" }, "Blanco"), h("th", { class: "num" }, "Puntos"))),
          h(
            "tbody",
            null,
            MATERIAS.filter((m) => res.test.porMateria?.[m.id]).map((m) => {
              const [ok, ko, bl] = res.test.porMateria[m.id];
              return h(
                "tr",
                null,
                h("td", null, h("span", { class: "cod" }, m.id), " ", m.nombre),
                h("td", { class: "num" }, ok),
                h("td", { class: "num" + (ko ? " negativo" : "") }, ko),
                h("td", { class: "num" }, bl),
                h("td", { class: "num" }, formatoPuntos(ok - ko / 3)),
              );
            }),
          ),
        ),
      )
    : null;

  // Repaso pregunta a pregunta
  const filas = [];
  for (const [tipo, clave] of [["p", "test"], ["c", "casos"]]) {
    const d = res.detalle?.[clave];
    if (!d) continue;
    d.cods.forEach((cod, i) => {
      const it = item(tipo, cod);
      if (!it) return; // el banco puede haber cambiado desde que se hizo el simulacro
      const r = d.resp[i];
      filas.push({ tipo, it, n: i + 1, r, estado: r === null ? "blanco" : r === it.sol ? "bien" : "mal" });
    });
  }
  let filtro = filas.some((f) => f.estado === "mal") ? "mal" : "todas";
  let visibles = 10;
  const lista = h("div", { class: "repaso" });
  const cuenta = (e) => filas.filter((f) => f.estado === e).length;
  function pintaLista() {
    const sel = filas.filter((f) => filtro === "todas" || f.estado === filtro);
    vaciar(
      lista,
      sel.length
        ? sel.slice(0, visibles).map((f) =>
            h(
              "div",
              { class: "repaso-item" },
              h("p", { class: "repaso-n" }, `${f.tipo === "p" ? "Pregunta" : "Supuesto"} ${f.n}`, " ", pastilla(f.estado === "bien" ? "Bien" : f.estado === "mal" ? "Mal" : "En blanco", f.estado === "bien" ? "positiva" : f.estado === "mal" ? "negativa" : "")),
              f.tipo === "p" ? vistaPregunta(f.it, { elegida: f.r, revelada: true }) : vistaCaso(f.it, { elegida: f.r, revelada: true }),
              pieSolucion(f.tipo, f.it),
            ),
          )
        : vacio(filtro === "mal" ? "Ningún fallo en este simulacro." : "Nada que enseñar con este filtro."),
      sel.length > visibles
        ? h(
            "button",
            {
              class: "btn btn-ancho",
              type: "button",
              onclick: () => {
                visibles += 10;
                pintaLista();
              },
            },
            `Ver más (quedan ${num(sel.length - visibles)})`,
          )
        : null,
    );
  }
  pintaLista();

  const repaso = filas.length
    ? panel(
        "Repaso",
        selector({
          etiqueta: "Qué enseñar",
          valor: filtro,
          opciones: [
            { valor: "mal", texto: "Fallos", extra: cuenta("mal") },
            { valor: "blanco", texto: "En blanco", extra: cuenta("blanco") },
            { valor: "todas", texto: "Todas", extra: filas.length },
          ],
          alCambiar: (valor) => {
            filtro = valor;
            visibles = 10;
            pintaLista();
          },
        }),
        lista,
      )
    : panel("Repaso", h("p", { class: "texto-suave" }, "De los simulacros antiguos solo se guarda la nota."));

  return h(
    "div",
    { class: "pagina" },
    cabecera("Resultado", { atras: () => ir("/progreso") }),
    resumen,
    porMateria,
    repaso,
    h(
      "div",
      { class: "acciones-fin" },
      h("button", { class: "btn btn-primario btn-ancho", type: "button", onclick: () => crearSimulacro(res.variante) }, "Repetir con otras preguntas"),
      h("a", { class: "btn btn-ancho", href: "#/test" }, "Volver a Test"),
    ),
  );
}
