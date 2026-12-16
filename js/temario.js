// Programa del examen: Anexo I del Reglamento (CE) 1071/2009, apartados de mercancías.
// El código de cada pregunta lo lleva dentro: 1 (mercancías) + letra de materia + dos cifras de subtema + número.
export const MATERIAS = [
  {
    id: "A",
    corto: "Civil",
    nombre: "Derecho civil",
    subtemas: ["Contratos más usuales", "El contrato de transporte", "Reclamaciones y responsabilidad", "Convenio CMR"],
  },
  { id: "B", corto: "Mercantil", nombre: "Derecho mercantil", subtemas: ["Empresario, obligaciones y concurso", "Sociedades mercantiles"] },
  {
    id: "C",
    corto: "Laboral",
    nombre: "Derecho laboral",
    subtemas: [
      "Instituciones sociales",
      "Seguridad Social",
      "Contratos de trabajo",
      "Tiempos de conducción y descanso",
      "Cualificación de conductores (CAP)",
    ],
  },
  {
    id: "D",
    corto: "Fiscal",
    nombre: "Derecho fiscal",
    subtemas: ["IVA", "Impuesto de circulación", "Impuestos sobre vehículos, peajes y cánones", "Impuestos sobre la renta"],
  },
  {
    id: "E",
    corto: "Gestión",
    nombre: "Gestión comercial y financiera",
    subtemas: [
      "Medios de pago",
      "Crédito y financiación",
      "El balance",
      "Cuenta de resultados",
      "Análisis financiero y rentabilidad",
      "Presupuestos",
      "Costes",
      "Organización y planes de trabajo",
      "Marketing",
      "Seguros",
      "Aplicaciones telemáticas",
      "Facturación e Incoterms",
      "Auxiliares del transporte",
    ],
  },
  {
    id: "F",
    corto: "Mercados",
    nombre: "Acceso a los mercados",
    subtemas: [
      "Reglamentación profesional, control y sanciones",
      "Creación de la empresa",
      "Documentos del transporte",
      "Organización del mercado y logística",
      "Paso de fronteras, TIR y documentos T",
    ],
  },
  {
    id: "G",
    corto: "Técnicas",
    nombre: "Normas y explotación técnicas",
    subtemas: [
      "Pesos y dimensiones",
      "Elección de vehículos",
      "Homologación, matriculación e ITV",
      "Contaminación y ruido",
      "Mantenimiento",
      "Carga y descarga",
      "Transporte combinado",
      "Mercancías peligrosas y residuos",
      "Mercancías perecederas",
      "Animales vivos",
    ],
  },
  {
    id: "H",
    corto: "Seguridad vial",
    nombre: "Seguridad vial",
    subtemas: [
      "Cualificación del personal",
      "Normas de circulación",
      "Instrucciones a conductores",
      "Accidentes",
      "Estiba de la carga",
    ],
  },
];

export const materiaDe = (cod) => cod[1];
export const subtemaDe = (cod) => cod.slice(1, 4); // p. ej. «A02»
export const nombreMateria = (id) => MATERIAS.find((m) => m.id === id)?.nombre || id;
export function nombreSubtema(clave) {
  const m = MATERIAS.find((x) => x.id === clave[0]);
  return m?.subtemas[Number(clave.slice(1)) - 1] || clave;
}
