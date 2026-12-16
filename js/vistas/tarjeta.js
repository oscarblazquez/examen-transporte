// Tarjetas: se lee la pregunta, se piensa la respuesta sin ver las opciones, se gira y uno mismo se califica.
// Recordar sin pistas cuesta más que reconocer entre cuatro opciones, y por eso fija mejor.
import { h, vaciar, pct, esAtajo, sobreControl } from "../ui.js";
import { item } from "../datos.js";
import { E, sesiones, ir, salirA } from "../nucleo.js";
import { metaItem, vistaPregunta, pieSolucion, avance, botonIcono, LETRAS, panelBanco } from "../componentes.js";

export function iniciarTarjetas({ titulo, cods, origen = "/tarjetas", repetir = null }) {
  if (!cods.length) return false;
  sesiones.tarjetas = {
    titulo,
    cola: cods.slice(),
    i: 0,
    girada: false,
    opciones: false,
    vistos: new Set(),
    bien: 0,
    duda: 0,
    mal: 0,
    origen,
    repetir,
    fin: false,
  };
  ir("/tarjeta");
  return true;
}

export function pantalla() {
  const s = sesiones.tarjetas;
  if (!s) {
    ir("/tarjetas");
    return h("div");
  }
  const raiz = h("div", { class: "sesion" });

  function girar() {
    s.girada = true;
    pinta();
  }

  function calificar(resultado) {
    const cod = s.cola[s.i];
    if (!s.vistos.has(cod)) {
      s.vistos.add(cod);
      E.anotar("p", cod, resultado);
      s[resultado]++;
    }
    if (resultado !== "bien" && !s.cola.slice(s.i + 1).includes(cod)) {
      s.cola.splice(Math.min(s.i + 4, s.cola.length), 0, cod);
    }
    s.i++;
    s.girada = false;
    s.opciones = false;
    if (s.i >= s.cola.length) s.fin = true;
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
        h("div", { class: "cab-titulo" }, h("h1", { tabindex: "-1" }, "Tarjetas terminadas"), h("p", { class: "cab-sub" }, s.titulo)),
      ),
      h(
        "section",
        { class: "panel" },
        h(
          "div",
          { class: "cifras" },
          h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, s.bien), h("span", { class: "cifra-nombre" }, "las sabías")),
          h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, s.duda), h("span", { class: "cifra-nombre" }, "con dudas")),
          h("div", { class: "cifra" }, h("span", { class: "cifra-valor num" }, s.mal), h("span", { class: "cifra-nombre" }, "no las sabías")),
        ),
        h(
          "p",
          { class: "texto-suave" },
          total ? `Sabías el ${pct(s.bien / total)}. Las que no sabías o dudaste vuelven a salir mañana.` : "",
        ),
      ),
      panelBanco("p"),
      h(
        "div",
        { class: "acciones-fin" },
        otra && otra.length
          ? h(
              "button",
              {
                class: "btn btn-primario btn-ancho",
                type: "button",
                onclick: () => iniciarTarjetas({ titulo: s.titulo, cods: otra, origen: s.origen, repetir: s.repetir }),
              },
              "Otra tanda",
            )
          : null,
        h("button", { class: "btn btn-ancho", type: "button", onclick: () => salirA(s.origen) }, "Terminar"),
      ),
    );
  }

  function pinta() {
    if (s.fin) return pintaFin();
    const cod = s.cola[s.i];
    const q = item("p", cod);
    const repetida = s.vistos.has(cod);

    const cara = s.girada
      ? s.opciones
        ? vistaPregunta(q, { revelada: true })
        : h(
            "article",
            { class: "item tarjeta" },
            metaItem("p", cod),
            h("h2", { class: "enunciado" }, q.texto),
            h(
              "div",
              { class: "tarjeta-respuesta" },
              h("p", { class: "tarjeta-rotulo" }, `Respuesta (${LETRAS[q.sol]})`),
              h("p", { class: "tarjeta-texto" }, q.ops[q.sol]),
            ),
            h(
              "button",
              {
                class: "btn btn-suave",
                type: "button",
                onclick: () => {
                  s.opciones = true;
                  pinta();
                },
              },
              "Ver las cuatro opciones",
            ),
          )
      : h(
          "article",
          { class: "item tarjeta", onclick: girar },
          metaItem("p", cod),
          h("h2", { class: "enunciado" }, q.texto),
          h("p", { class: "tarjeta-pista" }, "Di la respuesta para ti antes de girarla."),
        );

    vaciar(
      raiz,
      h(
        "header",
        { class: "cab cab-sesion" },
        botonIcono("cerrar", "Salir de las tarjetas", () => salirA(s.origen)),
        h(
          "div",
          { class: "cab-titulo" },
          h("p", { class: "cab-contador num" }, `${s.i + 1} de ${s.cola.length}`),
          h("p", { class: "cab-sub" }, s.titulo),
        ),
        h("span", { class: "marcador num" }, `${s.bien} sabidas`),
      ),
      avance(s.i, s.cola.length),
      repetida ? h("p", { class: "banda" }, "Otra vez: hace un momento no la tenías clara.") : null,
      cara,
      s.girada ? pieSolucion("p", q) : null,
      h(
        "footer",
        { class: "pie-sesion" + (s.girada ? " pie-tres" : "") },
        s.girada
          ? [
              h("button", { class: "btn btn-mal", type: "button", onclick: () => calificar("mal") }, "No la sabía"),
              h("button", { class: "btn", type: "button", onclick: () => calificar("duda") }, "Dudé"),
              h("button", { class: "btn btn-bien", type: "button", onclick: () => calificar("bien") }, "La sabía"),
            ]
          : h("button", { class: "btn btn-primario btn-ancho", type: "button", onclick: girar }, "Ver respuesta"),
      ),
    );
  }

  function tecla(e) {
    if (!esAtajo(e) || s.fin) return;
    const k = e.key.toLowerCase();
    if ((k === "enter" || k === " ") && sobreControl(e)) return;
    if (!s.girada && (k === "enter" || k === " ")) {
      e.preventDefault();
      girar();
    } else if (s.girada && k === "1") calificar("mal");
    else if (s.girada && k === "2") calificar("duda");
    else if (s.girada && k === "3") calificar("bien");
  }
  document.addEventListener("keydown", tecla);

  pinta();
  return { el: raiz, alSalir: () => document.removeEventListener("keydown", tecla) };
}
