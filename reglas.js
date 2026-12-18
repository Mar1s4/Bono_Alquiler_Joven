/**
 * BASE DE CONOCIMIENTO
 * Sistema Experto: Bono Alquiler Joven - Ayuntamiento de Villaverde
 *
 * Todos los umbrales y cuantías numéricas están centralizados en PARAMETROS.
 * Las reglas de la lista REGLAS hacen referencia exclusivamente a PARAMETROS.
 */

const PARAMETROS = {
  edadMinima: 18,
  edadMaxima: 35,
  empadronamientoMinimoMeses: 12,
  ingresosAnualesMaximos: 27000,
  rentaMensualMaxima: 700,
  discapacidadMinimaPorcentaje: 33,
  cuantiaBase: 150,
  cuantiaIncrementada: 200
};

const REGLAS = [
  {
    id: 'R1',
    nombre: 'Requisito de edad',
    condicion: (hechos, p) =>
      hechos.edad >= p.edadMinima && hechos.edad <= p.edadMaxima,
    conclusion: 'cumple_edad',
    explicacion: (hechos, p, cumple) =>
      cumple
        ? `La persona solicitante tiene ${hechos.edad} años, dentro del rango permitido (entre ${p.edadMinima} y ${p.edadMaxima} años).`
        : `La persona solicitante tiene ${hechos.edad} años, fuera del rango permitido (debe estar entre ${p.edadMinima} y ${p.edadMaxima} años).`
  },
  {
    id: 'R2',
    nombre: 'Requisito de empadronamiento',
    condicion: (hechos, p) =>
      hechos.mesesEmpadronamiento >= p.empadronamientoMinimoMeses,
    conclusion: 'cumple_empadronamiento',
    explicacion: (hechos, p, cumple) =>
      cumple
        ? `Acredita ${hechos.mesesEmpadronamiento} meses de empadronamiento (mínimo exigido: ${p.empadronamientoMinimoMeses} meses).`
        : `Solo acredita ${hechos.mesesEmpadronamiento} meses de empadronamiento (se exige un mínimo de ${p.empadronamientoMinimoMeses} meses).`
  },
  {
    id: 'R3',
    nombre: 'Requisito de ingresos anuales',
    condicion: (hechos, p) =>
      hechos.ingresosAnuales <= p.ingresosAnualesMaximos,
    conclusion: 'cumple_ingresos',
    explicacion: (hechos, p, cumple) =>
      cumple
        ? `Sus ingresos anuales son de ${formatearEuros(hechos.ingresosAnuales)}, sin superar el máximo de ${formatearEuros(p.ingresosAnualesMaximos)}.`
        : `Sus ingresos anuales son de ${formatearEuros(hechos.ingresosAnuales)}, superando el límite máximo de ${formatearEuros(p.ingresosAnualesMaximos)}.`
  },
  {
    id: 'R4',
    nombre: 'Titularidad del contrato',
    condicion: (hechos) => hechos.titularContrato === true,
    conclusion: 'cumple_contrato',
    explicacion: (hechos, p, cumple) =>
      cumple
        ? 'El contrato de arrendamiento figura a nombre de la persona solicitante.'
        : 'El contrato de arrendamiento no está a nombre de la persona solicitante.'
  },
  {
    id: 'R5',
    nombre: 'Requisito de renta mensual',
    condicion: (hechos, p) =>
      hechos.rentaMensual <= p.rentaMensualMaxima,
    conclusion: 'cumple_renta',
    explicacion: (hechos, p, cumple) =>
      cumple
        ? `La renta mensual es de ${formatearEuros(hechos.rentaMensual)}/mes, dentro del límite de ${formatearEuros(p.rentaMensualMaxima)}/mes.`
        : `La renta mensual es de ${formatearEuros(hechos.rentaMensual)}/mes, superior al máximo permitido de ${formatearEuros(p.rentaMensualMaxima)}/mes.`
  },
  {
    id: 'R6',
    nombre: 'Situación patrimonial (vivienda)',
    condicion: (hechos) => hechos.esPropietario === false,
    conclusion: 'cumple_vivienda',
    explicacion: (hechos, p, cumple) =>
      cumple
        ? 'La persona solicitante no es propietaria de ninguna vivienda.'
        : 'La persona solicitante consta como propietaria de una vivienda, lo que impide acceder a la ayuda.'
  },
  {
    id: 'R7',
    nombre: 'Concesión de derecho',
    condicion: (hechos) =>
      hechos.cumple_edad === true &&
      hechos.cumple_empadronamiento === true &&
      hechos.cumple_ingresos === true &&
      hechos.cumple_contrato === true &&
      hechos.cumple_renta === true &&
      hechos.cumple_vivienda === true,
    conclusion: 'tiene_derecho',
    explicacion: () =>
      'Se cumplen los requisitos obligatorios de edad, empadronamiento, ingresos, titularidad del contrato, renta mensual y no propiedad de vivienda.'
  },
  {
    id: 'R8',
    nombre: 'Denegación de solicitud',
    condicion: (hechos) =>
      hechos.evaluacion_requisitos_completada === true &&
      hechos.tiene_derecho !== true,
    conclusion: 'solicitud_denegada',
    explicacion: (hechos) => {
      const fallos = [];
      if (!hechos.cumple_edad) fallos.push('edad');
      if (!hechos.cumple_empadronamiento) fallos.push('empadronamiento');
      if (!hechos.cumple_ingresos) fallos.push('ingresos');
      if (!hechos.cumple_contrato) fallos.push('titularidad del contrato');
      if (!hechos.cumple_renta) fallos.push('renta mensual');
      if (!hechos.cumple_vivienda) fallos.push('propiedad de vivienda');
      return `No se cumplen todos los requisitos obligatorios. Motivo(s): ${fallos.join(', ')}.`;
    }
  },
  {
    id: 'R9',
    nombre: 'Cuantía incrementada',
    condicion: (hechos, p) =>
      hechos.tiene_derecho === true &&
      (hechos.hijosACargo > p.discapacidadMinimaPorcentaje - p.discapacidadMinimaPorcentaje ||
        hechos.discapacidad >= p.discapacidadMinimaPorcentaje),
    conclusion: 'cuantia_incrementada',
    asignar: (hechos, p) => {
      hechos.cuantiaMensual = p.cuantiaIncrementada;
    },
    explicacion: (hechos, p) => {
      const motivos = [];
      if (hechos.hijosACargo > p.discapacidadMinimaPorcentaje - p.discapacidadMinimaPorcentaje) {
        motivos.push(`tener hijos a cargo (${hechos.hijosACargo})`);
      }
      if (hechos.discapacidad >= p.discapacidadMinimaPorcentaje) {
        motivos.push(`discapacidad reconocida igual o superior al ${p.discapacidadMinimaPorcentaje}% (${hechos.discapacidad}%)`);
      }
      return `Tiene derecho a la ayuda y cumple condición de incremento por ${motivos.join(' y ')}. Cuantía asignada: ${formatearEuros(p.cuantiaIncrementada)}/mes.`;
    }
  },
  {
    id: 'R10',
    nombre: 'Cuantía base',
    condicion: (hechos) =>
      hechos.tiene_derecho === true &&
      hechos.cuantia_incrementada !== true,
    conclusion: 'cuantia_base',
    asignar: (hechos, p) => {
      hechos.cuantiaMensual = p.cuantiaBase;
    },
    explicacion: (hechos, p) =>
      `Tiene derecho a la ayuda pero no concurren causas de incremento (hijos a cargo ni discapacidad ≥ ${p.discapacidadMinimaPorcentaje}%). Cuantía asignada: ${formatearEuros(p.cuantiaBase)}/mes.`
  }
];

function formatearEuros(cantidad) {
  return new Intl.NumberFormat('es-ES', {
    style: 'currency',
    currency: 'EUR',
    maximumFractionDigits: 0
  }).format(cantidad);
}
