/**
 * MOTOR DE INFERENCIA (Encadenamiento hacia delante)
 * Aplica iterativamente las reglas de REGLAS sobre la base de hechos
 * hasta alcanzar un punto fijo (no se deduce ningún hecho nuevo).
 */

function ejecutarInferencia(datosEntrada, reglas = REGLAS, parametros = PARAMETROS) {
  const hechos = { ...datosEntrada };
  const traza = [];
  const reglasDisparadas = new Set();

  // Paso 1: Evaluar reglas base (R1-R6) y registrar tanto cumplimiento como incumplimiento en la traza
  const idsRequisitos = new Set(['R1', 'R2', 'R3', 'R4', 'R5', 'R6']);

  for (const regla of reglas) {
    if (idsRequisitos.has(regla.id)) {
      const cumple = Boolean(regla.condicion(hechos, parametros));
      hechos[regla.conclusion] = cumple;
      reglasDisparadas.add(regla.id);
      traza.push({
        id: regla.id,
        nombre: regla.nombre,
        conclusion: cumple ? regla.conclusion : `no_${regla.conclusion}`,
        estado: cumple ? 'cumple' : 'no_cumple',
        motivo: regla.explicacion(hechos, parametros, cumple)
      });
    }
  }

  hechos.evaluacion_requisitos_completada = true;

  // Paso 2: Encadenamiento hacia delante puro para reglas derivadas (R7-R10)
  let huboCambios = true;
  let iteraciones = 0;
  const maxIteraciones = reglas.length + 5;

  while (huboCambios && iteraciones < maxIteraciones) {
    huboCambios = false;
    iteraciones += 1;

    for (const regla of reglas) {
      if (idsRequisitos.has(regla.id) || reglasDisparadas.has(regla.id)) {
        continue;
      }

      if (regla.condicion(hechos, parametros)) {
        hechos[regla.conclusion] = true;
        if (typeof regla.asignar === 'function') {
          regla.asignar(hechos, parametros);
        }
        reglasDisparadas.add(regla.id);
        huboCambios = true;

        traza.push({
          id: regla.id,
          nombre: regla.nombre,
          conclusion: regla.conclusion,
          estado: regla.id === 'R8' ? 'no_cumple' : 'cumple',
          motivo: regla.explicacion(hechos, parametros, true)
        });
      }
    }
  }

  const tieneDerecho = hechos.tiene_derecho === true;
  const cuantia = tieneDerecho ? hechos.cuantiaMensual : 0;

  const motivosDenegacion = [];
  if (!tieneDerecho) {
    if (!hechos.cumple_edad) motivosDenegacion.push('edad fuera de rango');
    if (!hechos.cumple_empadronamiento) motivosDenegacion.push('empadronamiento insuficiente');
    if (!hechos.cumple_ingresos) motivosDenegacion.push('ingresos superiores al máximo');
    if (!hechos.cumple_contrato) motivosDenegacion.push('no ser titular del contrato');
    if (!hechos.cumple_renta) motivosDenegacion.push('renta mensual excesiva');
    if (!hechos.cumple_vivienda) motivosDenegacion.push('ser propietario de vivienda');
  }

  return {
    tieneDerecho,
    cuantia,
    motivosDenegacion,
    hechos,
    traza
  };
}