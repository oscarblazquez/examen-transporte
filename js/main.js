// Arranque: carga el banco, monta la navegación y registra el funcionamiento sin conexión.
import { h, vaciar, icono, aviso, quitarAviso, logo } from "./ui.js";
import { cargarBanco, B } from "./datos.js";
import { E, red, ir, pila } from "./nucleo.js";
import { pantalla as inicio } from "./vistas/inicio.js";
import { pantalla as test } from "./vistas/test.js";
import { pantalla as supuestos, pantallaCasos } from "./vistas/supuestos.js";
import { pantalla as tarjetas } from "./vistas/tarjetas.js";
import { pantalla as progreso } from "./vistas/progreso.js";
import { pantallaMateria, pantallaLeer } from "./vistas/materia.js";
import { pantalla as estudio } from "./vistas/estudio.js";
import { pantalla as tarjeta } from "./vistas/tarjeta.js";
import { pantalla as simulacro } from "./vistas/simulacro.js";
import { pantalla as resultado } from "./vistas/resultado.js";
import { pantallaBuscar, pantallaVer, pantallaAjustes, pantallaReglas, aplicarAspecto } from "./vistas/otras.js";

const PESTANAS = [
  { ruta: "/", nombre: "Inicio", icono: "inicio" },
  { ruta: "/test", nombre: "Test", icono: "test" },
  { ruta: "/supuestos", nombre: "Supuestos", icono: "supuestos" },
  { ruta: "/tarjetas", nombre: "Tarjetas", icono: "tarjetas" },
  { ruta: "/progreso", nombre: "Progreso", icono: "progreso" },
];

// [patrón, pantalla, pestaña que queda marcada, a pantalla completa]
const RUTAS = [
  [/^\/$/, () => inicio({ sinConexionLista: red.lista }), "/", false],
  [/^\/test$/, test, "/test", false],
  [/^\/temario\/([A-H])$/, pantallaMateria, "/test", false],
  [/^\/leer\/([A-H]\d\d)$/, pantallaLeer, "/test", false],
  [/^\/supuestos$/, supuestos, "/supuestos", false],
  [/^\/casos\/([A-H])$/, pantallaCasos, "/supuestos", false],
  [/^\/tarjetas$/, tarjetas, "/tarjetas", false],
  [/^\/progreso$/, progreso, "/progreso", false],
  [/^\/resultado\/(\d+)$/, resultado, "/progreso", false],
  [/^\/buscar$/, pantallaBuscar, null, false],
  [/^\/ver\/([pc])\/(1[A-H]\d{5})$/, pantallaVer, null, false],
  [/^\/ajustes$/, pantallaAjustes, null, false],
  [/^\/reglas$/, pantallaReglas, null, false],
  [/^\/estudio$/, estudio, null, true],
  [/^\/tarjeta$/, tarjeta, null, true],
  [/^\/simulacro$/, simulacro, null, true],
];

const vista = document.getElementById("vista");
const barra = document.getElementById("barra");
let alSalir = null;
const alturas = new Map();

function pintaBarra(activa) {
  vaciar(
    barra,
    h("a", { class: "barra-marca", href: "#/" }, logo(24), "Transportista"),
    PESTANAS.map((p) =>
      h(
        "a",
        { class: "barra-item" + (p.ruta === activa ? " activa" : ""), href: "#" + p.ruta, "aria-current": p.ruta === activa ? "page" : null },
        icono(p.icono, 22),
        h("span", null, p.nombre),
      ),
    ),
  );
}

function navegar() {
  const ruta = location.hash.replace(/^#/, "") || "/";
  const anterior = pila[pila.length - 1];
  if (anterior !== undefined) alturas.set(anterior, window.scrollY);
  let atras = false;
  if (pila.length > 1 && pila[pila.length - 2] === ruta) {
    pila.pop();
    atras = true;
  } else if (anterior !== ruta) pila.push(ruta);

  alSalir?.();
  alSalir = null;
  document.querySelectorAll("dialog[open]").forEach((d) => {
    d.close();
    d.remove();
  });

  let hallada = null;
  for (const r of RUTAS) {
    const m = ruta.match(r[0]);
    if (m) {
      hallada = [r, m.slice(1)];
      break;
    }
  }
  if (!hallada) return ir("/");
  const [[, pantalla, pestana, completa], params] = hallada;
  const antes = location.hash;
  const res = pantalla(...params);
  if (location.hash !== antes) return; // la pantalla ha redirigido
  const el = res instanceof Node ? res : res.el;
  alSalir = res instanceof Node ? null : res.alSalir || null;
  document.body.classList.toggle("completa", completa);
  pintaBarra(pestana);
  vaciar(vista, el);
  window.scrollTo(0, atras ? alturas.get(ruta) || 0 : 0);
  document.title = (el.querySelector("h1")?.textContent || "Transportista") + " | Transportista";
}

function registrarSW() {
  if (!("serviceWorker" in navigator)) return;
  const lista = () => {
    red.lista = true;
    if ((location.hash.replace(/^#/, "") || "/") === "/") navegar();
  };
  navigator.serviceWorker
    .register("sw.js")
    .then((reg) => {
      const vigila = (sw) => {
        sw?.addEventListener("statechange", () => {
          if (sw.state === "installed" && navigator.serviceWorker.controller) ofrecerActualizacion(sw);
          if (sw.state === "activated") lista();
        });
      };
      if (reg.waiting && navigator.serviceWorker.controller) ofrecerActualizacion(reg.waiting);
      if (reg.active) lista();
      vigila(reg.installing);
      reg.addEventListener("updatefound", () => vigila(reg.installing));
    })
    .catch(() => {});
  let recargada = false;
  navigator.serviceWorker.addEventListener("controllerchange", () => {
    if (recargada || !window.__actualizando) return;
    recargada = true;
    location.reload();
  });
}

function ofrecerActualizacion(sw) {
  if (document.getElementById("actualiza")) return;
  const b = h(
    "div",
    { id: "actualiza", class: "actualiza", role: "status" },
    h("span", null, "Hay una versión nueva de la app."),
    h(
      "button",
      {
        class: "btn btn-primario",
        type: "button",
        onclick: () => {
          E.guardarYa();
          window.__actualizando = true;
          sw.postMessage("activar");
        },
      },
      "Actualizar",
    ),
  );
  document.body.append(b);
}

async function arrancar() {
  aplicarAspecto();
  window.matchMedia("(prefers-color-scheme: dark)").addEventListener("change", aplicarAspecto);
  E.alFallar = () => aviso("No se ha podido guardar el progreso en este dispositivo");
  window.addEventListener("pagehide", () => E.guardarYa());
  document.addEventListener("visibilitychange", () => document.hidden && E.guardarYa());
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    red.instalar = e;
  });
  navigator.storage?.persist?.().catch(() => {});

  try {
    await cargarBanco();
  } catch {
    vaciar(
      vista,
      h(
        "div",
        { class: "pagina pagina-estrecha" },
        h("h1", null, "No se ha podido cargar el banco de preguntas"),
        h("p", null, "La primera vez hace falta conexión para descargarlo. Después funciona sin ella."),
        h("button", { class: "btn btn-primario", type: "button", onclick: () => location.reload() }, "Reintentar"),
      ),
    );
    return;
  }
  // Un simulacro a medias con preguntas que ya no están en el banco no se puede corregir: se descarta.
  const sim = E.d.enCurso;
  const ajeno = (fase, banco) => !!fase && fase.cods.some((cod) => !banco.has(cod));
  if (sim && (ajeno(sim.test, B.P) || ajeno(sim.casos, B.C))) {
    E.guardarSimulacro(null);
    aviso("El simulacro a medias era de un banco anterior y se ha descartado");
  }
  window.addEventListener("hashchange", () => {
    quitarAviso();
    navegar();
  });
  navegar();
  registrarSW();
}

arrancar();
