// Sesión de estudio: una pregunta (o un supuesto) cada vez, con corrección al momento.
// Lo que se falla vuelve a salir unas preguntas después, hasta acertarlo.
import { h, vaciar, icono, plural, pct, selector, esAtajo, sobreControl, quitarAviso } from "../ui.js";
import { item } from "../datos.js";
import { E, sesiones, ir, salirA } from "../nucleo.js";
import { vistaPregunta, vistaCaso, pieSolucion, avance, tienePartes, botonIcono, fila, panelBanco, LETRAS } from "../componentes.js";

/**
 * Arranca una sesión. cods: cola inicial. repetir(): devuelve la cola de «otra sesión» (o nada si no procede).
 */
export function iniciarEstudio({ tipo = "p", titulo, cods, origen = "/", repetir = null }) {
  if (!cods.length) return false;
  sesiones.estudio = {
    tipo,
    titulo,
    cola: cods.slice(),
    inicial: cods.length,
    i: 0,
    elegida: null,
    revelada: false,
    eleccion: [],
    porPartes: true,
    vistos: new Set(),
    repeticion: false, // la que está en pantalla ya salió en esta sesión y se falló
    ok: 0,
    ko: 0,
    nuevas: 0,
    falladas: [],
    origen,
    repetir,
    fin: false,
  };
  ir("/estudio");
  return true;
}

export function pantalla() {
  const s = sesiones.estudio;
  if (!s) {
    ir("/");
    return h("div");
  }
  const raiz = h("div", { class: "sesion" });

  function contestar(idx) {
    if (s.revelada) return;
    const cod = s.cola[s.i];
    const it = item(s.tipo, cod);
    const bien = idx === it.sol;
    s.elegida = idx;
    s.revelada = true;
    if (!s.vistos.has(cod)) {
      s.vistos.add(cod);
      if (!E.d[s.tipo][cod]) s.nuevas++;
      E.anotar(s.tipo, cod, bien ? "bien" : "mal");
      if (bien) s.ok++;
      else {
        s.ko++;
        s.falladas.push(cod);
      }
    }
    if (!bien && !s.cola.slice(s.i + 1).includes(cod)) {
      s.cola.splice(Math.min(s.i + 4, s.cola.length), 0, cod); // vuelve a salir tres preguntas después
    }
    pinta();
    raiz.querySelector(".pie-sesion .btn-primario")?.focus({ preventScroll: true });
  }

  function siguiente() {
    quitarAviso();
    s.i++;
    s.elegida = null;
    s.revelada = false;
    s.eleccion = [];
    if (s.i >= s.cola.length) s.fin = true;
    else s.repeticion = s.vistos.has(s.cola[s.i]);
    pinta();
    window.scrollTo(0, 0);
  }

  function pintaFin() {
    const total = s.vistos.size;
    const otra = s.repetir ? s.repetir() : null;
    vaciar(
      raiz,
      h(
        "header",
        { class: "cab" },
        h("div", { class: "cab-titulo" }, h("h1", { tabindex: "-1" }, "Sesión terminada"), h("p", { class: "cab-sub" }, s.titulo)),
      ),
      h(
        "section",
        { class: "panel" },
        h(
          "div",
          { class: "cifras" },
          h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, s.ok), h("span", { class: "cifra-nombre" }, `de ${total}, a la primera`)),
          h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, total ? pct(s.ok / total) : "0\u00a0%"), h("span", { class: "cifra-nombre" }, "de acierto")),
          h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, s.nuevas), h("span", { class: "cifra-nombre" }, s.nuevas === 1 ? "nueva vista" : "nuevas vistas")),
        ),
        h(
          "p",
          { class: "texto-suave" },
          s.ko === 1
            ? "La que has fallado vuelve a salir mañana."
            : s.ko
              ? `Las ${s.ko} que has fallado vuelven a salir mañana.`
              : "Sin fallos. Lo acertado vuelve a salir dentro de unos días para fijarlo.",
        ),
      ),
      panelBanco(s.tipo),
      s.falladas.length
        ? h(
            "section",
            { class: "panel" },
            h("h2", { class: "panel-titulo" }, "Para repasar"),
            h(
              "div",
              { class: "lista" },
              s.falladas.map((cod) => {
                const it = item(s.tipo, cod);
                return fila({ titulo: it.texto.slice(0, 110), sub: cod, href: `#/ver/${s.tipo}/${cod}` });
              }),
            ),
          )
        : null,
      h(
        "div",
        { class: "acciones-fin" },
        otra && otra.length
          ? h(
              "button",
              {
                class: "btn btn-primario btn-ancho",
                type: "button",
                onclick: () => iniciarEstudio({ tipo: s.tipo, titulo: s.titulo, cods: otra, origen: s.origen, repetir: s.repetir }),
              },
              "Otra sesión",
            )
          : null,
        h("button", { class: "btn btn-ancho", type: "button", onclick: () => salirA(s.origen) }, "Terminar"),
      ),
    );
  }
  function pinta() {
    if (s.fin) return pintaFin();
    const cod = s.cola[s.i];
    const it = item(s.tipo, cod);
    const repetida = s.repeticion && !s.revelada;
    // El contador cuenta preguntas distintas: repetir una fallada no alarga la sesión a la vista.
    const puesto = s.repeticion ? "Repetición" : `${s.vistos.size + (s.revelada ? 0 : 1)} de ${s.inicial}`;
    const pendientes = s.cola.length - s.i - 1;
    const conPartes = s.tipo === "c" && tienePartes(it);
    const bien = s.revelada && s.elegida === it.sol;

    const cuerpo =
      s.tipo === "p"
        ? vistaPregunta(it, { elegida: s.elegida, revelada: s.revelada, alElegir: contestar })
        : vistaCaso(it, {
            elegida: s.elegida,
            revelada: s.revelada,
            alElegir: contestar,
            porPartes: conPartes && s.porPartes,
            eleccion: s.eleccion,
            alCambiarEleccion: (e) => {
              s.eleccion = e;
              pinta();
            },
          });

    vaciar(
      raiz,
      h(
        "header",
        { class: "cab cab-sesion" },
        botonIcono("cerrar", "Salir de la sesión", () => salirA(s.origen)),
        h(
          "div",
          { class: "cab-titulo" },
          h("p", { class: "cab-contador num" }, puesto),
          h("p", { class: "cab-sub" }, s.titulo),
        ),
        h("span", { class: "marcador num", title: "Acertadas y falladas a la primera" }, `${s.ok} bien, ${s.ko} mal`),
      ),
      avance(s.vistos.size, s.inicial),
      repetida ? h("p", { class: "banda" }, "La fallaste hace un momento. Otra vez.") : null,
      conPartes && !s.revelada
        ? selector({
            etiqueta: "Forma de resolver",
            valor: s.porPartes ? "partes" : "todas",
            opciones: [
              { valor: "partes", texto: "Por partes" },
              { valor: "todas", texto: `Las ${LETRAS.length} respuestas` },
            ],
            alCambiar: (v) => {
              s.porPartes = v === "partes";
              pinta();
            },
          })
        : null,
      cuerpo,
      s.revelada ? pieSolucion(s.tipo, it) : null,
      h(
        "footer",
        { class: "pie-sesion" },
        s.revelada
          ? [
              h(
                "p",
                { class: "veredicto " + (bien ? "bien" : "mal"), role: "status" },
                icono(bien ? "bien" : "mal", 18),
                bien ? "Correcta" : s.elegida === null ? `No contestada. Era la ${LETRAS[it.sol]}` : `Incorrecta. Era la ${LETRAS[it.sol]}`,
              ),
              h("button", { class: "btn btn-primario", type: "button", onclick: siguiente }, pendientes ? "Siguiente" : "Terminar"),
            ]
          : [
              // «No lo sé» va a la izquierda: «Siguiente» sale a la derecha y un toque doble no se salta la corrección.
              h("button", { class: "btn", type: "button", onclick: () => contestar(null) }, "No lo sé"),
              h("p", { class: "texto-suave pie-pista" }, s.tipo === "p" ? "Elige una respuesta" : "Elige la respuesta completa"),
            ],
      ),
    );
  }

  function tecla(e) {
    if (!esAtajo(e) || s.fin) return;
    const k = e.key.toLowerCase();
    if ((k === "enter" || k === " ") && sobreControl(e)) return;
    if (s.revelada && (k === "enter" || k === " " || k === "arrowright")) {
      e.preventDefault();
      siguiente();
    } else if (!s.revelada) {
      const n = s.tipo === "p" ? 4 : 8;
      let idx = "abcdefgh".indexOf(k);
      if (idx < 0 && /^[1-8]$/.test(k)) idx = Number(k) - 1;
      if (idx >= 0 && idx < n && !(s.tipo === "c" && s.porPartes && tienePartes(item("c", s.cola[s.i])))) contestar(idx);
    }
  }
  document.addEventListener("keydown", tecla);

  pinta();
  return { el: raiz, alSalir: () => document.removeEventListener("keydown", tecla) };
}
