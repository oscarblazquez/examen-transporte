// Inicio. Su pregunta: «¿qué me toca hoy y cómo voy para aprobar?».
import { h, num, pct, plural } from "../ui.js";
import { B } from "../datos.js";
import { E } from "../nucleo.js";
import { panel, fila, barraBanco, claveBanco, barraNota, enlaceIcono, pastilla } from "../componentes.js";
import { resumen, probabilidadMedia, notaTestEstimada, notaSupuestosEstimada, planDiario, racha } from "../seleccion.js";
import { diasHasta } from "../srs.js";
import { MATERIAS } from "../temario.js";
import { estudiarAhora, colaGuiada, tandaTarjetas } from "../acciones.js";
import { resumenEnCurso } from "./simulacro.js";
import { textoVeredicto, puntosDe } from "./resultado.js";
import { formatoPuntos, VARIANTES } from "../examen.js";
import { fechaCorta } from "../ui.js";

const PARTE_FIABLE = 0.1;

export function panelEstimacion() {
  const pP = probabilidadMedia(B.codsP, E.d.p, E.d.primeras.p, 40);
  const pC = probabilidadMedia(B.codsC, E.d.c, E.d.primeras.c, 8);
  if (pP === null && pC === null) {
    return panel(
      "Si el examen fuera hoy",
      h("p", { class: "texto-suave" }, "Contesta unas 40 preguntas y aquí verás tu nota estimada frente al mínimo para aprobar."),
    );
  }
  // Con menos de una décima parte del banco vista, la cuenta es una pista, no una nota: se dice y se pinta en gris.
  const vistasP = Object.keys(E.d.p).length;
  const vistasC = Object.keys(E.d.c).length;
  const provP = vistasP < B.codsP.length * PARTE_FIABLE;
  const provC = vistasC < B.codsC.length * PARTE_FIABLE;
  const base = (vistas, total, que) => `con ${num(vistas)} de ${num(total)} ${que}`;
  return panel(
    "Si el examen fuera hoy",
    pP !== null
      ? barraNota({
          etiqueta: "Test",
          puntos: notaTestEstimada(pP),
          max: 200,
          minimo: 100,
          estimada: true,
          provisional: provP,
          detalle: `${pct(pP)} de acierto ${base(vistasP, B.codsP.length, "vistas")}`,
        })
      : h("p", { class: "texto-suave" }, "Test: faltan respuestas para estimar."),
    pC !== null
      ? barraNota({
          etiqueta: "Supuestos",
          puntos: notaSupuestosEstimada(pC),
          max: 200,
          minimo: 100,
          estimada: true,
          provisional: provC,
          detalle: `${pct(pC)} de acierto ${base(vistasC, B.codsC.length, "vistos")}`,
        })
      : h("p", { class: "texto-suave" }, "Supuestos: practica unos 8 para estimar la segunda prueba."),
    (pP !== null && provP) || (pC !== null && provC)
      ? h(
          "p",
          { class: "banda" },
          `Provisional: has visto muy poco banco todavía. La cuenta empieza a ser fiable a partir de unas ${num(Math.ceil((B.codsP.length * PARTE_FIABLE) / 50) * 50)} preguntas vistas.`,
        )
      : null,
    h(
      "p",
      { class: "texto-suave" },
      "Estimación: lo que ya has visto cuenta según tu última respuesta y lo que no, según tu acierto a la primera. Para aprobar hacen falta 100 puntos en cada prueba y 240 entre las dos.",
    ),
  );
}

function orden(el, n) {
  if (el) el.style.order = String(n);
  return el;
}

export function pantalla({ sinConexionLista = false } = {}) {
  const hoy = E.hoy();
  const rP = resumen(B.codsP, E.d.p, hoy);
  const rC = resumen(B.codsC, E.d.c, hoy);
  const faltan = diasHasta(E.d.ajustes.fechaExamen, hoy);
  const hechasHoy = E.d.dias[hoy]?.[0] || 0;
  const nuevasHoy = E.d.dias[hoy]?.[2] || 0;
  const cola = colaGuiada("p");
  const repasosCola = cola.filter((c) => E.d.p[c]).length;
  const nuevasCola = cola.length - repasosCola;
  const plan = faltan !== null && faltan >= 0 ? planDiario(rP.nuevas, faltan) : null;
  const dias = racha(E.d.dias, hoy);
  const primeraVez = rP.vistas === 0 && rC.vistas === 0;
  const fechaLarga = new Date().toLocaleDateString("es-ES", { weekday: "long", day: "numeric", month: "long" });

  let subtitulo = fechaLarga.charAt(0).toUpperCase() + fechaLarga.slice(1) + ".";
  if (faltan !== null) {
    subtitulo +=
      faltan > 1 ? ` Faltan ${faltan} días para el examen.` : faltan === 1 ? " El examen es mañana." : faltan === 0 ? " El examen es hoy." : "";
  }

  const paraHoy = panel(
    "Para hoy",
    h(
      "div",
      { class: "cifras" },
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, num(rP.vencidas)), h("span", { class: "cifra-nombre" }, rP.vencidas === 1 ? "repaso pendiente" : "repasos pendientes")),
      h(
        "div",
        { class: "cifra" },
        h("span", { class: "cifra-valor num" }, plan !== null ? num(Math.max(0, plan - nuevasHoy)) : num(rP.nuevas)),
        h("span", { class: "cifra-nombre" }, plan !== null ? "nuevas para ir al día" : "sin ver todavía"),
      ),
      h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" + (hechasHoy ? "" : " cero") }, num(hechasHoy)), h("span", { class: "cifra-nombre" }, "contestadas hoy")),
    ),
    h(
      "button",
      { class: "btn btn-primario btn-ancho btn-grande", type: "button", onclick: () => estudiarAhora({ origen: "/" }) },
      "Estudiar ahora",
    ),
    h(
      "p",
      { class: "texto-suave centro" },
      cola.length
        ? `${plural(cola.length, "pregunta", "preguntas")}: ${plural(repasosCola, "repaso", "repasos")} y ${plural(nuevasCola, "nueva", "nuevas")}.`
        : "",
      dias > 1 ? ` Llevas ${dias} días seguidos.` : "",
    ),
    h(
      "div",
      { class: "dos-botones" },
      h("button", { class: "btn", type: "button", onclick: () => tandaTarjetas({ filtro: "guiada" }, { titulo: "Tarjetas de hoy", origen: "/" }) }, "Tarjetas"),
      h("button", { class: "btn", type: "button", onclick: () => estudiarAhora({ tipo: "c", origen: "/" }) }, "Supuestos"),
    ),
  );

  const enCurso = E.d.enCurso
    ? h(
        "a",
        { class: "banda banda-accion", href: "#/simulacro" },
        h("span", null, h("strong", null, "Simulacro a medias. "), resumenEnCurso(E.d.enCurso)),
        h("span", { class: "banda-ir" }, "Continuar"),
      )
    : null;

  const banco = panel(
    "Banco oficial por materias",
    h(
      "p",
      { class: "texto-suave" },
      `Cada tramo es una materia y mide lo que pesa en el banco. Llevas acertadas ${num(rP.acertadas)} de ${num(rP.total)} preguntas (${pct(rP.total ? rP.acertadas / rP.total : 0)}).`,
    ),
    barraBanco("p"),
    claveBanco("p"),
    h(
      "div",
      { class: "lista" },
      MATERIAS.map((m) => {
        const r = resumen(B.porMateria.p[m.id], E.d.p, hoy);
        return fila({
          letra: m.id,
          titulo: m.nombre,
          sub: `${num(r.total)} preguntas, ${plural(r.vistas, "vista", "vistas")}`,
          valor: pct(r.total ? r.acertadas / r.total : 0),
          href: `#/temario/${m.id}`,
        });
      }),
    ),
  );

  const ultimo = E.d.historial[0];
  const ultimoSimulacro = ultimo
    ? panel(
        "Último simulacro",
        h(
          "div",
          { class: "lista" },
          fila({
            titulo: `${VARIANTES[ultimo.variante].nombre}: ${formatoPuntos(puntosDe(ultimo).puntos)} de ${num(puntosDe(ultimo).max)}`,
            sub: fechaCorta(ultimo.fecha),
            estado: pastilla(textoVeredicto(ultimo), ultimo.aprobado ? "positiva" : "negativa"),
            href: `#/resultado/${ultimo.id}`,
          }),
        ),
      )
    : null;

  const examen = panel(
    "Cómo es el examen",
    h(
      "dl",
      { class: "datos" },
      h("dt", null, "Primera prueba"),
      h("dd", null, "200 preguntas de cuatro respuestas, 2 horas. Acierto 1 punto, fallo resta un tercio."),
      h("dt", null, "Segunda prueba"),
      h("dd", null, "4 supuestos de ocho respuestas, 2 horas. Acierto 50 puntos, fallo resta 16,67."),
      h("dt", null, "Para aprobar"),
      h("dd", null, "La mitad de los puntos en cada prueba y el 60\u00a0% entre las dos: 240 de 400."),
    ),
    h(
      "p",
      { class: "texto-suave" },
      `Las preguntas del examen salen al azar de este mismo banco: ${num(B.codsP.length)} preguntas y ${num(B.codsC.length)} supuestos publicados por el Ministerio de Transportes.`,
    ),
    h("div", { class: "lista" }, fila({ titulo: "Reglas y estrategia", sub: "Cuándo conviene dejar en blanco", href: "#/reglas" })),
  );

  const avisos = h(
    "div",
    { class: "lista lista-suelta" },
    !E.d.ajustes.fechaExamen ? fila({ titulo: "Pon la fecha de tu examen", sub: "Para repartir el banco en los días que quedan", href: "#/ajustes" }) : null,
    !window.matchMedia("(display-mode: standalone)").matches && !navigator.standalone
      ? fila({ titulo: "Instálala en el móvil", sub: "Se abre como una app y funciona sin cobertura", href: "#/ajustes" })
      : null,
  );

  return h(
    "div",
    { class: "pagina pagina-inicio" },
    h(
      "header",
      { class: "cab cab-inicio" },
      h(
        "div",
        { class: "cab-titulo" },
        h("p", { class: "marca" }, "Transportista", h("span", null, "Examen de mercancías")),
        h("h1", { tabindex: "-1" }, "Hoy"),
        h("p", { class: "cab-sub" }, subtitulo),
      ),
      h("div", { class: "cab-acciones" }, enlaceIcono("buscar", "Buscar en el banco", "#/buscar"), enlaceIcono("ajustes", "Ajustes", "#/ajustes")),
    ),
    enCurso,
    // En el móvil todo va en una columna y manda este orden: qué toca hoy, cómo vas, el banco y, al final, las reglas.
    h(
      "div",
      { class: "rejilla pareja reordena" },
      h("div", { class: "col" }, orden(paraHoy, 1), primeraVez ? orden(examen, 6) : orden(panelEstimacion(), 2), orden(ultimoSimulacro, 5)),
      h("div", { class: "col" }, orden(banco, 3), avisos.childElementCount ? orden(avisos, 4) : null, primeraVez ? null : orden(examen, 6)),
    ),
    h(
      "p",
      { class: "pie-estado" },
      E.persistente ? null : "Este navegador no deja guardar el progreso (¿navegación privada?). ",
      sinConexionLista ? "Lista para usar sin conexión." : navigator.onLine ? "" : "Sin conexión.",
      ` Banco del Ministerio actualizado a ${B.fecha.split("-").reverse().join("/")}.`,
    ),
  );
}
