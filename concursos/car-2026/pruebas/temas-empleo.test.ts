import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { parse } from 'yaml';
import { EJES_REFERENCIA } from '../entrenamiento';
import { esquemaDatosOpecCar } from '../lib/opec';
import { TEMAS_CAR, temasDelEmpleo } from '../lib/temas-empleo';

const CAR = join('concursos', 'car-2026');
const datos = esquemaDatosOpecCar.parse(JSON.parse(readFileSync(join(CAR, 'datos', 'opec-car.json'), 'utf8')));
const empleo = (opec: number) => datos.empleos.find((e) => e.opec === opec)!;

/** Los temas que da una sola función. */
const temasDe = (funcion: string) => temasDelEmpleo({ proposito: '', funciones: [funcion] }).temas.map((t) => t.tema.id);

describe('temasDelEmpleo', () => {
  it('OPEC 251091: cada tema sale de las funciones que lo mencionan', () => {
    const { proposito, funciones } = empleo(251091);
    const resumen = Object.fromEntries(
      temasDelEmpleo({ proposito, funciones }).temas.map((t) => [
        t.tema.id,
        [...(t.enProposito ? ['propósito'] : []), ...t.funciones.map((f) => funciones.indexOf(f) + 1)],
      ])
    );
    // Las funciones 2, 7 y 10 hablan de etapas, indicadores y desarrollo sostenible: no son ningún tema.
    expect(resumen).toEqual({
      'ordenamiento-territorial': ['propósito', 1],
      riesgo: ['propósito', 1, 4],
      'conceptos-tecnicos': [3, 4],
      permisos: [1],
      sancionatorio: [1],
      contratacion: [9],
      'educacion-ambiental': [1, 6],
    });
  });

  it.each([
    ['ordenamiento', 'Asistir a la dirección territorial en sus reuniones.'],
    ['suelo rural', 'Atender a la población de la zona rural de la jurisdicción.'],
    ['cuencas', 'Revisar las facturas de agua y energía de la sede.'],
    ['riesgo laboral', 'Apoyar la gestión del riesgo laboral de los funcionarios.'],
    ['riesgo de corrupción', 'Actualizar el mapa de la gestión del riesgo de corrupción.'],
    ['conceptos', 'Actuar según el concepto de desarrollo sostenible.'],
    ['concepto jurídico', 'Emitir conceptos jurídicos sobre asuntos laborales.'],
    ['seguimiento a indicadores', 'Hacer seguimiento a los indicadores, los procesos y los planes.'],
    ['sanción disciplinaria', 'Adelantar el proceso sancionatorio disciplinario.'],
    ['supervisar personas', 'Supervisar al personal a su cargo.'],
    ['a petición de', 'Entregar copias a petición de los interesados.'],
    ['proyectar un documento', 'Proyectar las respuestas y los actos administrativos.'],
    ['planes parciales', 'Revisar la formulación de los proyectos de planes parciales.'],
    ['participar en', 'Participar en las reuniones del comité.'],
    ['infraestructura informática', 'Mantener la infraestructura tecnológica y sus servidores.'],
    ['gestión documental', 'Aplicar el sistema de gestión documental.'],
    ['seguridad en el trabajo', 'Cumplir el sistema de gestión de seguridad y salud en el trabajo.'],
  ])('lo que se parece a un tema pero no lo es no marca nada (%s)', (_n, funcion) => {
    expect(temasDe(funcion)).toEqual([]);
  });

  it.each([
    ['conceptos-tecnicos', 250398, 9],
    ['conceptos-tecnicos', 249048, 12],
    ['permisos', 250569, 8],
    ['permisos', 250816, 1],
    ['permisos', 251289, 1],
    ['permisos', 248933, 6],
    ['sancionatorio', 246054, 7],
    ['sancionatorio', 250454, 2],
    ['sancionatorio', 248933, 6],
    ['contratacion', 249892, 10],
    ['proyectos', 250569, 25],
    ['proyectos', 250169, 11],
    ['proyectos', 249562, 1],
    ['proyectos', 249562, 7],
    ['proyectos', 250393, 1],
    ['proyectos', 250398, 5],
    ['obras', 251173, 2],
    ['obras', 248530, 7],
    ['calidad', 250135, 6],
    ['calidad', 248933, 3],
    ['riesgo', 250812, 3],
    ['riesgo', 250812, 7],
    ['conceptos-tecnicos', 250164, 3],
    ['conceptos-tecnicos', 250414, 7],
    ['permisos', 250756, 8],
    ['calidad', 250133, 6],
    ['calidad', 250048, 3],
    ['calidad', 250134, 6],
    ['calidad', 250152, 1],
    ['conceptos-tecnicos', 251828, 9],
    ['conceptos-tecnicos', 255228, 5],
    ['sancionatorio', 255228, 6],
    ['proyectos', 250367, 16],
    ['proyectos', 250153, 11],
    ['proyectos', 246099, 20],
    ['proyectos', 250017, 4],
    ['proyectos', 250355, 15],
    ['proyectos', 248725, 10],
    ['proyectos', 249957, 8],
    ['obras', 250732, 1],
    ['obras', 250732, 3],
    ['obras', 251313, 5],
    ['calidad', 250732, 4],
    ['calidad', 248728, 14],
    ['calidad', 249897, 3],
  ])('mal marcada en la lectura a mano: %s en la OPEC %i, función %i', (tema, opec, n) => {
    expect(temasDe(empleo(opec).funciones[n - 1])).not.toContain(tema);
  });

  it.each([
    ['permisos', 251113, 3],
    ['permisos', 251073, 9],
    ['ordenamiento-territorial', 250816, 5],
    ['proyectos', 251174, 10],
    ['proyectos', 250365, 4],
    ['proyectos', 249959, 4],
  ])('sin marcar en la lectura a mano: %s en la OPEC %i, función %i', (tema, opec, n) => {
    expect(temasDe(empleo(opec).funciones[n - 1])).toContain(tema);
  });

  // Textos de SIMO que encontró la revisión independiente de la entrega 10; van escritos para no depender de su número.
  it.each([
    ['la calidad del aire', 'Elaborar estudios para los contratos que se requieran en la gestión de calidad del aire.'],
    ['manuales del laboratorio', 'Supervisar los procedimientos establecidos en los manuales aprobados dentro del sistema de gestión de calidad para el laboratorio.'],
    ['«elmarco», con errata', 'Implementar el sistema de reportes con base en los procedimientos definidos en elmarco del Modelo Integrado de Planeación y Gestión.'],
    ['procesos del sistema', 'Optimizar los procedimientos establecidos por el sistema de gestión de la calidad para el bienestar social.'],
    ['cumplirlo', '12. Cumplir los lineamientos establecidos en el Modelo Integrado de Planeación y Gestión.'],
    ['aplicarlo', 'Aplicar los métodos y procedimientos del sistema de calidad y control interno.'],
    ['conocerlo', 'Conocer y cumplir con las disposiciones del Modelo Integrado de Planeación y Gestión MIPG.'],
    ['llenar sus formatos', 'Diligenciar los formatos establecidos en el Modelo Integrado de Planeación y Gestión MIPG.'],
  ])('citar el sistema de calidad o cumplirlo, como cualquier empleo, no es el tema calidad (%s)', (_n, funcion) => {
    expect(temasDe(funcion)).not.toContain('calidad');
  });

  it.each([
    ['Participar en la implementación, documentación y mejoramiento continuo del Modelo Integrado de Planeación y Gestión.'],
    ['Realizar el seguimiento a MIPG a través de indicadores.'],
    ['Participar en el mantenimiento y mejora del sistema de gestión de la calidad de la dependencia.'],
  ])('trabajar en el sistema de calidad sí lo es: %s', (funcion) => {
    expect(temasDe(funcion)).toContain('calidad');
  });

  it.each([
    ['conceptos-tecnicos', 'Conceptuar según su competencia sobre el otorgamiento y seguimiento de derechos ambientales, imposición de obligaciones y sanciones para dar cumplimiento a las disposiciones legales vigentes.'],
    ['conceptos-tecnicos', 'Estudiar, evaluar y conceptuar técnicamente en lo relacionado con el uso y aprovechamiento de los recursos naturales.'],
    ['conceptos-tecnicos', 'Conceptuar desde su perfil, sobre los determinantes o asuntos ambientales en los planes de ordenamiento territorial.'],
    ['educacion-ambiental', 'Participar técnicamente en la implementación de las estrategias de la cultura ambiental con el fin propiciar la participación y organización de las comunidades en la gestión ambiental.'],
    ['educacion-ambiental', 'Promover la organización y participación de la comunidad en torno a proyectos que disminuyan el deterioro del medio ambiente.'],
    ['educacion-ambiental', 'Asesorar la formulación de proyectos ambientales escolares - PRAE en el departamento.'],
    ['educacion-ambiental', 'Participar y hacer seguimiento a la organización y desarrollo de las audiencias públicas que lleve a cabo la corporación.'],
    ['riesgo', 'Aportar criterios técnicos en planes relacionados con la atención y prevención de desastres producto los incendios forestales.'],
    ['riesgo', 'Efectuar los reportes necesarios para generar programas y proyectos en zonas de riesgo y amenazas naturales.'],
    ['riesgo', 'Identificar las zonas afectadas por fenómenos derivados de riesgos de origen natural.'],
    ['permisos', 'Realizar el control y seguimiento ambiental a actividades de uso, aprovechamiento y conservación del recurso flora.'],
  ])('faltaba el tema %s en «%s»', (tema, funcion) => {
    expect(temasDe(funcion)).toContain(tema);
  });

  it.each([
    ['conceptos-tecnicos', 'Conceptuar jurídicamente sobre los proyectos de actos administrativos relacionados con licencias ambientales.'],
    ['conceptos-tecnicos', 'Conceptuar sobre los aspectos legales ambientales que le sean asignados.'],
    ['conceptos-tecnicos', 'Estudiar, evaluar y conceptuar sobre las materias de competencia del área de gestión ambiental.'],
    ['conceptos-tecnicos', 'Conceptuar sobre los temas concernientes a la Dirección Territorial Centro.'],
    ['educacion-ambiental', 'Ejecutar las estrategias de comunicación trazadas desde la oficina de cultura ambiental.'],
    ['educacion-ambiental', 'Transcribir las actas de la audiencia pública de rendición de cuentas.'],
    ['educacion-ambiental', 'Participar en audiencias públicas para la adjudicación de procesos contractuales.'],
    ['riesgo', 'Conservar las especies de fauna silvestre en alguna categoría de amenaza.'],
  ])('no es %s: «%s»', (tema, funcion) => {
    expect(temasDe(funcion)).not.toContain(tema);
  });

  it('no importan las tildes, las mayúsculas ni los espacios', () => {
    const suave = 'Apoyar la gestión del riesgo de desastres y la educación ambiental.';
    const gritado = '3.APOYAR  LA GESTION\n DEL RIESGO   DE DESASTRES Y LA EDUCACION\r\nAMBIENTAL.';
    expect(temasDe(suave)).toEqual(['riesgo', 'educacion-ambiental']);
    expect(temasDe(gritado)).toEqual(temasDe(suave));
  });

  it('cuenta las funciones sin tema; «las demás que le sean asignadas» no entra en la cuenta', () => {
    const funciones = ['Archivar los documentos.', 'Conducir el vehículo.', '12. LAS DEMÁS QUE LE SEAN ASIGNADAS.'];
    expect(temasDelEmpleo({ proposito: 'Apoyar.', funciones })).toEqual({ temas: [], sinTema: 2, total: 2 });
  });

  it.each([
    ['10. DESEMPEÑAR LAS DEMÁS FUNCIONES ASIGNADAS POR LA AUTORIDAD COMPETENTE.', 0],
    ['Ejercer las demás funciones que le sean asignadas.', 0],
    ['Cumplir con las demás funciones asignadas por el jefe inmediato.', 0],
    ['Desarrollar las demás señaladas en la ley y los estatutos.', 0],
    ['Apoyar a las demás dependencias de la Corporación cuando estas lo requieran.', 1],
    ['Coordinar con las demás áreas misionales la aplicación de normas.', 1],
  ])('«las demás funciones» no cuenta aunque empiece con un verbo: %s', (funcion, total) => {
    expect(temasDelEmpleo({ proposito: '', funciones: [funcion] }).total).toBe(total);
  });

  it('un tema que solo está en el propósito también sale, sin funciones', () => {
    const r = temasDelEmpleo({ proposito: 'Ordenar las cuencas.', funciones: ['Archivar los documentos.'] });
    expect(r.temas).toEqual([{ tema: TEMAS_CAR.find((t) => t.id === 'cuencas'), enProposito: true, funciones: [] }]);
    expect(r.sinTema).toBe(1);
  });

  it.each([
    ['educacion-ambiental', 'base-comun', 'educacion-ambiental'],
    ['calidad', 'base-comun', 'calidad-y-mipg'],
    ['obras', 'territorio-ambiente', 'obras'],
  ])('el tema %s se practica en %s', (tema, componente, id) => {
    expect(TEMAS_CAR.find((t) => t.id === tema)?.eje).toEqual({ componente, id });
  });

  it('cada tema tiene id y nombre propios, y su eje existe y tiene al menos 3 preguntas', () => {
    expect(new Set(TEMAS_CAR.map((t) => t.id)).size).toBe(TEMAS_CAR.length);
    expect(new Set(TEMAS_CAR.map((t) => t.nombre)).size).toBe(TEMAS_CAR.length);
    const porComponente: Readonly<Record<string, readonly { id: string }[]>> = EJES_REFERENCIA.porComponente;
    for (const { id, eje } of TEMAS_CAR) {
      expect(porComponente[eje.componente].map((e) => e.id), id).toContain(eje.id);
      const dir = join(CAR, 'contenido', 'preguntas', eje.componente);
      const preguntas = readdirSync(dir).filter((f) =>
        (parse(readFileSync(join(dir, f), 'utf8')) as { ejes: string[] }).ejes.includes(eje.id)
      );
      expect(preguntas.length, id).toBeGreaterThanOrEqual(3);
    }
  });
});
