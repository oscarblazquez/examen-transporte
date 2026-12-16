// Buscador, ficha de una pregunta o supuesto, ajustes y reglas del examen.
import { h, vaciar, num, aviso, confirmar, selector, icono } from "../ui.js";
import { B, item, buscar } from "../datos.js";
import { E, ir, ALMACEN, red } from "../nucleo.js";
import { cabecera, panel, fila, vistaPregunta, vistaCaso, pieSolucion, vacio, pastilla } from "../componentes.js";
import { nombreMateria } from "../temario.js";
import { diasHasta } from "../srs.js";
import { planDiario, resumen } from "../seleccion.js";
import { iniciarEstudio } from "./estudio.js";

let ultimaBusqueda = "";

export function pantallaBuscar() {
  const entrada = h("input", {
    type: "search",
    class: "campo-buscar",
    placeholder: "Palabras, norma o código (p. ej. carta de porte, 1A02015)",
    "aria-label": "Buscar en el banco",
    autocomplete: "off",
    enterkeyhint: "search",
  });
  entrada.value = ultimaBusqueda;
  const salida = h("div", { class: "resultados" });
  let espera = 0;

  function pinta() {
    const q = entrada.value.trim();
    ultimaBusqueda = q;
    if (q.length < 3) {
      vaciar(salida, vacio("Escribe al menos tres letras. Busca en las preguntas, sus respuestas, los supuestos y las normas."));
      return;
    }
    const { total, resultados } = buscar(q);
    vaciar(
      salida,
      h("p", { class: "texto-suave", "aria-live": "polite" }, total ? `${num(total)} resultados${total > resultados.length ? `. Se enseñan los primeros ${resultados.length}.` : "."}` : "Nada con esas palabras."),
      h(
        "div",
        { class: "lista lista-panel" },
        resultados.map(({ tipo, cod }) => {
          const it = item(tipo, cod);
          return fila({
            titulo: it.texto.replace(/\s+/g, " ").slice(0, 110),
            sub: `${cod}. ${nombreMateria(cod[1])}`,
            estado: tipo === "c" ? pastilla("Supuesto") : null,
            href: `#/ver/${tipo}/${cod}`,
          });
        }),
      ),
    );
  }
  entrada.addEventListener("input", () => {
    clearTimeout(espera);
    espera = setTimeout(pinta, 180);
  });
  pinta();
  setTimeout(() => entrada.focus(), 50);

  return h("div", { class: "pagina" }, cabecera("Buscar", { atras: true }), h("form", { role: "search", onsubmit: (e) => e.preventDefault() }, entrada), salida);
}

/** Ficha: la pregunta o el supuesto con la solución a la vista. */
export function pantallaVer(tipo, cod) {
  const it = item(tipo, cod);
  if (!it) {
    ir("/buscar");
    return h("div");
  }
  return h(
    "div",
    { class: "pagina pagina-estrecha" },
    cabecera(tipo === "p" ? "Pregunta" : "Supuesto", { atras: true }),
    tipo === "p" ? vistaPregunta(it, { revelada: true }) : vistaCaso(it, { revelada: true }),
    pieSolucion(tipo, it, { conHistoria: true }),
    tipo === "c"
      ? h(
          "button",
          { class: "btn btn-ancho", type: "button", onclick: () => iniciarEstudio({ tipo: "c", titulo: `Supuesto ${cod}`, cods: [cod], origen: `/ver/c/${cod}` }) },
          "Resolverlo sin ver la solución",
        )
      : null,
  );
}

function descargar(nombre, texto) {
  const fichero = new File([texto], nombre, { type: "application/json" });
  if (navigator.canShare?.({ files: [fichero] })) {
    navigator.share({ files: [fichero], title: "Copia del progreso" }).catch(() => {});
    return;
  }
  const url = URL.createObjectURL(fichero);
  const a = h("a", { href: url, download: nombre });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 5000);
}

export function pantallaAjustes() {
  const raiz = h("div", { class: "pagina pagina-estrecha" });

  function pinta() {
    const a = E.d.ajustes;
    const hoy = E.hoy();
    const faltan = diasHasta(a.fechaExamen, hoy);
    const rP = resumen(B.codsP, E.d.p, hoy);
    const plan = faltan !== null && faltan >= 0 ? planDiario(rP.nuevas, faltan) : null;
    const instalada = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
    const esIOS = /iphone|ipad|ipod/i.test(navigator.userAgent);

    const fecha = h("input", { type: "date", id: "fecha-examen", value: a.fechaExamen || "" });
    fecha.addEventListener("change", () => {
      E.ajustar({ fechaExamen: fecha.value });
      pinta();
    });
    const entradaCopia = h("input", { type: "file", accept: "application/json,.json", class: "oculto", "aria-label": "Fichero de copia" });
    entradaCopia.addEventListener("change", async () => {
      const f = entradaCopia.files[0];
      if (!f) return;
      const texto = await f.text();
      const ok = await confirmar({
        titulo: "¿Recuperar esta copia?",
        texto: "Sustituye todo el progreso que hay ahora en este dispositivo por el de la copia.",
        aceptar: "Recuperar",
        peligro: true,
      });
      if (!ok) return;
      if (E.importar(texto)) {
        aviso("Copia recuperada");
        aplicarAspecto();
        pinta();
      } else aviso("Ese fichero no es una copia de esta app");
    });

    vaciar(
      raiz,
      cabecera("Ajustes", { atras: true }),
      panel(
        "Examen",
        h("label", { class: "campo", for: "fecha-examen" }, h("span", null, "Fecha de tu examen"), fecha),
        h(
          "p",
          { class: "texto-suave" },
          faltan === null
            ? "Con la fecha, la app reparte lo que te queda por ver entre los días que faltan y hace que todo vuelva a salir antes del examen."
            : faltan < 0
              ? "Esa fecha ya ha pasado."
              : `Faltan ${faltan} días. Te quedan ${num(rP.nuevas)} preguntas sin ver: unas ${num(plan)} nuevas al día, dejando los tres últimos días para repasar.`,
        ),
        h("p", { class: "etiqueta" }, "Preguntas por sesión"),
        selector({
          etiqueta: "Preguntas por sesión",
          valor: a.porSesion,
          opciones: [10, 20, 30, 50].map((n) => ({ valor: n, texto: String(n) })),
          alCambiar: (v) => E.ajustar({ porSesion: v }),
        }),
      ),
      panel(
        "Aspecto",
        h("p", { class: "etiqueta" }, "Tema"),
        selector({
          etiqueta: "Tema",
          valor: a.tema,
          opciones: [
            { valor: "auto", texto: "Como el móvil" },
            { valor: "claro", texto: "Claro" },
            { valor: "oscuro", texto: "Oscuro" },
          ],
          alCambiar: (v) => {
            E.ajustar({ tema: v });
            aplicarAspecto();
          },
        }),
        h("p", { class: "etiqueta" }, "Tamaño de letra de las preguntas"),
        selector({
          etiqueta: "Tamaño de letra",
          valor: a.letra,
          opciones: [
            { valor: 0, texto: "Normal" },
            { valor: 1, texto: "Grande" },
            { valor: 2, texto: "Muy grande" },
          ],
          alCambiar: (v) => {
            E.ajustar({ letra: v });
            aplicarAspecto();
          },
        }),
      ),
      panel(
        "Sin conexión",
        h(
          "p",
          null,
          red.lista
            ? `Todo está guardado en este dispositivo: ${num(B.codsP.length)} preguntas y ${num(B.codsC.length)} supuestos. Funciona sin cobertura y en modo avión.`
            : "serviceWorker" in navigator
              ? "Se está guardando el contenido en este dispositivo. Deja la app abierta unos segundos con conexión."
              : "Este navegador no permite guardar la app para usarla sin conexión.",
        ),
        instalada
          ? h("p", { class: "texto-suave" }, "La app está instalada en este dispositivo.")
          : [
              h(
                "p",
                { class: "texto-suave" },
                esIOS
                  ? "Para instalarla en el iPhone: ábrela en Safari, pulsa Compartir y elige «Añadir a pantalla de inicio»."
                  : "Para instalarla: abre el menú del navegador y elige «Instalar aplicación» o «Añadir a pantalla de inicio».",
              ),
              red.instalar
                ? h(
                    "button",
                    {
                      class: "btn btn-primario btn-ancho",
                      type: "button",
                      onclick: async () => {
                        red.instalar.prompt();
                        await red.instalar.userChoice.catch(() => {});
                        red.instalar = null;
                        pinta();
                      },
                    },
                    "Instalar la app",
                  )
                : null,
              h("p", { class: "texto-suave" }, "Instalada, el móvil no borra tu progreso aunque pases días sin abrirla."),
            ],
      ),
      panel(
        "Tu progreso",
        h(
          "p",
          { class: "texto-suave" },
          ALMACEN.enMemoria
            ? "Este navegador no deja guardar datos (¿navegación privada?): el progreso se pierde al cerrar."
            : "El progreso se guarda solo en este dispositivo. Haz una copia de vez en cuando, o para pasarlo a otro móvil.",
        ),
        h(
          "div",
          { class: "dos-botones" },
          h(
            "button",
            {
              class: "btn",
              type: "button",
              onclick: () => descargar(`transportista-progreso-${new Date().toISOString().slice(0, 10)}.json`, E.exportar()),
            },
            "Guardar copia",
          ),
          h("button", { class: "btn", type: "button", onclick: () => entradaCopia.click() }, "Recuperar copia"),
        ),
        entradaCopia,
        h(
          "button",
          {
            class: "btn btn-peligro-suave btn-ancho",
            type: "button",
            onclick: async () => {
              const ok = await confirmar({
                titulo: "¿Borrar todo el progreso?",
                texto: "Se borran las respuestas, las marcas, las notas y los simulacros de este dispositivo. No se puede deshacer.",
                aceptar: "Borrar todo",
                peligro: true,
              });
              if (ok) {
                E.borrarTodo();
                aviso("Progreso borrado");
                pinta();
              }
            },
          },
          "Borrar todo el progreso",
        ),
      ),
      panel(
        "Sobre el contenido",
        h(
          "p",
          { class: "texto-suave" },
          `Banco oficial de preguntas y casos prácticos de mercancías del Ministerio de Transportes y Movilidad Sostenible, versión de ${B.fecha.split("-").reverse().join("/")}. El Ministerio lo publica con efectos informativos y puede revisarlo o ampliarlo en cualquier momento. Las soluciones y las normas son las del propio banco.`,
        ),
        h("div", { class: "lista" }, fila({ titulo: "Reglas y estrategia del examen", href: "#/reglas" })),
      ),
    );
  }
  pinta();
  return raiz;
}

/** Aplica tema y tamaño de letra al documento. */
export function aplicarAspecto() {
  const a = E.d.ajustes;
  const raiz = document.documentElement;
  if (a.tema === "auto") raiz.removeAttribute("data-tema");
  else raiz.setAttribute("data-tema", a.tema);
  raiz.setAttribute("data-letra", String(a.letra || 0));
  const oscuro = a.tema === "oscuro" || (a.tema === "auto" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.querySelector('meta[name="theme-color"]')?.setAttribute("content", oscuro ? "#000000" : "#f3f4f6");
}

export function pantallaReglas() {
  return h(
    "div",
    { class: "pagina pagina-estrecha" },
    cabecera("Reglas y estrategia", { atras: true }),
    panel(
      "El examen",
      h(
        "dl",
        { class: "datos" },
        h("dt", null, "Primera prueba"),
        h("dd", null, "200 preguntas con cuatro respuestas. Dos horas. Cada acierto vale 1 punto y cada fallo resta un tercio de punto. Máximo: 200 puntos."),
        h("dt", null, "Segunda prueba"),
        h("dd", null, "4 supuestos prácticos con ocho respuestas. Dos horas. Cada acierto vale 50 puntos y cada fallo resta 16,67. Máximo: 200 puntos."),
        h("dt", null, "En blanco"),
        h("dd", null, "Lo que no se contesta ni suma ni resta."),
        h("dt", null, "Para aprobar"),
        h("dd", null, "Al menos 100 puntos en cada prueba y 240 entre las dos (el 60\u00a0% de 400)."),
        h("dt", null, "Cómo se eligen"),
        h("dd", null, "La aplicación del examen saca las 200 preguntas y los 4 supuestos al azar del banco oficial, el mismo que lleva esta app."),
      ),
      h("p", { class: "texto-suave" }, "Fuente: Anexo II del Reglamento de la Ley de Ordenación de los Transportes Terrestres (RD 1211/1990), texto vigente desde el 7 de abril de 2022. El examen lo convoca cada comunidad autónoma y se hace en ordenador."),
    ),
    panel(
      "Cuándo contestar y cuándo dejar en blanco",
      h(
        "table",
        { class: "tabla" },
        h("thead", null, h("tr", null, h("th", null, "Te quedan"), h("th", { class: "num" }, "Test"), h("th", { class: "num" }, "Supuesto"))),
        h(
          "tbody",
          null,
          [
            ["1 respuesta", "+1", "+50"],
            ["2 respuestas", "+0,33", "+16,67"],
            ["3 respuestas", "+0,11", "+5,56"],
            ["4 respuestas", "0", "0"],
            ["8 respuestas", "", "-8,33"],
          ].map(([a, b, c]) => h("tr", null, h("td", null, a), h("td", { class: "num" }, b), h("td", { class: "num" + (c.startsWith("-") ? " negativo" : "") }, c))),
        ),
      ),
      h("p", { class: "texto-suave" }, "Puntos que se ganan de media al elegir al azar entre las respuestas que no has podido descartar."),
      h(
        "ul",
        { class: "puntos" },
        h("li", null, h("strong", null, "En el test, "), "si descartas aunque sea una respuesta, contesta. Si no sabes nada de la pregunta, da igual contestar que dejarla."),
        h("li", null, h("strong", null, "En los supuestos, "), "nunca contestes a ciegas: entre ocho respuestas, de media se pierden puntos. Contesta cuando te queden tres o menos."),
        h("li", null, h("strong", null, "Descarta por partes. "), "Cada supuesto suele hacer dos o tres cuestiones y las ocho respuestas combinan las mismas contestaciones. Con una cuestión segura sueles quedarte con dos, tres o cuatro respuestas."),
      ),
    ),
    panel(
      "Las cuentas de la segunda prueba",
      h(
        "table",
        { class: "tabla" },
        h("thead", null, h("tr", null, h("th", null, "Resultado"), h("th", { class: "num" }, "Puntos"), h("th", null, "Prueba"))),
        h(
          "tbody",
          null,
          [
            ["4 aciertos", "200", true],
            ["3 aciertos y 1 en blanco", "150", true],
            ["3 aciertos y 1 fallo", "133,33", true],
            ["2 aciertos y 2 en blanco", "100", true],
            ["2 aciertos, 1 fallo y 1 en blanco", "83,33", false],
            ["2 aciertos y 2 fallos", "66,67", false],
          ].map(([a, b, ok]) => h("tr", null, h("td", null, a), h("td", { class: "num" }, b), h("td", null, pastilla(ok ? "Superada" : "No superada", ok ? "positiva" : "negativa")))),
        ),
      ),
      h(
        "p",
        { class: "texto-suave" },
        "Con dos supuestos seguros, un tercero dudoso puede hundir la prueba: déjalo en blanco salvo que hayas descartado hasta quedarte con tres respuestas o menos. Y recuerda el total: con 100 puntos en supuestos necesitas 140 en el test.",
      ),
    ),
    panel(
      "Un plan que funciona",
      h(
        "ol",
        { class: "pasos" },
        h("li", null, h("strong", null, "Lee "), "cada subtema en el Temario: pregunta y respuesta correcta, sin opciones. Es la pasada más rápida."),
        h("li", null, h("strong", null, "Estudia a diario "), "con «Estudiar ahora»: mezcla repasos y preguntas nuevas, y repite lo que fallas."),
        h("li", null, h("strong", null, "Tarjetas "), "para lo que se resiste, sobre todo cifras y plazos."),
        h("li", null, h("strong", null, "Supuestos "), "desde el principio, tres al día: son la mitad de la nota y los que más cuestan."),
        h("li", null, h("strong", null, "Simulacros "), "completos cuando lleves medio banco, para medir el tiempo y los nervios."),
      ),
    ),
  );
}
