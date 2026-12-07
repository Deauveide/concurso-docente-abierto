import { truncar2 } from '@motor/lib/numeros';
import { clave } from '../../../scripts/opec-car/leer-requisito.mjs';
import {
  HECHOS_CAR,
  type Escalon,
  type GrupoExperiencia,
  type Hecho,
  type HechosCar,
  type HechosCorporacion,
  type TablaEducacion,
  type TablaPruebasAcuerdo,
  type TituloProfesional,
  type TituloTecnico,
} from '../hechos';
import type { RutaNbc } from './buscador';
import { pesoDe } from './hechos-vista';
import { slugCorporacion, type EmpleoIndice, type TipoExperiencia } from './opec';

/**
 * La valoración de antecedentes del concurso CAR (Anexo, 6), atada a un empleo de la OPEC. Sigue el patrón de la
 * calculadora docente sin importar de su paquete: las reglas salen de `HECHOS_CAR`, cada valor con su cita.
 */

export type NivelCar = 'asesor' | 'profesional' | 'tecnico' | 'asistencial';
export type TituloCar = TituloProfesional | TituloTecnico;

/** Lo que el cálculo necesita de un empleo: siempre el requisito principal (Anexo, 6: las alternativas solo valen en la VRM). */
export interface EmpleoParaCalculo {
  opec: number;
  /** La sigla de la corporación (`slugCorporacion`): elige sus tablas y su acuerdo. */
  corporacion: string;
  nivel: NivelCar;
  tipoExperiencia: TipoExperiencia | null;
  experienciaMeses: number | null;
  reservaDiscapacidad: boolean;
  /** `null` cuando ni la OPEC ni el acuerdo permiten saberlo con certeza. */
  pruebaEjecucion: boolean | null;
  /** La persona llegó al empleo por una alternativa y no por el requisito principal. */
  coincidePorAlternativa: boolean;
}

/** Lo que la persona escribe: títulos y días adicionales al requisito mínimo; la interfaz le muestra ese mínimo. */
export interface PerfilCar {
  titulos: TituloCar[];
  horasEducacionInformal: number;
  certificadosFormacionAcademica: number;
  certificadosFormacionLaboral: number;
  diasAdicionales: { profesionalRelacionada: number; profesional: number; relacionada: number; laboral: number };
}

export interface FactorCar {
  factor: string;
  puntos: number;
  tope: number;
  cita: string;
}

/** Un cálculo completo con una tabla de máximos: 6.1.1, 6.1.2 o, en las vacantes reservadas, 6.3.1. */
export interface EscenarioCar {
  tabla: '6.1.1' | '6.1.2' | '6.3.1';
  total: number;
  desglose: FactorCar[];
}

export type ResultadoCar =
  | { aplica: false; motivo: string }
  | {
      aplica: true;
      total: number;
      desglose: FactorCar[];
      provisional: boolean;
      avisos: string[];
      tabla: EscenarioCar['tabla'];
      /**
       * Cuando el requisito admite dos tipos de experiencia («relacionada O laboral»), el Anexo no precisa qué tabla
       * de máximos aplica: `total` y `desglose` van con la 6.1.1 y `alterno` con la 6.1.2. Si no, `null`.
       */
      alterno: EscenarioCar | null;
    };

/** Las tablas del Anexo que usa el cálculo. Son los hechos de `HECHOS_CAR`, no copias: cada uno trae `cita` y `verificado`. */
export interface TablasCar {
  /** Máximos por factor (6.1.1 y 6.1.2). */
  maximos: HechosCar['maximosAntecedentes'];
  /** Grupos por meses del requisito mínimo (6.5). */
  grupos: HechosCar['gruposExperiencia'];
  /** Puntajes de la educación (6.2). */
  educacion: HechosCar['puntajesEducacion'];
  /** Vacantes reservadas para personas con discapacidad (6.3, 6.3.1 y 6.4). */
  reserva: HechosCar['antecedentesReserva'];
}

export const TABLAS_CAR: TablasCar = {
  maximos: HECHOS_CAR.maximosAntecedentes,
  grupos: HECHOS_CAR.gruposExperiencia,
  educacion: HECHOS_CAR.puntajesEducacion,
  reserva: HECHOS_CAR.antecedentesReserva,
};

const NIVELES: Readonly<Record<string, NivelCar>> = {
  ASESOR: 'asesor',
  PROFESIONAL: 'profesional',
  TECNICO: 'tecnico',
  ASISTENCIAL: 'asistencial',
};

function nivelCar(nivel: string): NivelCar {
  const n = NIVELES[clave(nivel)];
  if (!n) throw new Error(`nivelCar: nivel desconocido «${nivel}».`);
  return n;
}

/** El acuerdo de una corporación por su sigla: `acuerdo-198-2026-cvc` para `cvc`. Todos los acuerdos citan la tabla general. */
function acuerdoDe(sigla: string): string | null {
  return HECHOS_CAR.pruebasPorGrupo['con-experiencia'].fuentes.find((f) => f.endsWith(`-2026-${sigla}`)) ?? null;
}

const numeroAcuerdo = (id: string) => Number(id.split('-')[1]);

function hechosCorporacion(sigla: string): HechosCorporacion | undefined {
  return (HECHOS_CAR.porCorporacion as Partial<Record<string, HechosCorporacion>>)[sigla];
}

function varianteDe(acuerdo: string): Hecho<TablaPruebasAcuerdo> | null {
  return Object.values(HECHOS_CAR.variantesEjecucion).find((h) => h.fuentes.includes(acuerdo)) ?? null;
}

/** La primera denominación que nombra una tabla de ejecución: «Técnico Administrativo – Automóvil (…)» → TECNICO ADMINISTRATIVO. */
const denominacionDeTabla = (t: Hecho<TablaPruebasAcuerdo>) => clave(t.valor.empleos.split(' – ')[0]);

/** Las denominaciones a las que el Anexo (5) da la prueba de ejecución, comparadas con `clave`. */
const CONDUCTORES = new Set(['CONDUCTOR', 'CONDUCTOR MECANICO']);

/**
 * Si el empleo presenta prueba de ejecución. SIMO no lo dice, así que sale de los acuerdos, sin coincidencias
 * aproximadas:
 * - el acuerdo de la corporación no trae tabla de ejecución → `false`;
 * - la denominación es exactamente Conductor o Conductor Mecánico (Anexo, 5) → `true`;
 * - en una corporación verificada una a una (la CVC), su tabla con antecedentes nombra una denominación sin código
 *   ni grado («Técnico Administrativo – Automóvil»): esa denominación queda `null` y las demás `false`;
 * - en las demás corporaciones con tabla de ejecución → `null`.
 */
function pruebaEjecucionDe(e: EmpleoIndice, sigla: string): boolean | null {
  const acuerdo = acuerdoDe(sigla);
  if (!acuerdo) return null;
  const tieneTabla = HECHOS_CAR.pruebasPorGrupo['con-ejecucion'].fuentes.includes(acuerdo) || varianteDe(acuerdo) !== null;
  if (!tieneTabla) return false;
  const denominacion = clave(e.denominacion);
  if (CONDUCTORES.has(denominacion)) return true;
  const corporacion = hechosCorporacion(sigla);
  if (corporacion) return denominacion === denominacionDeTabla(corporacion.pruebasEjecucionConAntecedentes) ? null : false;
  return null;
}

/**
 * Lo que el cálculo necesita de un empleo del índice. Toma siempre la opción principal. `rutas` son las de la
 * búsqueda (`buscarPorNbc`): si ninguna es la del requisito principal, la persona coincide por una alternativa. Sin
 * búsqueda (por ancla o desde el almacenamiento), `coincidePorAlternativa` es `false`.
 */
export function empleoParaCalculo(e: EmpleoIndice, rutas?: readonly RutaNbc[]): EmpleoParaCalculo {
  const principal = e.opciones.find((o) => o.origen === 'principal') ?? e.opciones[0];
  const corporacion = slugCorporacion(e.corporacion);
  return {
    opec: e.opec,
    corporacion,
    nivel: nivelCar(e.nivel),
    tipoExperiencia: principal.tipoExperiencia,
    experienciaMeses: principal.experienciaMeses,
    reservaDiscapacidad: e.modalidad === 'abierto-discapacidad',
    pruebaEjecucion: pruebaEjecucionDe(e, corporacion),
    coincidePorAlternativa: rutas !== undefined && rutas.length > 0 && rutas.every((r) => r.opcion.origen !== 'principal'),
  };
}

/**
 * El peso de la valoración de antecedentes en el puntaje final del empleo, buscado por `id` (Ruling T8-3): la tabla
 * de la corporación si está verificada una a una (la CVC), si no la general. Las reservadas pesan el 10 %.
 */
export function pesoAntecedentes(e: EmpleoParaCalculo): { peso: number; verificado: boolean; cita: string } {
  const propia = hechosCorporacion(e.corporacion);
  const hecho = e.reservaDiscapacidad
    ? (propia?.pruebasReservaDiscapacidad ?? HECHOS_CAR.pruebasReservaDiscapacidad)
    : (propia?.pruebasGeneral ?? HECHOS_CAR.pruebasPorGrupo['con-experiencia']);
  return { peso: pesoDe(hecho, 'antecedentes'), verificado: hecho.verificado, cita: hecho.cita };
}

/** Un número que escribió la persona: negativo o no finito cuenta como 0. */
const valido = (x: number) => (Number.isFinite(x) && x > 0 ? x : 0);

/** El puntaje del último escalón alcanzado. */
function escalon(tabla: readonly Escalon[], x: number): number {
  let puntos = 0;
  for (const e of tabla) if (x >= e.desde) puntos = Math.max(puntos, e.puntos);
  return puntos;
}

function grupoDe(meses: number | null, grupos: readonly GrupoExperiencia[]): GrupoExperiencia | null {
  if (meses === null) return null;
  return grupos.find((g) => meses >= g.mesesDesde && (g.mesesHasta === null || meses <= g.mesesHasta)) ?? null;
}

const esProfesional = (n: NivelCar) => n === 'profesional' || n === 'asesor';

interface TopesEducacion {
  educacionFormal: number;
  educacionInformal: number;
  etdhAcademica: number;
  etdhLaboral: number;
}

function factoresEducacion(perfil: PerfilCar, tabla: TablaEducacion<string>, topes: TopesEducacion, seccion: string): FactorCar[] {
  const titulos = perfil.titulos.filter((t) => t in tabla.titulos).map((t) => tabla.titulos[t]);
  const formal = titulos.reduce((a, b) => a + b, 0);
  const cita = (que: string) => `Anexo, ${seccion}: ${que}`;
  return [
    { factor: 'Educación formal', puntos: Math.min(formal, topes.educacionFormal), tope: topes.educacionFormal, cita: cita('puntaje por título adicional, sumado hasta el tope') },
    {
      factor: 'Educación informal',
      puntos: Math.min(escalon(tabla.informal, valido(perfil.horasEducacionInformal)), topes.educacionInformal),
      tope: topes.educacionInformal,
      cita: cita('puntaje por horas certificadas'),
    },
    {
      factor: 'Formación académica (ETDH)',
      puntos: Math.min(escalon(tabla.etdhAcademica, valido(perfil.certificadosFormacionAcademica)), topes.etdhAcademica),
      tope: topes.etdhAcademica,
      cita: cita('puntaje por certificados de conocimientos académicos'),
    },
    {
      factor: 'Formación laboral (ETDH)',
      puntos: Math.min(escalon(tabla.etdhLaboral, valido(perfil.certificadosFormacionLaboral)), topes.etdhLaboral),
      tope: topes.etdhLaboral,
      cita: cita('puntaje por certificados de técnico laboral por competencias'),
    },
  ];
}

function escenario(tabla: EscenarioCar['tabla'], desglose: FactorCar[]): EscenarioCar {
  const puntos = desglose.map((d) => ({ ...d, puntos: truncar2(d.puntos) }));
  return { tabla, desglose: puntos, total: truncar2(puntos.reduce((a, d) => a + d.puntos, 0)) };
}

/** Con experiencia: la tabla de máximos 6.1.1 (relacionada) o 6.1.2 (profesional o laboral) y el grupo de 6.5. */
function escenarioConExperiencia(
  empleo: EmpleoParaCalculo,
  perfil: PerfilCar,
  tablas: TablasCar,
  tipoTabla: 'relacionada' | 'profesionalOLaboral',
  grupo: GrupoExperiencia | null,
): EscenarioCar {
  const profesional = esProfesional(empleo.nivel);
  const nivel = profesional ? 'profesional' : 'tecnicoAsistencial';
  const m = tablas.maximos.valor[tipoTabla][nivel];
  const numeral = tipoTabla === 'relacionada' ? '6.1.1' : '6.1.2';
  const numeral65 = tipoTabla === 'relacionada' ? '6.5.1' : '6.5.2';
  const d = perfil.diasAdicionales;
  const rel = valido(profesional ? d.profesionalRelacionada : d.relacionada);
  const otra = valido(profesional ? d.profesional : d.laboral);

  let pRel = 0;
  let pOtra = 0;
  let citaGrupo = `Anexo, ${numeral65}: sin el grupo del empleo no se puede calcular`;
  if (grupo) {
    const max = grupo.diasMaximos;
    // El excedente de la relacionada pasa a la profesional o laboral, «no al revés» (Anexo, 6.5).
    const otraConExcedente = otra + Math.max(rel - max, 0);
    pRel = truncar2((Math.min(rel, max) * m.experienciaRelacionada) / max);
    pOtra = truncar2((Math.min(otraConExcedente, max) * m.experienciaOtra) / max);
    citaGrupo = `Anexo, ${numeral65}, grupo ${grupo.grupo}: días adicionales × (tope / ${max}), hasta ${max} días`;
  }
  const educacion = tablas.educacion.valor[nivel] as TablaEducacion<string>;
  return escenario(numeral, [
    {
      factor: profesional ? 'Experiencia profesional relacionada' : 'Experiencia relacionada',
      puntos: pRel,
      tope: m.experienciaRelacionada,
      cita: citaGrupo,
    },
    { factor: profesional ? 'Experiencia profesional' : 'Experiencia laboral', puntos: pOtra, tope: m.experienciaOtra, cita: citaGrupo },
    ...factoresEducacion(perfil, educacion, m, `${numeral} (tope) y 6.2`),
  ]);
}

/** El aviso cuando no se sabe si el empleo presenta prueba de ejecución, con el acuerdo de su corporación. */
function avisoEjecucion(empleo: EmpleoParaCalculo): string {
  const acuerdo = acuerdoDe(empleo.corporacion);
  if (!acuerdo) {
    return 'La OPEC no dice si este empleo presenta prueba de ejecución. Revisa el art. 8 del acuerdo de tu corporación: si la presenta, no tiene valoración de antecedentes (Anexo, 6).';
  }
  const n = numeroAcuerdo(acuerdo);
  const conAntecedentes = hechosCorporacion(empleo.corporacion)?.pruebasEjecucionConAntecedentes ?? varianteDe(acuerdo);
  if (conAntecedentes) {
    const t = conAntecedentes.valor;
    const base = `El Acuerdo ${n}, en la ${t.tabla} del art. 16, da prueba de ejecución y valoración de antecedentes a ${t.empleos}. La OPEC no dice si es este empleo.`;
    // Esa tabla es de la modalidad abierta sin reserva; el peso de las reservadas lo fija su propia tabla del art. 16
    // (Acuerdo 198, Tabla No. 12; Acuerdo 197, Tabla No. 7), que no trae prueba de ejecución.
    if (empleo.reservaDiscapacidad) {
      return `${base} Esta vacante está reservada para personas con discapacidad: la tabla de las vacantes reservadas del mismo artículo no trae prueba de ejecución y da a los antecedentes el ${pesoAntecedentes(empleo).peso} %, solo por educación. Este cálculo usa ese peso.`;
    }
    return `${base} Si lo es, los antecedentes pesan igual, ${pesoDe(conAntecedentes, 'antecedentes')} %, y este cálculo vale.`;
  }
  return `El Acuerdo ${n} (art. 16) tiene una tabla para empleos con prueba de ejecución, y la OPEC no dice a cuáles se aplica. El Anexo (5) la da a los conductores y a los empleos cuyo propósito principal es conducir vehículos. Si este empleo la presenta, no tiene valoración de antecedentes: confírmalo en el art. 8 del acuerdo.`;
}

const provisionalDe = (h: Hecho<unknown>, que: string) => `${que} está provisional: ${h.nota ?? 'falta confirmarlo en la fuente primaria'}.`;

/**
 * El puntaje de antecedentes de una persona para un empleo, de 0 a 100, con los puntos truncados a dos decimales
 * (Anexo, 5 y 6.5). `tablas` solo se cambia en las pruebas.
 */
export function calcularAntecedentesCar(empleo: EmpleoParaCalculo, perfil: PerfilCar, tablas: TablasCar = TABLAS_CAR): ResultadoCar {
  if (empleo.tipoExperiencia === 'no-requiere') {
    // «Solo de las pruebas escritas» únicamente si se sabe que no hay prueba de ejecución (Anexo, 5).
    const puntaje =
      empleo.pruebaEjecucion === false
        ? 'Su puntaje sale solo de las pruebas escritas.'
        : empleo.pruebaEjecucion === true
          ? 'Su puntaje sale de las pruebas escritas y de la prueba de ejecución, que presentan quienes superen la prueba funcional (Anexo, 5).'
          : 'Su puntaje sale de las pruebas escritas y, si el empleo presenta prueba de ejecución, también de ella (Anexo, 5): confírmalo en el art. 8 del acuerdo de tu corporación.';
    return {
      aplica: false,
      motivo: `Este empleo no requiere experiencia en su requisito mínimo, así que no tiene valoración de antecedentes (Anexo, 6, y art. 19 de los acuerdos). ${puntaje}`,
    };
  }
  if (empleo.pruebaEjecucion === true) {
    return {
      aplica: false,
      motivo: 'Este empleo presenta prueba de ejecución (conductor o conductor mecánico), así que no tiene valoración de antecedentes (Anexo, 5 y 6).',
    };
  }

  const avisos: string[] = [];
  let provisional = false;
  const usar = (h: Hecho<unknown>, que: string) => {
    if (!h.verificado) {
      provisional = true;
      avisos.push(provisionalDe(h, que));
    }
  };
  const profesional = esProfesional(empleo.nivel);
  const nivel = profesional ? 'profesional' : 'tecnicoAsistencial';
  // El 6.2 la puntúa en el caso general; el 6.4, en las vacantes reservadas.
  const noFinalizada = (numeral: '6.2' | '6.4') =>
    `La calculadora no suma la educación formal no finalizada, que en los niveles técnico y asistencial también puntúa por semestre aprobado en los últimos ${HECHOS_CAR.educacionFormalNoFinalizada.valor.aniosAtras} años (Anexo, ${numeral}).`;

  if (empleo.coincidePorAlternativa) {
    avisos.push(
      'Llegaste a este empleo por una alternativa, no por el requisito principal. Las alternativas solo valen en la verificación de requisitos mínimos: en la valoración de antecedentes, el grupo y los máximos se fijan con el requisito principal (Anexo, 6 y 6.5).',
    );
  }
  if (empleo.pruebaEjecucion === null) avisos.push(avisoEjecucion(empleo));

  let principal: EscenarioCar;
  let alterno: EscenarioCar | null = null;

  if (empleo.reservaDiscapacidad) {
    usar(tablas.reserva, 'La tabla de las vacantes reservadas (Anexo, 6.3.1 y 6.4)');
    const r = tablas.reserva.valor;
    avisos.unshift(
      `Esta vacante está reservada para personas con discapacidad: la experiencia no puntúa y solo cuenta la educación adicional al requisito mínimo, con los máximos del Anexo, 6.3 y 6.3.1 (formal ${r.maximos.educacionFormal}, informal ${r.maximos.educacionInformal}, formación académica ${r.maximos.etdhAcademica} y formación laboral ${r.maximos.etdhLaboral}).`,
    );
    if (!profesional) avisos.push(noFinalizada('6.4'));
    principal = escenario('6.3.1', factoresEducacion(perfil, r[nivel] as TablaEducacion<string>, r.maximos, '6.3.1 (tope) y 6.4'));
  } else {
    usar(tablas.maximos, 'La tabla de máximos (Anexo, 6.1)');
    usar(tablas.grupos, 'La tabla de grupos de experiencia (Anexo, 6.5)');
    usar(tablas.educacion, 'La tabla de puntajes de educación (Anexo, 6.2)');
    const grupo = grupoDe(empleo.experienciaMeses, tablas.grupos.valor);
    if (!grupo) {
      provisional = true;
      avisos.push('No se pudieron leer los meses de experiencia del requisito mínimo, así que la experiencia queda en 0. Revisa el requisito en SIMO.');
    }
    const tipo = empleo.tipoExperiencia;
    if (tipo === null) {
      provisional = true;
      avisos.push(
        'El requisito mínimo admite dos tipos de experiencia, y el Anexo no precisa qué tabla de máximos aplica en ese caso: la 6.1.1 (experiencia relacionada) o la 6.1.2 (profesional o laboral). Se muestran las dos.',
      );
      principal = escenarioConExperiencia(empleo, perfil, tablas, 'relacionada', grupo);
      alterno = escenarioConExperiencia(empleo, perfil, tablas, 'profesionalOLaboral', grupo);
    } else {
      const tipoTabla = tipo === 'profesional-relacionada' || tipo === 'relacionada' ? 'relacionada' : 'profesionalOLaboral';
      principal = escenarioConExperiencia(empleo, perfil, tablas, tipoTabla, grupo);
    }
    if (!profesional) avisos.push(noFinalizada('6.2'));
  }

  return { aplica: true, total: principal.total, desglose: principal.desglose, tabla: principal.tabla, alterno, provisional, avisos };
}
