/**
 * Hechos del Proceso de Selección CAR 2026 leídos en fuente primaria. Cada uno lleva la cita textual corta con su
 * numeral o artículo y las ids de `contenido/fuentes/`. Lo que no se pudo confirmar queda `verificado: false` con una
 * `nota` que dice qué falta. Sin dependencias: lo leen las páginas, las islas y la calculadora del paquete.
 */

export interface Hecho<T> {
  valor: T;
  cita: string;
  fuentes: readonly string[];
  verificado: boolean;
  nota?: string;
}

/** Grupo de empleos según las pruebas que presenta (art. 16 de los acuerdos). */
export type GrupoEmpleo = 'con-experiencia' | 'sin-experiencia' | 'con-ejecucion';

export interface PruebaCar {
  id: 'funcional' | 'comportamental' | 'antecedentes' | 'ejecucion';
  nombre: string;
  caracter: 'eliminatoria' | 'clasificatoria';
  /** Peso porcentual sobre el total (0 a 100). */
  peso: number | null;
  /** Puntaje mínimo aprobatorio, en la escala de 0 a 100; null si la prueba no lo tiene. */
  minimo: number | null;
}

/** Puntajes máximos de la valoración de antecedentes por factor (Anexo 6.1). */
export interface MaximosAntecedentes {
  /** Profesional relacionada (nivel profesional) o relacionada (técnico y asistencial). */
  experienciaRelacionada: number;
  /** Profesional (nivel profesional) o laboral (técnico y asistencial). */
  experienciaOtra: number;
  educacionFormal: number;
  educacionInformal: number;
  etdhAcademica: number;
  etdhLaboral: number;
}

export interface GrupoExperiencia {
  grupo: 1 | 2 | 3 | 4;
  /** Meses de experiencia del requisito mínimo: desde y hasta (null = sin tope). */
  mesesDesde: number;
  mesesHasta: number | null;
  /** Días de experiencia adicional que se valoran como máximo. */
  diasMaximos: number;
}

/** Los 33 acuerdos de convocatoria, uno por corporación. */
const ACUERDOS = [
  'acuerdo-181-2026-corpoboyaca',
  'acuerdo-182-2026-corpocaldas',
  'acuerdo-183-2026-corpoguajira',
  'acuerdo-184-2026-corponor',
  'acuerdo-185-2026-car',
  'acuerdo-186-2026-corpochivor',
  'acuerdo-187-2026-corporinoquia',
  'acuerdo-188-2026-cra',
  'acuerdo-189-2026-corantioquia',
  'acuerdo-190-2026-cortolima',
  'acuerdo-191-2026-corpouraba',
  'acuerdo-192-2026-corpoamazonia',
  'acuerdo-193-2026-cda',
  'acuerdo-194-2026-crq',
  'acuerdo-195-2026-cormacarena',
  'acuerdo-196-2026-coralina',
  'acuerdo-197-2026-codechoco',
  'acuerdo-198-2026-cvc',
  'acuerdo-199-2026-csb',
  'acuerdo-200-2026-cormagdalena',
  'acuerdo-201-2026-corpamag',
  'acuerdo-202-2026-corpoguavio',
  'acuerdo-203-2026-corpocesar',
  'acuerdo-204-2026-crc',
  'acuerdo-205-2026-cardique',
  'acuerdo-206-2026-cas',
  'acuerdo-207-2026-carsucre',
  'acuerdo-208-2026-cam',
  'acuerdo-209-2026-carder',
  'acuerdo-210-2026-corponarino',
  'acuerdo-211-2026-cornare',
  'acuerdo-212-2026-cvs',
  'acuerdo-230-2026-cdmb',
] as const;

/** Los acuerdos cuyo art. 16 trae la tabla de empleos con prueba de ejecución. */
const ACUERDOS_CON_EJECUCION = [
  'acuerdo-182-2026-corpocaldas',
  'acuerdo-184-2026-corponor',
  'acuerdo-185-2026-car',
  'acuerdo-188-2026-cra',
  'acuerdo-191-2026-corpouraba',
  'acuerdo-194-2026-crq',
  'acuerdo-195-2026-cormacarena',
  'acuerdo-197-2026-codechoco',
  'acuerdo-198-2026-cvc',
  'acuerdo-199-2026-csb',
  'acuerdo-200-2026-cormagdalena',
  'acuerdo-203-2026-corpocesar',
  'acuerdo-205-2026-cardique',
  'acuerdo-207-2026-carsucre',
  'acuerdo-210-2026-corponarino',
] as const;

const FUNCIONAL = 'Prueba sobre Competencias Funcionales';
const COMPORTAMENTAL = 'Prueba sobre Competencias Comportamentales';
const ANTECEDENTES = 'Prueba de Valoración de Antecedentes';

type Maximos = Record<'profesional' | 'tecnicoAsistencial', MaximosAntecedentes>;

export interface HechosCar {
  procesos: Hecho<{ desde: number; hasta: number }>;
  corporaciones: Hecho<number>;
  inscripciones: Hecho<{ estado: 'aplazadas' | 'programadas' | 'abiertas' | 'cerradas'; texto: string }>;
  pruebasPorGrupo: Record<GrupoEmpleo, Hecho<readonly PruebaCar[]>>;
  inscripcionUnSoloEmpleo: Hecho<boolean>;
  opec: Hecho<{ empleos: number; vacantes: number }>;
  pruebasReservaDiscapacidad: Hecho<readonly PruebaCar[]>;
  escalaPruebas: Hecho<{ minimo: number; maximo: number; decimales: number }>;
  /** Por tipo de experiencia del requisito mínimo (6.1.1 relacionada; 6.1.2 profesional o laboral) y por nivel. */
  maximosAntecedentes: Hecho<{ relacionada: Maximos; profesionalOLaboral: Maximos }>;
  gruposExperiencia: Hecho<readonly GrupoExperiencia[]>;
  ejesTematicos: Hecho<{ publicados: boolean }>;
}

export const HECHOS_CAR: HechosCar = {
  procesos: {
    valor: { desde: 2884, hasta: 2916 },
    cita: 'Res. CNSC 10567 de 2026, art. 1: «Procesos de Selección Nos. 2884 a 2916».',
    fuentes: ['resolucion-10567-2026', ...ACUERDOS],
    verificado: true,
  },
  corporaciones: {
    valor: 33,
    cita: 'Res. CNSC 10567 de 2026, considerandos: «treinta y tres (33) Corporaciones Autónomas Regionales -CAR-».',
    fuentes: ['resolucion-10567-2026', 'micrositio-car-cnsc'],
    verificado: true,
  },
  inscripciones: {
    valor: {
      estado: 'aplazadas',
      texto:
        'La CNSC aplazó la etapa de adquisición de derechos de participación e inscripciones hasta que se levanten las medidas del Decreto Legislativo 1384 de 2026, vigentes hasta el 31 de diciembre de 2026.',
    },
    cita: 'Res. CNSC 10567 de 2026, art. 2: «Aplazar la etapa de "Adquisición de Derechos de Participación e Inscripciones"»; aviso del 16 de septiembre de 2026: «queda aplazada hasta tanto se levanten las medidas temporales».',
    fuentes: ['resolucion-10567-2026', 'avisos-car-cnsc'],
    verificado: true,
    nota: 'El aplazamiento cubre el numeral 2 del art. 3 de los acuerdos, que incluye el ascenso (2.1). Las fechas de ascenso del aviso del 8 de septiembre (21 de septiembre a 1 de octubre de 2026) son anteriores a la resolución. Al 2026-12-06 la CNSC no ha publicado fechas nuevas.',
  },
  inscripcionUnSoloEmpleo: {
    valor: true,
    cita: 'Anexo, 1.2.3: «únicamente podrá inscribirse para un (1) empleo en el presente proceso de selección».',
    fuentes: ['anexo-tecnico-car-2026', 'avisos-car-cnsc'],
    verificado: true,
    nota: 'En los empleos reservados para personas con discapacidad se puede optar por varios y decidir antes del cierre de esa modalidad (Anexo, 1.2.3).',
  },
  opec: {
    valor: { empleos: 1383, vacantes: 1832 },
    cita: 'Aviso de la CNSC del 8 de septiembre de 2026: «mil trescientos ochenta y tres (1.383) empleos y mil ochocientos treinta y dos (1.832) vacantes».',
    fuentes: ['avisos-car-cnsc', 'simo-opec-car-2026'],
    verificado: true,
    nota: 'SIMO devolvió 1.383 empleos el 2026-12-06; sus vacantes no se sumaron en esta lectura.',
  },
  pruebasPorGrupo: {
    'con-experiencia': {
      valor: [
        { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 60, minimo: 65 },
        { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 20, minimo: null },
        { id: 'antecedentes', nombre: ANTECEDENTES, caracter: 'clasificatoria', peso: 20, minimo: null },
      ],
      cita: 'Acuerdos 181 a 212 y 230, art. 16, tabla «Pruebas por aplicar en el proceso de selección en las modalidades de ascenso y abierto (sin reserva para personas con discapacidad)»: funcionales eliminatoria 60 % con 65.00; comportamentales 20 %; antecedentes 20 %.',
      fuentes: ACUERDOS,
      verificado: true,
    },
    'sin-experiencia': {
      valor: [
        { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 75, minimo: 65 },
        { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 25, minimo: null },
      ],
      cita: 'Art. 16, tabla de los empleos «que no requieren experiencia en su requisito mínimo»: funcionales eliminatoria 75 % con 65.00; comportamentales 25 %. Art. 19, parágrafo: la valoración de antecedentes no se aplica a estos empleos.',
      fuentes: ACUERDOS,
      verificado: true,
      nota: 'Los Acuerdos 189 (CORANTIOQUIA), 197 (CODECHOCÓ), 206 (CAS) y 230 (CDMB) no traen esta tabla porque no ofertan empleos sin experiencia; el 202 (CORPOGUAVIO) la recibe con el modificatorio 229. La tabla incluye las vacantes reservadas para personas con discapacidad de estos empleos.',
    },
    'con-ejecucion': {
      valor: [
        { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 30, minimo: 65 },
        { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 25, minimo: null },
        { id: 'ejecucion', nombre: 'Prueba de Ejecución', caracter: 'clasificatoria', peso: 45, minimo: null },
      ],
      cita: 'Art. 16, tabla de los empleos «que requieren prueba de ejecución»: funcionales eliminatoria 30 % con 65.00; comportamentales 25 %; ejecución 45 %. Anexo, 5: se aplica a los empleos de conductor o conductor mecánico, u otros cuyo propósito principal sea conducir vehículos.',
      fuentes: ACUERDOS_CON_EJECUCION,
      verificado: true,
      nota: 'Variantes con valoración de antecedentes (Anexo, 5, nota 1): CODECHOCÓ (Acuerdo 197) pondera funcionales 30, comportamentales 20, ejecución terrestre 15, ejecución fluvial 15 y antecedentes 20; la CVC (Acuerdo 198) suma una tabla con funcionales 30, comportamentales 20, ejecución terrestre 30 y antecedentes 20.',
    },
  },
  pruebasReservaDiscapacidad: {
    valor: [
      { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 60, minimo: 65 },
      { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 30, minimo: null },
      { id: 'antecedentes', nombre: `${ANTECEDENTES} (factor de educación)`, caracter: 'clasificatoria', peso: 10, minimo: null },
    ],
    cita: 'Art. 16, tabla de las vacantes reservadas para personas con discapacidad: funcionales 60 % con 65.00; comportamentales 30 %; antecedentes (factor de educación) 10 %. Anexo, 6.3: «Se elimina la puntuación otorgada al componente de Experiencia».',
    fuentes: ['anexo-tecnico-car-2026', ...ACUERDOS],
    verificado: true,
    nota: 'Vale para las vacantes reservadas de empleos que exigen experiencia. Las reservadas de empleos sin experiencia van con la tabla de su grupo (75 % y 25 %).',
  },
  escalaPruebas: {
    valor: { minimo: 0, maximo: 100, decimales: 2 },
    cita: 'Anexo, 5: «Todas estas pruebas se van a calificar en una escala de cero (0) a cien (100) puntos, con una parte entera y dos (2) decimales truncados».',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
  },
  maximosAntecedentes: {
    valor: {
      relacionada: {
        profesional: { experienciaRelacionada: 40, experienciaOtra: 15, educacionFormal: 25, educacionInformal: 5, etdhAcademica: 10, etdhLaboral: 5 },
        tecnicoAsistencial: { experienciaRelacionada: 40, experienciaOtra: 10, educacionFormal: 20, educacionInformal: 5, etdhAcademica: 5, etdhLaboral: 20 },
      },
      profesionalOLaboral: {
        profesional: { experienciaRelacionada: 15, experienciaOtra: 40, educacionFormal: 25, educacionInformal: 5, etdhAcademica: 10, etdhLaboral: 5 },
        tecnicoAsistencial: { experienciaRelacionada: 10, experienciaOtra: 40, educacionFormal: 20, educacionInformal: 5, etdhAcademica: 5, etdhLaboral: 20 },
      },
    },
    cita: 'Anexo, 6.1.1 (requisito mínimo de experiencia profesional relacionada o relacionada) y 6.1.2 (experiencia profesional o laboral): «Puntaje Máximo» por factor, con total 100.',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
    nota: 'En 6.1.2 la tabla de los niveles técnico y asistencial rotula la primera columna «Experiencia Profesional Relacionada»; el 6.5.2, literal b, la llama experiencia relacionada, de 0 a 10 puntos.',
  },
  gruposExperiencia: {
    valor: [
      { grupo: 1, mesesDesde: 0, mesesHasta: 12, diasMaximos: 360 },
      { grupo: 2, mesesDesde: 13, mesesHasta: 24, diasMaximos: 720 },
      { grupo: 3, mesesDesde: 25, mesesHasta: 36, diasMaximos: 1080 },
      { grupo: 4, mesesDesde: 37, mesesHasta: null, diasMaximos: 1440 },
    ],
    cita: 'Anexo, 6.5: «cuatro grupos de empleos conformados a partir de la cantidad de experiencia exigida en el requisito mínimo»; puntaje = total de días certificados × (máximo del factor / días del grupo).',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
    nota: 'El grupo se fija con el requisito mínimo del empleo y no con sus alternativas (Anexo, 6.5).',
  },
  ejesTematicos: {
    valor: { publicados: false },
    cita: 'Anexo, 5.1: los citados «deben revisar la(s) Guía(s) de orientación para la presentación de estas».',
    fuentes: ['anexo-tecnico-car-2026', 'micrositio-car-cnsc', 'simo-opec-car-2026'],
    verificado: false,
    nota: 'Al 2026-12-06 ni el Anexo, ni los acuerdos, ni la OPEC de SIMO, ni la sección Guías del micrositio publican ejes temáticos por empleo. El Anexo (5.1) anuncia una Guía de orientación para los citados a pruebas, que aún no se publica.',
  },
};
