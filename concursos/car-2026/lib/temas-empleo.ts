import type { DetalleEmpleo } from './opec';

/**
 * Los temas que mencionan el propósito y las funciones de un empleo. Son reglas de este sitio, no los ejes de la
 * prueba: ante la duda no marcan nada. Cada tema se publica solo si acierta 9 de cada 10 marcas leídas a mano.
 */
export interface TemaCar {
  id: string;
  nombre: string;
  /** El eje del banco que lo practica. */
  eje: { componente: 'base-comun' | 'territorio-ambiente'; id: string };
}

export interface TemaDelEmpleo {
  tema: TemaCar;
  enProposito: boolean;
  /** Las funciones que lo mencionan, tal como vienen de SIMO. */
  funciones: string[];
}

export interface TemasDelEmpleo {
  temas: TemaDelEmpleo[];
  /** Funciones que no coinciden con ningún tema, sin contar «las demás que le sean asignadas». */
  sinTema: number;
  total: number;
}

interface Regla {
  tema: TemaCar;
  /** Lo que lo activa, sobre el texto en minúsculas, sin tildes y con espacios simples. */
  si: RegExp;
  /** Lo que se borra del texto antes de buscar: frases parecidas que hablan de otra cosa. */
  salvo?: RegExp;
}

const base = (id: string) => ({ componente: 'base-comun', id }) as const;
const territorio = (id: string) => ({ componente: 'territorio-ambiente', id }) as const;

const REGLAS: readonly Regla[] = [
  {
    tema: { id: 'ordenamiento-territorial', nombre: 'Ordenamiento territorial', eje: territorio('determinantes-y-pot') },
    si: /\bordenamiento (ambiental (y )?)?territorial|\bordenamiento (ambiental )?del territorio|\b(pot|pbot|eot)s?\b|\bdeterminantes? ambiental/,
  },
  {
    tema: { id: 'suelo-rural', nombre: 'Suelo rural y suburbano', eje: territorio('suelo-rural-y-suburbano') },
    si: /\bsuelos? (rural|suburbano)|\bsuburban[oa]s?\b|\bparcelacion/,
  },
  {
    tema: { id: 'cuencas', nombre: 'Cuencas', eje: territorio('cuencas') },
    si: /\bcuencas?\b|\bpomcas?\b/,
  },
  {
    tema: { id: 'riesgo', nombre: 'Gestión del riesgo', eje: territorio('gestion-del-riesgo') },
    // «Gestión del riesgo» a secas puede ser la de la entidad: se pide además una palabra del ambiente o del territorio.
    si: /^(?=.*\b(ambient|desastre|territor|climatic|municip|region|ecologic|amenaza)).*(\bgestion (integral )?del? riesgos?\b|\briesgos? de desastres?|\bescenarios? de riesgo)|\b(prevencion|atencion|reduccion|manejo|control|vulnerabilidad)\b[^.;]{0,40}\bdesastres\b|\bincendios forestales\b|\briesgos? de origen natural|\bamenazas? (naturales|de origen natural|y (riesgos?|vulnerabilidad))\b/,
    salvo: /\bgestion (integral )?del? riesgos? (de corrupcion|de gestion|institucional|laboral|operativo|ocupacional|de seguridad|en salud|fiscal|contable|financiero|informatico|de los procesos)\w*/g,
  },
  {
    tema: { id: 'conceptos-tecnicos', nombre: 'Conceptos e informes técnicos', eje: territorio('conceptos-tecnicos') },
    si: /\b(emitir|emision de|elaborar|elaboracion de|rendir|proyectar|preparar|realizar|presentar|generar)( y \w+)?( los| las| el)? (conceptos?|informes?)( \w+)?( e informes?| y conceptos?)? tecnic|\bemitir( los| el)? conceptos?\b(?![^.;]*juridic)(?=[^.;]*\b(ambient|riesgo|territor|suelo|recursos? natural|hidric))|\bconceptuar\b(?=[^.;]{0,160}\b(ambiental|medio ambiente|ordenamiento|suelos?\b|recursos? natural|hidric|vertimiento|aguas?\b|forestal|gestion del riesgo))/,
    salvo: /\bconceptuar (juridica|legal)mente[^.;]*|\bconceptuar sobre (las materias|(los )?(aspectos legales|asuntos juridicos|procesos juridicos)|la correcta interpretacion)[^.;]*|\bconceptos? ((de (caracter|viabilidad|orden) )?juridic\w+|(tecnicos? )?sobre (actos administrativos|documentos contables))/g,
  },
  {
    tema: { id: 'permisos', nombre: 'Permisos y seguimiento ambiental', eje: base('permisos-y-seguimiento') },
    si: /\b(licencias?|permisos?|concesion(es)?|autorizacion(es)?|salvoconductos?)\b[^.;]{0,60}\bambiental|\blicenciamiento ambiental|\bderechos ambientales|\b(control y (el )?seguimiento|seguimiento y (el )?control|seguimiento)( ambiental)?( a| de)?( las| los)? (licencia|permiso|concesion|autorizacion|obligacion)|\b(control y seguimiento|seguimiento y control) ambiental (a|de) (las |los )?(actividades|proyectos)/,
    salvo: /\blicencias? (de (construccion|parcelacion|urbanismo)|urbanistic\w+)[^.;]*|\bcontratos[^.;]*|\barchivos?\b[^.;]*|\bautorizacion del laboratorio|\bpermisos? (laboral|de trabajo|remunerad)\w*/g,
  },
  {
    tema: { id: 'sancionatorio', nombre: 'Sancionatorio ambiental', eje: base('sancionatorio-ambiental') },
    si: /\bsancionatori[oa]s?\b|\binfraccion(es)? ambiental|\b(impo\w+|aplica\w+|legaliza\w+)\b[^.;]{0,60}\bmedidas? preventivas?\b/,
    salvo: /\bsancionatori[oa]s? (contractual|disciplinari|fiscal)\w*|\barchivos?\b[^.;]*|\boficina de[^.;\d]*|\bexcepto\b[^.;]*/g,
  },
  {
    tema: { id: 'contratacion', nombre: 'Contratación y supervisión', eje: base('contratacion-y-supervision') },
    si: /\bsupervis(ion|ar|e)\b[^.;]{0,40}\b(contratos?|convenios?)\b|\binterventorias?\b|\bestudios previos\b|\bprocesos? (de contratacion|contractual)|\betapas? (pre)?contractual/,
  },
  {
    tema: { id: 'peticiones', nombre: 'Peticiones y respuestas', eje: base('peticiones-y-acto-administrativo') },
    si: /\bderechos? de peticion|\bpeticiones\b|\bpqrs?d?f?\b/,
  },
  {
    tema: { id: 'proyectos', nombre: 'Planeación y proyectos', eje: base('planeacion-y-proyectos') },
    si: /\bformula(r|cion)\b[^.;]{0,50}\bproyectos\b|\bevaluacion( \w+)? (de|a)( los| las)?( (estrategias|planes|programas|y),?)* proyectos\b|\b(evaluar|estructura(r|cion))( y \w+)?( de)?( los)? proyectos\b|\b(formul|estructur|evalua|seguimiento|viabili|gestion de|consolid)\w*\b[^.;]{0,60}\bproyectos de inversion|\bbanco de proyectos|\b(formul|elabor|evalua|seguimiento|implement|actualiz|consolid)\w*\b[^.;]{0,120}\b(plan de gestion ambiental regional|pgar|plan de accion (institucional|cuatrienal|trienal))\b/,
    salvo: /\bproyectos de (planes parciales|acto|resolucion|respuesta|ley|acuerdo|norma)\w*|\bregistr\w+ en el plan de accion[^.;]*|\bprocesos contractuales de los proyectos|\btramites y proyectos\b|\bproyectos, obras\b/g,
  },
  {
    tema: { id: 'educacion-ambiental', nombre: 'Educación ambiental y participación', eje: base('educacion-ambiental') },
    si: /\beducacion ambiental|\bcultura ambiental|\bparticipacion (ciudadana|comunitaria|social)|\bparticipacion[^.;]{0,40}\bcomunidad(es)?\b|\bambiental(es)? escolar(es)?|\bpraes?\b|\bprocedas\b|\baudiencias? publicas? (ambiental|que (lleve a cabo|realice) la corporacion)/,
    salvo: /\b(oficina|(sub)?direccion(es)?|secretaria)\b[^.;]{0,70}\bcultura ambiental/g,
  },
  {
    tema: { id: 'obras', nombre: 'Obras e infraestructura', eje: territorio('obras') },
    si: /\bobras? (civil|de infraestructura|publica)|\bdisenos? de (las )?obras?\b/,
    salvo: /\bvalorizacion[^.;]*|\bbienes,? (y )?servicios,? y obra publica/g,
  },
  {
    tema: { id: 'calidad', nombre: 'Calidad y MIPG', eje: base('calidad-y-mipg') },
    si: /\bmipg\b|\bmodelo integrado de (planeacion|gestion)|\bsistemas? (integrado )?de (gestion( integrado)? de (la )?)?calidad|\bgestion de (la )?calidad\b(?! del? (aire|agua))/,
    // Citarlo o cumplirlo le toca a cualquier empleo: no es trabajar en él.
    salvo: /^[\s\d.)-]*(atender y )?(cumplir|aplicar|conocer|diligenciar)\b[^.;]*|\b(establecid|definid|previst|aprobad)\w+ (por la \w+ )?(en el|por el|dentro del) sistema de gestion de (la )?calidad|\ben elmarco\b[^.;]*|\b(de acuerdo|acorde|conforme|segun|siguiendo|de conformidad|en el marco)\b[^.;]*/g,
  },
];

export const TEMAS_CAR: readonly TemaCar[] = REGLAS.map((r) => r.tema);

const normalizar = (texto: string): string =>
  texto
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ');

const menciona = ({ si, salvo }: Regla, texto: string): boolean => si.test(salvo ? texto.replace(salvo, ' ') : texto);

/** «Desempeñar las demás funciones que le sean asignadas»: está en casi todos los empleos y no dice nada. */
const LAS_DEMAS =
  /^[\s\d.)-]*(y )?((las )?demas\b|(des\w+|ejecutar|ejercer|cumplir|realizar|colaborar)( con)? las demas (funci|responsabilidades|actividades|senaladas))/;

export function temasDelEmpleo({ proposito, funciones }: Pick<DetalleEmpleo, 'proposito' | 'funciones'>): TemasDelEmpleo {
  const propias = funciones.map((texto) => ({ texto, limpio: normalizar(texto) })).filter((f) => !LAS_DEMAS.test(f.limpio));
  const limpioProposito = normalizar(proposito);
  const conTema = new Set<string>();
  const temas: TemaDelEmpleo[] = [];
  for (const regla of REGLAS) {
    const suyas = propias.filter((f) => menciona(regla, f.limpio)).map((f) => f.texto);
    const enProposito = menciona(regla, limpioProposito);
    if (suyas.length === 0 && !enProposito) continue;
    suyas.forEach((f) => conTema.add(f));
    temas.push({ tema: regla.tema, enProposito, funciones: suyas });
  }
  return { temas, sinTema: propias.filter((f) => !conTema.has(f.texto)).length, total: propias.length };
}
