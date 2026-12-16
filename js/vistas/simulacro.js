// Simulacro de examen con las reglas oficiales: sin corrección hasta entregar, con reloj, y primero el test
// y después los supuestos. Se guarda a cada respuesta: si se cierra la app, se retoma donde estaba.
import { h, vaciar, icono, reloj, hoja, confirmar, duracion, plural, esAtajo } from "../ui.js";
import { B, item } from "../datos.js";
import { E, ir, salirA } from "../nucleo.js";
import { vistaPregunta, vistaCaso, botonIcono, avance } from "../componentes.js";
import { VARIANTES, elegirAlAzar, corregir, puntuarTest, puntuarSupuestos, veredicto } from "../examen.js";

function nuevaFase(cods, minutos) {
  return {
    cods,
    resp: cods.map(() => null),
    dudas: cods.map(() => 0),
    i: 0,
    totalMs: minutos * 60000,
    restanteMs: minutos * 60000,
    finMs: null, // con el reloj en marcha: instante en que se acaba el tiempo
  };
}

/** Crea un simulacro nuevo eligiendo al azar del banco, como hace la aplicación del examen. */
export function crearSimulacro(variante) {
  const v = VARIANTES[variante];
  const sim = {
    id: Date.now(),
    variante,
    inicio: Date.now(),
    fase: v.test ? "test" : "casos",
    test: v.test ? nuevaFase(elegirAlAzar(B.codsP, v.test), v.minTest) : null,
    casos: v.casos ? nuevaFase(elegirAlAzar(B.codsC, v.casos), v.minCasos) : null,
  };
  E.guardarSimulacro(sim);
  ir("/simulacro");
}

export function descripcionVariante(variante) {
  const v = VARIANTES[variante];
  const partes = [];
  if (v.test) partes.push(`${v.test} preguntas en ${duracion(v.minTest)}`);
  if (v.casos) partes.push(`${v.casos} supuestos en ${duracion(v.minCasos)}`);
  return partes.join(" y ");
}

/** Texto de un simulacro a medias, para ofrecer continuarlo. */
export function resumenEnCurso(sim) {
  if (!sim) return null;
  const nombre = VARIANTES[sim.variante].nombre;
  if (sim.fase === "descanso") return `${nombre}: test entregado, faltan los supuestos`;
  const f = sim[sim.fase];
  const hechas = f.resp.filter((r) => r !== null).length;
  const queda = f.finMs ? Math.max(0, f.finMs - Date.now()) : f.restanteMs;
  const que = sim.fase === "test" ? "preguntas" : "supuestos";
  return `${nombre}: ${hechas} de ${f.cods.length} ${que} contestadas, quedan ${reloj(queda / 1000)}`;
}

function calificar(sim) {
  const res = { id: sim.id, fecha: Date.now(), variante: sim.variante, durMs: 0, test: null, casos: null, detalle: {} };
  if (sim.test) {
    const c = corregir(sim.test.cods, sim.test.resp, (cod) => B.P.get(cod).sol);
    const n = puntuarTest(c.aciertos, c.fallos, sim.test.cods.length);
    res.test = { n: sim.test.cods.length, ...c, puntos: n.puntos, max: n.max };
    res.detalle.test = { cods: sim.test.cods, resp: sim.test.resp };
    res.durMs += sim.test.totalMs - sim.test.restanteMs;
    sim.test.cods.forEach((cod, i) => {
      if (sim.test.resp[i] !== null) E.anotar("p", cod, sim.test.resp[i] === B.P.get(cod).sol ? "bien" : "mal");
    });
  }
  if (sim.casos) {
    const c = corregir(sim.casos.cods, sim.casos.resp, (cod) => B.C.get(cod).sol);
    const n = puntuarSupuestos(c.aciertos, c.fallos, sim.casos.cods.length);
    res.casos = { n: sim.casos.cods.length, ...c, puntos: n.puntos, max: n.max };
    res.detalle.casos = { cods: sim.casos.cods, resp: sim.casos.resp };
    res.durMs += sim.casos.totalMs - sim.casos.restanteMs;
    sim.casos.cods.forEach((cod, i) => {
      if (sim.casos.resp[i] !== null) E.anotar("c", cod, sim.casos.resp[i] === B.C.get(cod).sol ? "bien" : "mal");
    });
  }
  // Aprobado: en el examen completo, la regla oficial entera; en una prueba suelta, el 50 % de esa prueba.
  if (res.test && res.casos) {
    res.aprobado = veredicto(puntuarTest(res.test.aciertos, res.test.fallos, res.test.n), puntuarSupuestos(res.casos.aciertos, res.casos.fallos, res.casos.n)).aprobado;
  } else if (res.test) res.aprobado = puntuarTest(res.test.aciertos, res.test.fallos, res.test.n).supera;
  else res.aprobado = puntuarSupuestos(res.casos.aciertos, res.casos.fallos, res.casos.n).supera;
  return res;
}

export function pantalla() {
  const sim = E.d.enCurso;
  if (!sim) {
    ir("/test");
    return h("div");
  }
  const raiz = h("div", { class: "sesion examen" });
  let tic = 0;
  let relojEl = null;
  let hojaIndice = null;

  const fase = () => (sim.fase === "descanso" ? null : sim[sim.fase]);
  const restante = (f) => (f.finMs ? Math.max(0, f.finMs - Date.now()) : f.restanteMs);

  function arrancarReloj() {
    const f = fase();
    if (!f || f.finMs) return;
    f.finMs = Date.now() + f.restanteMs;
    E.guardarSimulacro(sim);
  }
  function pararReloj() {
    const f = fase();
    if (!f || !f.finMs) return;
    f.restanteMs = restante(f);
    f.finMs = null;
    E.guardarSimulacro(sim);
  }
  let latidos = 0;
  function cadaSegundo() {
    const f = fase();
    if (!f) return;
    const ms = restante(f);
    // Cada 20 segundos se apunta el tiempo que queda, por si el móvil cierra la app sin avisar.
    if (f.finMs && ++latidos % 20 === 0) {
      f.restanteMs = ms;
      E.guardar();
    }
    if (relojEl) {
      relojEl.textContent = reloj(ms / 1000);
      relojEl.classList.toggle("apurado", ms < 5 * 60000);
    }
    if (ms <= 0) entregar(true);
  }
  // Si se cambia de app o se apaga la pantalla, el reloj se para: en el móvil una llamada no debe gastar el examen.
  function alCambiarVisibilidad() {
    if (document.hidden) pararReloj();
    else if (E.d.enCurso === sim) {
      arrancarReloj();
      cadaSegundo();
    }
  }

  function entregar(porTiempo = false) {
    const f = fase();
    if (!f) return;
    hojaIndice?.cerrar();
    // Si el tiempo se acaba con un diálogo abierto, se cierra: el examen ya está entregado.
    document.querySelectorAll("dialog[open]").forEach((d) => {
      d.close();
      d.remove();
    });
    f.restanteMs = restante(f);
    f.finMs = null;
    if (sim.fase === "test" && sim.casos) {
      sim.fase = "descanso";
      E.guardarSimulacro(sim);
      pinta(porTiempo);
      window.scrollTo(0, 0);
      return;
    }
    const res = calificar(sim);
    E.archivar(res);
    clearInterval(tic);
    location.replace("#/resultado/" + res.id);
  }

  async function pedirEntrega() {
    const f = fase();
    const blancos = f.resp.filter((r) => r === null).length;
    const que = sim.fase === "test" ? ["pregunta", "preguntas"] : ["supuesto", "supuestos"];
    const ok = await confirmar({
      titulo: sim.fase === "test" ? "¿Entregar el test?" : "¿Entregar los supuestos?",
      texto:
        (blancos ? `Dejas ${plural(blancos, que[0], que[1])} en blanco. Lo que queda en blanco ni suma ni resta. ` : "Has contestado todo. ") +
        (sim.fase === "test" && sim.casos ? "Después empieza la prueba de supuestos y ya no podrás volver al test." : "Después verás la corrección."),
      aceptar: "Entregar",
      cancelar: "Seguir",
    });
    if (ok) entregar();
  }

  async function salir() {
    const ok = await confirmar({
      titulo: "¿Salir del simulacro?",
      texto: "Se guarda como está y el reloj se para. Puedes continuarlo desde la pestaña Test.",
      aceptar: "Salir",
      cancelar: "Seguir aquí",
    });
    if (ok) salirA("/test");
  }

  function irA(i) {
    const f = fase();
    f.i = Math.max(0, Math.min(f.cods.length - 1, i));
    E.guardar();
    pinta();
    window.scrollTo(0, 0);
  }

  function abrirIndice() {
    const f = fase();
    const hechas = f.resp.filter((r) => r !== null).length;
    hojaIndice = hoja(
      sim.fase === "test" ? "Preguntas" : "Supuestos",
      [
        h(
          "p",
          { class: "texto-suave" },
          `${hechas} contestadas, ${f.cods.length - hechas} en blanco, ${f.dudas.filter(Boolean).length} dudosas.`,
        ),
        h(
          "div",
          { class: "indice" },
          f.cods.map((_, i) =>
            h(
              "button",
              {
                type: "button",
                class:
                  "indice-n num" +
                  (f.resp[i] !== null ? " hecha" : "") +
                  (f.dudas[i] ? " dudosa" : "") +
                  (i === f.i ? " actual" : ""),
                "aria-label": `${i + 1}${f.resp[i] !== null ? ", contestada" : ", en blanco"}${f.dudas[i] ? ", dudosa" : ""}`,
                onclick: () => {
                  hojaIndice.cerrar();
                  irA(i);
                },
              },
              i + 1,
            ),
          ),
        ),
        h(
          "p",
          { class: "leyenda" },
          h("span", { class: "indice-n hecha muestra" }, "1"),
          " contestada ",
          h("span", { class: "indice-n muestra" }, "2"),
          " en blanco ",
          h("span", { class: "indice-n dudosa muestra" }, "3"),
          " dudosa",
        ),
        h(
          "button",
          {
            class: "btn btn-primario btn-ancho",
            type: "button",
            onclick: () => {
              hojaIndice.cerrar();
              pedirEntrega();
            },
          },
          sim.fase === "test" ? "Entregar el test" : "Entregar los supuestos",
        ),
      ],
      { alCerrar: () => (hojaIndice = null) },
    );
  }

  function pintaDescanso(porTiempo) {
    relojEl = null;
    vaciar(
      raiz,
      h("header", { class: "cab" }, h("div", { class: "cab-titulo" }, h("h1", { tabindex: "-1" }, "Test entregado"))),
      h(
        "section",
        { class: "panel" },
        porTiempo ? h("p", { class: "banda" }, "Se acabó el tiempo del test y se ha entregado solo, como en el examen.") : null,
        h("h2", { class: "panel-titulo" }, "Segunda prueba: supuestos prácticos"),
        h(
          "p",
          null,
          `${sim.casos.cods.length} supuestos con ocho respuestas cada uno. Tienes ${duracion(sim.casos.totalMs / 60000)}. Cada acierto vale 50 puntos y cada fallo resta 16,67. La nota del test la verás al final, con la corrección completa.`,
        ),
        h("p", { class: "texto-suave" }, "En el examen real esta prueba empieza nada más entregar el test."),
        h(
          "button",
          {
            class: "btn btn-primario btn-ancho",
            type: "button",
            onclick: () => {
              sim.fase = "casos";
              arrancarReloj();
              pinta();
              window.scrollTo(0, 0);
            },
          },
          "Empezar los supuestos",
        ),
      ),
      h("button", { class: "btn btn-ancho", type: "button", onclick: () => salirA("/test") }, "Seguir más tarde"),
    );
  }

  function pinta(porTiempo = false) {
    if (sim.fase === "descanso") return pintaDescanso(porTiempo);
    const f = fase();
    const cod = f.cods[f.i];
    const esTest = sim.fase === "test";
    const elegir = (idx) => {
      f.resp[f.i] = f.resp[f.i] === idx ? null : idx; // tocar otra vez la deja en blanco
      E.guardar();
      pinta();
    };
    relojEl = h("span", { class: "crono num", role: "timer", "aria-label": "Tiempo restante" }, reloj(restante(f) / 1000));
    const ultima = f.i === f.cods.length - 1;

    vaciar(
      raiz,
      h(
        "header",
        { class: "cab cab-sesion" },
        botonIcono("cerrar", "Salir del simulacro", salir),
        h(
          "div",
          { class: "cab-titulo" },
          h("p", { class: "cab-contador num" }, `${esTest ? "Pregunta" : "Supuesto"} ${f.i + 1} de ${f.cods.length}`),
          h("p", { class: "cab-sub" }, VARIANTES[sim.variante].nombre),
        ),
        h("span", { class: "crono-caja" }, icono("reloj", 16), relojEl),
        botonIcono("rejilla", "Ver todas y entregar", abrirIndice),
      ),
      avance(f.resp.filter((r) => r !== null).length, f.cods.length),
      esTest
        ? vistaPregunta(item("p", cod), { elegida: f.resp[f.i], alElegir: elegir })
        : vistaCaso(item("c", cod), { elegida: f.resp[f.i], alElegir: elegir }),
      h(
        "footer",
        { class: "pie-sesion pie-tres" },
        h("button", { class: "btn", type: "button", disabled: f.i === 0, onclick: () => irA(f.i - 1) }, "Anterior"),
        h(
          "button",
          {
            class: "btn" + (f.dudas[f.i] ? " activo" : ""),
            type: "button",
            "aria-pressed": String(!!f.dudas[f.i]),
            onclick: () => {
              f.dudas[f.i] = f.dudas[f.i] ? 0 : 1;
              E.guardar();
              pinta();
            },
          },
          icono("bandera", 16),
          "Dudosa",
        ),
        ultima
          ? h("button", { class: "btn btn-primario", type: "button", onclick: pedirEntrega }, "Entregar")
          : h("button", { class: "btn btn-primario", type: "button", onclick: () => irA(f.i + 1) }, "Siguiente"),
      ),
    );
    cadaSegundo();
  }

  function tecla(e) {
    if (!esAtajo(e) || sim.fase === "descanso") return;
    const f = fase();
    const k = e.key.toLowerCase();
    if (k === "arrowright") irA(f.i + 1);
    else if (k === "arrowleft") irA(f.i - 1);
    else {
      let idx = "abcdefgh".indexOf(k);
      if (idx < 0 && /^[1-8]$/.test(k)) idx = Number(k) - 1;
      if (idx >= 0 && idx < (sim.fase === "test" ? 4 : 8)) {
        f.resp[f.i] = f.resp[f.i] === idx ? null : idx;
        E.guardar();
        pinta();
      }
    }
  }

  document.addEventListener("keydown", tecla);
  document.addEventListener("visibilitychange", alCambiarVisibilidad);
  // Al recargar o cerrar la pestaña se apunta el tiempo exacto que queda.
  window.addEventListener("pagehide", pararReloj);
  window.addEventListener("pageshow", alCambiarVisibilidad);
  // Un reloj que quedó en marcha es de una app cerrada de golpe: se retoma desde el último tiempo apuntado.
  if (fase()?.finMs) fase().finMs = null;
  arrancarReloj();
  tic = setInterval(cadaSegundo, 1000);
  pinta();

  return {
    el: raiz,
    alSalir: () => {
      clearInterval(tic);
      document.removeEventListener("keydown", tecla);
      document.removeEventListener("visibilitychange", alCambiarVisibilidad);
      window.removeEventListener("pagehide", pararReloj);
      window.removeEventListener("pageshow", alCambiarVisibilidad);
      hojaIndice?.cerrar();
      if (E.d.enCurso === sim) pararReloj();
    },
  };
}
