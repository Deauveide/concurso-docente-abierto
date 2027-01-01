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

/** Los títulos de educación formal que puntúan en el nivel profesional (Anexo, 6.2 y 6.4). */
export type TituloProfesional = 'doctorado' | 'maestria' | 'especializacion' | 'profesional';
/** Los títulos de educación formal que puntúan en los niveles técnico y asistencial (Anexo, 6.2 y 6.4). */
export type TituloTecnico = 'tecnologica' | 'tecnica-profesional' | 'especializacion-tecnologica' | 'especializacion-tecnica-profesional';

/** Un escalón de una tabla de puntajes: desde cuántas horas o certificados se obtienen cuántos puntos. */
export interface Escalon {
  desde: number;
  puntos: number;
}

/** Los puntajes de la educación de un nivel. Los topes de cada factor están en los máximos (6.1 o 6.3.1). */
export interface TablaEducacion<T extends string> {
  titulos: Readonly<Record<T, number>>;
  /** Por horas certificadas de educación informal. */
  informal: readonly Escalon[];
  /** Por certificados de conocimientos académicos (ETDH, formación académica). */
  etdhAcademica: readonly Escalon[];
  /** Por certificados de técnico laboral por competencias (ETDH, formación laboral). */
  etdhLaboral: readonly Escalon[];
}

export interface TablasEducacion {
  profesional: TablaEducacion<TituloProfesional>;
  tecnicoAsistencial: TablaEducacion<TituloTecnico>;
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

/**
 * Los 14 acuerdos cuyo art. 16 trae la tabla 30/25/45 de los empleos con prueba de ejecución. CODECHOCÓ (197) no está:
 * su única tabla de ejecución es la variante con antecedentes (ver `variantesEjecucion`).
 */
const ACUERDOS_CON_EJECUCION = [
  'acuerdo-182-2026-corpocaldas',
  'acuerdo-184-2026-corponor',
  'acuerdo-185-2026-car',
  'acuerdo-188-2026-cra',
  'acuerdo-191-2026-corpouraba',
  'acuerdo-194-2026-crq',
  'acuerdo-195-2026-cormacarena',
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

/** Las franjas de horas de educación informal del Anexo (6.2 y 6.4): 16-31, 32-47, …, 144-159 y 160 o más. */
const HORAS_INFORMAL = [16, 32, 48, 64, 80, 96, 112, 128, 144, 160] as const;

/** Los escalones de educación informal con los puntajes de cada franja, en el orden de `HORAS_INFORMAL`. */
function porHoras(puntos: readonly number[]): Escalon[] {
  if (puntos.length !== HORAS_INFORMAL.length) throw new Error('porHoras: se esperaba un puntaje por franja de horas.');
  return HORAS_INFORMAL.map((desde, i) => ({ desde, puntos: puntos[i] }));
}

/** Una tabla de pruebas propia de un acuerdo, con los empleos a los que se aplica. */
export interface TablaPruebasAcuerdo {
  /** Tabla del art. 16 del acuerdo, p. ej. «Tabla No. 11». */
  tabla: string;
  /** A qué empleos se aplica, según el art. 8 del acuerdo. */
  empleos: string;
  pruebas: readonly PruebaCar[];
}

/** Empleos y vacantes de una modalidad o grupo del art. 8. */
export interface Cupo {
  empleos: number;
  vacantes: number;
}

export interface OpecCorporacion {
  total: Cupo;
  ascenso: Cupo;
  /** Incluye los reservados para personas con discapacidad y los que no requieren experiencia. */
  abierto: Cupo;
  reservaDiscapacidad: { abierto: Cupo; ascenso: Cupo };
  sinExperiencia: { abierto: Cupo; ascenso: Cupo };
}

/** Lo que el sitio sabe de una corporación, verificado contra su acuerdo y sus modificatorios. */
export interface HechosCorporacion {
  proceso: Hecho<number>;
  pruebasGeneral: Hecho<readonly PruebaCar[]>;
  pruebasSinExperiencia: Hecho<readonly PruebaCar[]>;
  pruebasEjecucion: Hecho<TablaPruebasAcuerdo>;
  pruebasEjecucionConAntecedentes: Hecho<TablaPruebasAcuerdo>;
  pruebasReservaDiscapacidad: Hecho<readonly PruebaCar[]>;
  /** La OPEC vigente del art. 8, tal como la deja el modificatorio. */
  opec: Hecho<OpecCorporacion>;
  /** Qué cambió el modificatorio: el art. 8, de estas cifras a las de `opec`. */
  modificatorio: Hecho<{ numero: number; articulos: readonly number[]; antes: { total: Cupo; ascenso: Cupo; abierto: Cupo; sinExperiencia: { abierto: Cupo; ascenso: Cupo } } }>;
}

export interface HechosCar {
  procesos: Hecho<{ desde: number; hasta: number }>;
  corporaciones: Hecho<number>;
  /** `consultadoEn` (AAAA-MM-DD) es la fecha en que se revisaron los avisos de la CNSC: se muestra junto al estado. */
  inscripciones: Hecho<{ estado: 'aplazadas' | 'programadas' | 'abiertas' | 'cerradas'; texto: string; consultadoEn: string }>;
  pruebasPorGrupo: Record<GrupoEmpleo, Hecho<readonly PruebaCar[]>>;
  inscripcionUnSoloEmpleo: Hecho<boolean>;
  opec: Hecho<{ empleos: number; vacantes: number }>;
  pruebasReservaDiscapacidad: Hecho<readonly PruebaCar[]>;
  escalaPruebas: Hecho<{ minimo: number; maximo: number; decimales: number }>;
  /** Por tipo de experiencia del requisito mínimo (6.1.1 relacionada; 6.1.2 profesional o laboral) y por nivel. */
  maximosAntecedentes: Hecho<{ relacionada: Maximos; profesionalOLaboral: Maximos }>;
  gruposExperiencia: Hecho<readonly GrupoExperiencia[]>;
  /** Puntajes de la educación por nivel (Anexo, 6.2); los topes son los de `maximosAntecedentes`. */
  puntajesEducacion: Hecho<TablasEducacion>;
  /**
   * Vacantes reservadas para personas con discapacidad de empleos con experiencia: la experiencia no puntúa (6.3);
   * máximos de la educación (6.3.1) y sus puntajes por nivel (6.4).
   */
  antecedentesReserva: Hecho<
    { maximos: { educacionFormal: number; educacionInformal: number; etdhAcademica: number; etdhLaboral: number } } & TablasEducacion
  >;
  ejesTematicos: Hecho<{ publicados: boolean }>;
  /** Tablas de ejecución con valoración de antecedentes (Anexo, 5, nota 1), por acuerdo. */
  variantesEjecucion: Record<'codechoco' | 'cvc', Hecho<TablaPruebasAcuerdo>>;
  /** Derechos de participación por nivel, en salarios mínimos diarios legales vigentes (art. 6 de los acuerdos). */
  derechosParticipacion: Hecho<{ profesionalSmdlv: number; tecnicoAsistencialSmdlv: number }>;
  /** Con el mismo pago se puede cambiar de empleo hasta antes de los últimos días calendario de inscripciones (Anexo, 1.2.6). */
  cambioDeEmpleo: Hecho<{ diasCalendarioFinales: number }>;
  /** Cómo se cargan los documentos en SIMO (Anexo, 1.2.1). */
  documentosSimo: Hecho<{ tamanoMaximoMb: number; dpiDesde: number; dpiHasta: number }>;
  /** Plazos para reclamar, en días hábiles (Anexo, 2, 4.4, 5.4 y 7.1). */
  reclamaciones: Hecho<{
    certificadoDiscapacidad: number;
    vrm: number;
    pruebasEscritas: number;
    completarTrasAcceso: number;
    antecedentes: number;
  }>;
  /** Educación informal que cuenta en la valoración de antecedentes (Anexo, 4.2, literal g, y 6.2). */
  educacionInformal: Hecho<{ aniosAtras: number; horasMinimas: number }>;
  /** Educación formal no terminada que cuenta en los niveles técnico y asistencial (Anexo, 6.2). */
  educacionFormalNoFinalizada: Hecho<{ aniosAtras: number }>;
  /** Tiempos del día de las pruebas escritas (Anexo, 5, notas 2 y 3). */
  tiemposPrueba: Hecho<{ ingresoTardeMinutos: number; adicionalDiscapacidadMinutos: number }>;
  /** Experiencia con jornada inferior a la diaria (Anexo, 6.5). */
  jornadaParcial: Hecho<{ horasDiarias: number; horasSemanalesMaximas: number }>;
  /** Plazo para pedir exclusiones de una lista de elegibles y vigencia de la lista (arts. 26 y 33 de los acuerdos). */
  listasElegibles: Hecho<{ diasExclusion: number; vigenciaAnios: number }>;
  /** Las corporaciones verificadas una a una; la CVC es la prioritaria. */
  porCorporacion: { cvc: HechosCorporacion };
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
        'La CNSC aplazó las inscripciones hasta que se levanten las medidas temporales del Decreto Legislativo 1384 de 2026. Su aviso del 16 de septiembre de 2026 extendía ese decreto hasta el 31 de diciembre de 2026. Esa fecha ya pasó y la CNSC no ha publicado cuándo se reanudan: puede anunciarlo en cualquier momento.',
      consultadoEn: '2027-01-01',
    },
    cita: 'Res. CNSC 10567 de 2026, art. 2: «Aplazar la etapa de "Adquisición de Derechos de Participación e Inscripciones"»; aviso del 16 de septiembre de 2026: «queda aplazada hasta tanto se levanten las medidas temporales».',
    fuentes: ['resolucion-10567-2026', 'avisos-car-cnsc'],
    verificado: true,
    nota: 'El aplazamiento cubre el numeral 2 del art. 3 de los acuerdos, que incluye el ascenso (2.1). Las fechas de ascenso del aviso del 8 de septiembre (21 de septiembre a 1 de octubre de 2026) son anteriores a la resolución. Al 2027-01-01 la CNSC no ha publicado fechas nuevas: el último aviso de la sección Avisos informativos sigue siendo el del 16 de septiembre de 2026.',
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
      cita: 'Art. 16 de 14 acuerdos, tabla de los empleos «que requieren prueba de ejecución»: funcionales eliminatoria 30 % con 65.00; comportamentales 25 %; ejecución 45 %. Anexo, 5: se aplica a los empleos de conductor o conductor mecánico, u otros cuyo propósito principal sea conducir vehículos.',
      fuentes: ACUERDOS_CON_EJECUCION,
      verificado: true,
      nota: 'No aplica en CODECHOCÓ (Acuerdo 197): su única tabla de ejecución es la variante con antecedentes. La CVC (Acuerdo 198) tiene las dos tablas: esta para sus conductores mecánicos y la variante para su técnico administrativo. Las variantes están en variantesEjecucion.',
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
  puntajesEducacion: {
    valor: {
      profesional: {
        titulos: { doctorado: 25, maestria: 20, especializacion: 10, profesional: 15 },
        informal: porHoras([0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]),
        etdhAcademica: [
          { desde: 1, puntos: 5 },
          { desde: 2, puntos: 10 },
        ],
        etdhLaboral: [{ desde: 1, puntos: 5 }],
      },
      tecnicoAsistencial: {
        titulos: { tecnologica: 20, 'tecnica-profesional': 15, 'especializacion-tecnologica': 10, 'especializacion-tecnica-profesional': 5 },
        informal: porHoras([0.5, 1, 1.5, 2, 2.5, 3, 3.5, 4, 4.5, 5]),
        etdhAcademica: [{ desde: 1, puntos: 5 }],
        etdhLaboral: [
          { desde: 1, puntos: 10 },
          { desde: 2, puntos: 20 },
        ],
      },
    },
    cita: 'Anexo, 6.2: nivel profesional, «Doctorado 25», «Maestría 20», «Especialización 10», «Profesional 15», «La suma de los puntajes parciales no puede exceder 25 puntos»; informal de «16-31 0,5» a «160 o más 5,0»; formación académica «1 5» y «2 o más 10»; formación laboral «1 o más 5». Técnico y asistencial: tecnológica 20, técnica profesional 15, especialización tecnológica 10, especialización técnica profesional 5, sin exceder 20; la misma tabla informal; formación académica «1 o más 5»; formación laboral «1 10» y «2 o más 20».',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
    nota: 'Solo cuenta la educación adicional al requisito mínimo y relacionada con las funciones del empleo. En técnico y asistencial también puntúa la educación formal no finalizada, por semestre aprobado (ver `educacionFormalNoFinalizada`).',
  },
  antecedentesReserva: {
    valor: {
      maximos: { educacionFormal: 25, educacionInformal: 35, etdhAcademica: 20, etdhLaboral: 20 },
      profesional: {
        titulos: { doctorado: 25, maestria: 20, especializacion: 15, profesional: 10 },
        informal: porHoras([3.5, 7, 10.5, 14, 17.5, 21, 24.5, 28, 31.5, 35]),
        etdhAcademica: [
          { desde: 1, puntos: 10 },
          { desde: 2, puntos: 20 },
        ],
        etdhLaboral: [{ desde: 1, puntos: 20 }],
      },
      tecnicoAsistencial: {
        titulos: { tecnologica: 25, 'tecnica-profesional': 20, 'especializacion-tecnologica': 15, 'especializacion-tecnica-profesional': 10 },
        informal: porHoras([3.5, 7, 10.5, 14, 17.5, 21, 24.5, 28, 31.5, 35]),
        etdhAcademica: [{ desde: 1, puntos: 20 }],
        etdhLaboral: [
          { desde: 1, puntos: 10 },
          { desde: 2, puntos: 20 },
        ],
      },
    },
    cita: 'Anexo, 6.3: «Se elimina la puntuación otorgada al componente de Experiencia»; 6.3.1, para empleos con requisito de experiencia: formal 25, informal 35, formación académica 20 y formación laboral 20, total 100. 6.4, profesional: doctorado 25, maestría 20, especialización 15, profesional 10; académica «1 10» y «2 o más 20»; laboral «1 o más 20». Técnico y asistencial: tecnológica 25, técnica profesional 20, especialización tecnológica 15, especialización técnica profesional 10; académica «1 o más 20»; laboral «1 10» y «2 o más 20». Informal de «16-31 3,5» a «160 o más 35,0».',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
    nota: 'Las vacantes reservadas de empleos que no requieren experiencia no tienen valoración de antecedentes: van con la tabla de su grupo (art. 16 de los acuerdos).',
  },
  ejesTematicos: {
    valor: { publicados: false },
    cita: 'Anexo, 5.1: los citados «deben revisar la(s) Guía(s) de orientación para la presentación de estas».',
    fuentes: ['anexo-tecnico-car-2026', 'micrositio-car-cnsc', 'simo-opec-car-2026'],
    verificado: false,
    nota: 'Al 2026-12-06 ni el Anexo, ni los acuerdos, ni la OPEC de SIMO, ni la sección Guías del micrositio publican ejes temáticos por empleo. El Anexo (5.1) anuncia una Guía de orientación para los citados a pruebas, que aún no se publica.',
  },
  variantesEjecucion: {
    codechoco: {
      valor: {
        tabla: 'Tabla No. 8',
        empleos: 'Técnico Operativo – Lancha y Automóvil (1 empleo en ascenso y 1 en abierto; art. 8, Tabla No. 5)',
        pruebas: [
          { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 30, minimo: 65 },
          { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 20, minimo: null },
          { id: 'ejecucion', nombre: 'Prueba de Ejecución (Terrestre)', caracter: 'clasificatoria', peso: 15, minimo: null },
          { id: 'ejecucion', nombre: 'Prueba de Ejecución (Fluvial)', caracter: 'clasificatoria', peso: 15, minimo: null },
          { id: 'antecedentes', nombre: ANTECEDENTES, caracter: 'clasificatoria', peso: 20, minimo: null },
        ],
      },
      cita: 'Acuerdo 197, art. 16, Tabla No. 8 (pp. 19-20), «empleos que requieren prueba de ejecución y valoración de antecedentes»: funcionales eliminatoria 30 % con 65.00; comportamentales 20 %; ejecución terrestre 15 %; ejecución fluvial 15 %; antecedentes 20 %.',
      fuentes: ['acuerdo-197-2026-codechoco', 'anexo-tecnico-car-2026'],
      verificado: true,
      nota: 'Es la única tabla de ejecución de CODECHOCÓ: el 30/25/45 no aplica allí. El art. 16 del Acuerdo 197 tampoco trae tabla de empleos sin experiencia.',
    },
    cvc: {
      valor: {
        tabla: 'Tabla No. 11',
        empleos: 'Técnico Administrativo – Automóvil (1 empleo y 1 vacante en abierto; art. 8, Tabla No. 7)',
        pruebas: [
          { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 30, minimo: 65 },
          { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 20, minimo: null },
          { id: 'ejecucion', nombre: 'Prueba de Ejecución terrestre', caracter: 'clasificatoria', peso: 30, minimo: null },
          { id: 'antecedentes', nombre: ANTECEDENTES, caracter: 'clasificatoria', peso: 20, minimo: null },
        ],
      },
      cita: 'Acuerdo 198, art. 16, Tabla No. 11 (p. 18), «modalidad de abierto de empleos que requieren prueba de ejecución y valoración de antecedentes»: funcionales eliminatoria 30 % con 65.00; comportamentales 20 %; ejecución terrestre 30 %; antecedentes 20 %.',
      fuentes: ['acuerdo-198-2026-cvc', 'modificatorio-219-2026-cvc', 'anexo-tecnico-car-2026'],
      verificado: true,
      nota: 'La CVC tiene además la tabla general de ejecución 30/25/45 (Tabla No. 10) para sus conductores mecánicos. El modificatorio 219 deja igual la Tabla No. 7 del art. 8.',
    },
  },
  derechosParticipacion: {
    valor: { profesionalSmdlv: 1.5, tecnicoAsistencialSmdlv: 1 },
    cita: 'Acuerdos 181 a 212 y 230, art. 6, numeral 1: «Para el Nivel Profesional: Un salario y medio mínimo diario legal vigente (1.5 SMDLV)»; «Para los Niveles Técnico y Asistencial: Un salario mínimo diario legal vigente (1 SMDLV)». Parágrafo 1: quienes se inscriben en un empleo reservado para personas con discapacidad están exentos.',
    fuentes: ACUERDOS,
    verificado: true,
    nota: 'El aviso del 8 de septiembre de 2026 los liquidó para 2026, antes del aplazamiento: $87.550 (profesional) y $58.400 (técnico y asistencial).',
  },
  cambioDeEmpleo: {
    valor: { diasCalendarioFinales: 6 },
    cita: 'Anexo, 1.2.6: con el pago hecho se puede cambiar de empleo «hasta antes de los últimos seis (6) días calendario de la Etapa de Inscripciones, siempre y cuando no haya formalizado su inscripción».',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
  },
  documentosSimo: {
    valor: { tamanoMaximoMb: 2, dpiDesde: 300, dpiHasta: 600 },
    cita: 'Anexo, 1.2.1: «Cada uno de los documentos cargados en SIMO no debe exceder de 2 MB de tamaño, debe estar en formato PDF y ser legible, con una resolución entre 300 y 600 dpi».',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
  },
  reclamaciones: {
    valor: { certificadoDiscapacidad: 2, vrm: 2, pruebasEscritas: 5, completarTrasAcceso: 2, antecedentes: 5 },
    cita: 'Anexo, 2: certificado de discapacidad, «durante los dos (2) días hábiles siguientes» por la Ventanilla Única; 4.4: VRM, «dentro de los dos (2) días hábiles siguientes»; 5.4: pruebas escritas y de ejecución, «dentro de los cinco (5) días hábiles siguientes», y «dos (2) días hábiles» para completar después del acceso; 7.1: antecedentes, «dentro de los cinco (5) días hábiles siguientes».',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
  },
  educacionInformal: {
    valor: { aniosAtras: 10, horasMinimas: 16 },
    cita: 'Anexo, 4.2, literal g: «solamente se van a tener en cuenta los realizados en los últimos diez (10) años, contados hasta la fecha del cierre de inscripciones, cuya duración sea de mínimo (16) horas»; 6.2: la tabla empieza en 16 horas.',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
  },
  educacionFormalNoFinalizada: {
    valor: { aniosAtras: 5 },
    cita: 'Anexo, 6.2: en los niveles técnico y asistencial «se valorará también la Educación Formal No Finalizada relacionada con las funciones del empleo a proveer, aprobada en los últimos cinco (5) años, contados hasta la fecha de cierre de la Etapa de Inscripciones».',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
  },
  tiemposPrueba: {
    valor: { ingresoTardeMinutos: 30, adicionalDiscapacidadMinutos: 30 },
    cita: 'Anexo, 5, nota 2: quien llegue tarde «solamente podrá ingresar al sitio de aplicación durante los primeros treinta (30) minutos»; nota 3: quienes acrediten una discapacidad «podrán solicitar un tiempo adicional de hasta 30 minutos para presentar la prueba».',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
    nota: 'El tiempo adicional exige cargar el certificado de discapacidad al inscribirse; la CNSC verifica la necesidad del ajuste en cada caso.',
  },
  jornadaParcial: {
    valor: { horasDiarias: 8, horasSemanalesMaximas: 44 },
    cita: 'Anexo, 6.5: «cuando las certificaciones indiquen una jornada laboral inferior a ocho (8) horas diarias, el tiempo de experiencia se establecerá sumando las horas trabajadas y dividiendo el resultado por ocho (8)», sin que exceda las 44 horas semanales.',
    fuentes: ['anexo-tecnico-car-2026'],
    verificado: true,
  },
  listasElegibles: {
    valor: { diasExclusion: 5, vigenciaAnios: 2 },
    cita: 'Acuerdos 181 a 212 y 230, art. 26: la Comisión de Personal puede pedir exclusiones «dentro de los cinco (5) días siguientes a la publicación de una Lista de Elegibles»; art. 33: la lista «tendrá vigencia de dos (2) años contados a partir de la fecha en la que todas las posiciones que la componen adquieran firmeza».',
    fuentes: ACUERDOS,
    verificado: true,
  },
  porCorporacion: {
    cvc: {
      proceso: {
        valor: 2909,
        cita: 'Acuerdo 198, art. 1: «Proceso de Selección 2909 – Corporaciones Autonomas Regionales -CAR-».',
        fuentes: ['acuerdo-198-2026-cvc'],
        verificado: true,
      },
      pruebasGeneral: {
        valor: [
          { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 60, minimo: 65 },
          { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 20, minimo: null },
          { id: 'antecedentes', nombre: ANTECEDENTES, caracter: 'clasificatoria', peso: 20, minimo: null },
        ],
        cita: 'Acuerdo 198, art. 16, Tabla No. 8 (pp. 17-18), «modalidades de ascenso y abierto (sin reserva para personas con discapacidad)»: funcionales eliminatoria 60 % con 65.00; comportamentales 20 %; antecedentes 20 %.',
        fuentes: ['acuerdo-198-2026-cvc'],
        verificado: true,
      },
      pruebasSinExperiencia: {
        valor: [
          { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 75, minimo: 65 },
          { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 25, minimo: null },
        ],
        cita: 'Acuerdo 198, art. 16, Tabla No. 9 (p. 18), «modalidades de ascenso y abierto, para los empleos que no requieren experiencia en su requisito mínimo (incluidas las vacantes reservadas para personas con discapacidad en dichas modalidades)»: funcionales eliminatoria 75 % con 65.00; comportamentales 25 %.',
        fuentes: ['acuerdo-198-2026-cvc'],
        verificado: true,
      },
      pruebasEjecucion: {
        valor: {
          tabla: 'Tabla No. 10',
          empleos: 'Conductor Mecánico – Automóvil (1 empleo, 1 vacante) y Conductor Mecánico – Lancha (1 empleo, 6 vacantes), en abierto (art. 8, Tabla No. 6)',
          pruebas: [
            { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 30, minimo: 65 },
            { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 25, minimo: null },
            { id: 'ejecucion', nombre: 'Prueba de Ejecución', caracter: 'clasificatoria', peso: 45, minimo: null },
          ],
        },
        cita: 'Acuerdo 198, art. 16, Tabla No. 10 (p. 18), «modalidad de abierto, para los empleos que requieren prueba de ejecución»: funcionales eliminatoria 30 % con 65.00; comportamentales 25 %; ejecución 45 %.',
        fuentes: ['acuerdo-198-2026-cvc', 'modificatorio-219-2026-cvc'],
        verificado: true,
      },
      pruebasEjecucionConAntecedentes: {
        valor: {
          tabla: 'Tabla No. 11',
          empleos: 'Técnico Administrativo – Automóvil (1 empleo y 1 vacante en abierto; art. 8, Tabla No. 7)',
          pruebas: [
            { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 30, minimo: 65 },
            { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 20, minimo: null },
            { id: 'ejecucion', nombre: 'Prueba de Ejecución terrestre', caracter: 'clasificatoria', peso: 30, minimo: null },
            { id: 'antecedentes', nombre: ANTECEDENTES, caracter: 'clasificatoria', peso: 20, minimo: null },
          ],
        },
        cita: 'Acuerdo 198, art. 16, Tabla No. 11 (p. 18): funcionales eliminatoria 30 % con 65.00; comportamentales 20 %; ejecución terrestre 30 %; antecedentes 20 %.',
        fuentes: ['acuerdo-198-2026-cvc', 'modificatorio-219-2026-cvc'],
        verificado: true,
      },
      pruebasReservaDiscapacidad: {
        valor: [
          { id: 'funcional', nombre: FUNCIONAL, caracter: 'eliminatoria', peso: 60, minimo: 65 },
          { id: 'comportamental', nombre: COMPORTAMENTAL, caracter: 'clasificatoria', peso: 30, minimo: null },
          { id: 'antecedentes', nombre: `${ANTECEDENTES} (factor de educación)`, caracter: 'clasificatoria', peso: 10, minimo: null },
        ],
        cita: 'Acuerdo 198, art. 16, Tabla No. 12 (p. 18), «modalidades de abierto y ascenso de las vacantes reservadas para personas con discapacidad»: funcionales eliminatoria 60 % con 65.00; comportamentales 30 %; antecedentes (factor de educación) 10 %.',
        fuentes: ['acuerdo-198-2026-cvc'],
        verificado: true,
      },
      opec: {
        valor: {
          total: { empleos: 100, vacantes: 173 },
          ascenso: { empleos: 43, vacantes: 51 },
          abierto: { empleos: 57, vacantes: 122 },
          reservaDiscapacidad: { abierto: { empleos: 7, vacantes: 9 }, ascenso: { empleos: 4, vacantes: 4 } },
          sinExperiencia: { abierto: { empleos: 11, vacantes: 32 }, ascenso: { empleos: 3, vacantes: 6 } },
        },
        cita: 'Modificatorio 219, art. 1, que sustituye el art. 8 del Acuerdo 198: Tabla No. 1, «Total General 100 173»; Tabla No. 2 (ascenso), 43 y 51; Tabla No. 3 (abierto), 57 y 122; Tabla No. 4 (reserva), 7 y 9 en abierto, 4 y 4 en ascenso; Tabla No. 5 (sin experiencia), 11 y 32 en abierto, 3 y 6 en ascenso.',
        fuentes: ['modificatorio-219-2026-cvc'],
        verificado: true,
      },
      modificatorio: {
        valor: {
          numero: 219,
          articulos: [8],
          antes: {
            total: { empleos: 96, vacantes: 164 },
            ascenso: { empleos: 42, vacantes: 49 },
            abierto: { empleos: 54, vacantes: 115 },
            sinExperiencia: { abierto: { empleos: 10, vacantes: 29 }, ascenso: { empleos: 3, vacantes: 6 } },
          },
        },
        cita: 'Modificatorio 219 del 4 de septiembre de 2026, art. 1: «Modificar el artículo 8 del Acuerdo CNSC No. 198»; art. 2: los demás artículos «quedarán incólumes y vigentes». Cifras anteriores: Acuerdo 198, art. 8, Tablas No. 1, 2, 3 y 5 (pp. 13-14).',
        fuentes: ['modificatorio-219-2026-cvc', 'acuerdo-198-2026-cvc'],
        verificado: true,
        nota: 'Suma 4 empleos y 9 vacantes: 1 empleo y 2 vacantes en ascenso (nivel profesional) y 3 empleos y 7 vacantes en abierto, de los que 1 empleo y 3 vacantes son sin experiencia. Las tablas de reserva (No. 4) y de ejecución (No. 6 y 7) no cambian. El art. 16 sigue igual.',
      },
    },
  },
};
