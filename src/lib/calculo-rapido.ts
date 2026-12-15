import { z } from 'astro/zod';
import { barajar, hashTexto } from './azar';
import { formatearNumero } from './numeros';
import { claveCalculo } from './clave-calculo';

/*
 * Cálculo rápido: ejercicios generados con parámetros, correctos por construcción.
 * Es un módulo puro y no importa @concurso: sirve a cualquier paquete.
 *
 * Cada ejercicio nace de un borrador con la respuesta, la cuenta y una lista de
 * distractores, cada uno con el error típico que lo produce. `armar` descarta los
 * distractores que no se pueden mostrar o que se delatan solos (fuera de rango,
 * con decimales en un conteo, repetidos) y elige dos de modo que la clave caiga
 * al azar como menor, media o mayor.
 */

export const TIPOS_CALCULO = ['porcentaje', 'fraccion', 'proporcion', 'regla-de-tres', 'promedio', 'estimacion'] as const;
export type TipoCalculo = (typeof TIPOS_CALCULO)[number];
export type NivelCalculo = 1 | 2 | 3;
type Letra = 'a' | 'b' | 'c';

export interface Ejercicio {
  id: string;
  tipo: TipoCalculo;
  nivel: NivelCalculo;
  enunciado: string;
  opciones: { id: Letra; texto: string }[];
  clave: Letra;
  explicacion: string;
  /** Los parámetros, para que las pruebas recalculen la respuesta. */
  datos: Record<string, number>;
  respuesta: number;
}

/** Segundos por ejercicio que se esperan en cada nivel. */
export const METAS_CALCULO: Record<NivelCalculo, number> = { 1: 30, 2: 45, 3: 60 };

// ---------------------------------------------------------------------------
// Cuentas exactas. Se usan en los generadores y en los casos fijos de las pruebas.

/** Devuelve x si tiene a lo sumo 2 decimales (sin el ruido de la coma flotante); si no, null. */
function exacto2(x: number): number | null {
  if (!Number.isFinite(x)) return null;
  const centesimas = Math.round(x * 100);
  if (Math.abs(x * 100 - centesimas) > 1e-6) return null;
  return centesimas / 100;
}

function redondear2(x: number): number {
  return Math.round(x * 100) / 100;
}

export function porcentajeDe(porcentaje: number, base: number): number {
  return redondear2((base * porcentaje) / 100);
}

export function fraccionDe(numerador: number, denominador: number, base: number): number {
  return redondear2((base * numerador) / denominador);
}

/** Si cantidad1 vale valor1, ¿cuánto vale cantidad2? (a más, más). */
export function reglaDeTresDirecta(cantidad1: number, valor1: number, cantidad2: number): number {
  return redondear2((valor1 * cantidad2) / cantidad1);
}

/** Si cantidad1 tarda valor1, ¿cuánto tarda cantidad2? (a más, menos). */
export function reglaDeTresInversa(cantidad1: number, valor1: number, cantidad2: number): number {
  return redondear2((valor1 * cantidad1) / cantidad2);
}

export function media(datos: readonly number[]): number {
  return redondear2(datos.reduce((s, x) => s + x, 0) / datos.length);
}

/** Pesos en porcentaje; deben sumar 100. */
export function mediaPonderada(datos: readonly { valor: number; peso: number }[]): number {
  return redondear2(datos.reduce((s, d) => s + d.valor * d.peso, 0) / 100);
}

/** Redondea a una cifra significativa: 198 → 200, 19,6 → 20, 3.890 → 4.000. */
function unaCifra(x: number): number {
  const potencia = Math.pow(10, Math.floor(Math.log10(x)));
  return redondear2(Math.round(x / potencia) * potencia);
}

function mediana(datos: readonly number[]): number {
  const o = [...datos].sort((a, b) => a - b);
  const m = Math.floor(o.length / 2);
  return o.length % 2 === 1 ? o[m] : (o[m - 1] + o[m]) / 2;
}

function mcd(a: number, b: number): number {
  return b === 0 ? a : mcd(b, a % b);
}

// ---------------------------------------------------------------------------
// Texto. Todo número pasa por `n`, que exige 2 decimales como máximo.

/** Señal para descartar los parámetros y sortear otros. */
class Regenerar extends Error {}

/** `formatearNumero` crea un Intl.NumberFormat en cada llamada; cada texto se calcula una vez. */
const formateados = new Map<number, string>();

function n(x: number): string {
  const v = exacto2(x);
  if (v === null || v < 0) throw new Regenerar();
  let texto = formateados.get(v);
  if (texto === undefined) {
    texto = formatearNumero(v);
    if (formateados.size > 5000) formateados.clear();
    formateados.set(v, texto);
  }
  return texto;
}

function pesos(x: number): string {
  return `$ ${n(x)}`;
}

function pct(x: number): string {
  return `${n(x)} %`;
}

function frac(numerador: number, denominador: number): string {
  return `${n(numerador)}/${n(denominador)}`;
}

/** «a, b y c»; con punto y coma si hay decimales, para no confundirlos con la coma decimal. */
function lista(valores: readonly number[]): string {
  const textos = valores.map(n);
  const sep = valores.some((v) => !Number.isInteger(v)) ? '; ' : ', ';
  return `${textos.slice(0, -1).join(sep)} y ${textos[textos.length - 1]}`;
}

/** «de» con contracción: de + el presupuesto → del presupuesto. */
function de(nombre: string): string {
  return nombre.startsWith('el ') ? `del ${nombre.slice(3)}` : `de ${nombre}`;
}

function mayuscula(t: string): string {
  return t.charAt(0).toUpperCase() + t.slice(1);
}

interface Unidad {
  antes?: string;
  despues?: string;
}

const PESOS: Unidad = { antes: '$ ' };

function conUnidad(v: number, u: Unidad): string {
  return `${u.antes ?? ''}${n(v)}${u.despues ?? ''}`;
}

// ---------------------------------------------------------------------------
// Azar.

type Azar = () => number;

function entre(azar: Azar, min: number, max: number): number {
  return min + Math.floor(azar() * (max - min + 1));
}

function elegir<T>(azar: Azar, opciones: readonly T[]): T {
  return opciones[Math.floor(azar() * opciones.length)];
}

// ---------------------------------------------------------------------------
// Borradores y armado.

/** Los errores típicos de los que sale cada distractor. */
type ErrorTipico =
  | 'base equivocada'
  | 'sumar porcentajes'
  | 'invertir la proporción'
  | 'media sin ponderar'
  | 'orden de magnitud'
  | 'responder la parte contraria'
  | 'aplicar solo el primer paso'
  | 'olvidar multiplicar'
  | 'olvidar dividir'
  | 'usar solo la diferencia'
  | 'contar mal los datos'
  | 'confundir la parte con el total'
  | 'tomar la razón como fracción'
  | 'dividir entre un solo término'
  | 'truncar en vez de redondear'
  | 'redondear en el sentido equivocado'
  | 'razonamiento aditivo'
  | 'repartir en partes iguales'
  | 'confundir media y mediana'
  | 'promediar solo los extremos'
  | 'dejar un dato por fuera'
  | 'quedarse con el peso mayor'
  | 'cruzar los pesos'
  | 'confundir la fracción'
  | 'invertir el sentido del cambio'
  | 'sumar mal las fracciones';

interface Distractor {
  valor: number;
  error: ErrorTipico;
  /** Qué hizo quien marca esta opción. Se arma tarde: solo si el valor se puede mostrar. */
  nota: () => string;
}

interface Borrador {
  enunciado: string;
  respuesta: number;
  datos: Record<string, number>;
  unidad: Unidad;
  /** La cuenta y, cuando aplica, el atajo. */
  explicacion: string;
  distractores: Distractor[];
  /** Conteos y pesos: toda opción debe ser un entero. */
  entero?: boolean;
  /** Rango creíble de las opciones (inclusive): fuera de él, un distractor se delata solo. */
  minimo?: number;
  maximo?: number;
  /**
   * Si la clave queda por encima (o por debajo) de este dato del enunciado, al menos un
   * distractor debe quedar del mismo lado: así el sentido del cambio no basta para responder.
   */
  mismoLadoQue?: number;
}

interface Elegido {
  valor: number;
  texto: string;
  distractor?: Distractor;
}

const LETRAS: Letra[] = ['a', 'b', 'c'];

function armar(tipo: TipoCalculo, nivel: NivelCalculo, b: Borrador, azar: Azar): Ejercicio | null {
  const respuesta = exacto2(b.respuesta);
  if (respuesta === null || respuesta <= 0) return null;
  if (b.entero && !Number.isInteger(respuesta)) return null;
  const minimo = b.minimo ?? 0;
  const maximo = b.maximo ?? Number.POSITIVE_INFINITY;
  if (respuesta < minimo || respuesta > maximo) return null;

  const clave: Elegido = { valor: respuesta, texto: conUnidad(respuesta, b.unidad) };
  const vistos = new Set([clave.texto]);
  const validos: Elegido[] = [];
  for (const d of b.distractores) {
    const v = exacto2(d.valor);
    if (v === null || v <= 0 || v < minimo || v > maximo) continue;
    if (b.entero && !Number.isInteger(v)) continue;
    const texto = conUnidad(v, b.unidad);
    if (vistos.has(texto)) continue;
    vistos.add(texto);
    validos.push({ valor: v, texto, distractor: d });
  }
  if (validos.length < 2) return null;

  // Todas las parejas posibles, agrupadas por la posición de valor de la clave.
  const porPosicion: Elegido[][][] = [[], [], []];
  for (let i = 0; i < validos.length; i++) {
    for (let j = i + 1; j < validos.length; j++) {
      const par = [validos[i], validos[j]];
      // Cada distractor nombra su propio error: dos con la misma etiqueta no se distinguen.
      if (par[0].distractor!.error === par[1].distractor!.error) continue;
      const ref = b.mismoLadoQue;
      if (ref !== undefined && respuesta !== ref) {
        const lado = Math.sign(respuesta - ref);
        if (!par.some((p) => Math.sign(p.valor - ref) === lado)) continue;
      }
      const debajo = par.filter((p) => p.valor < respuesta).length;
      porPosicion[debajo].push(par);
    }
  }
  const posicion = barajar([0, 1, 2], azar).find((p) => porPosicion[p].length > 0);
  if (posicion === undefined) return null;
  const par = elegir(azar, porPosicion[posicion]);

  const orden = barajar([clave, ...par], azar);
  const opciones = orden.map((o, i) => ({ id: LETRAS[i], texto: o.texto }));
  const letraClave = LETRAS[orden.indexOf(clave)];

  const notas = orden
    .filter((o) => o.distractor)
    .map((o) => `Si marcaste ${o.texto}: ${o.distractor!.nota()} (${o.distractor!.error}).`);
  const explicacion = [b.explicacion, ...notas].join(' ');

  return {
    id: `calculo-${tipo}-${nivel}-${hashTexto(b.enunciado).toString(36)}`,
    tipo,
    nivel,
    enunciado: b.enunciado,
    opciones,
    clave: letraClave,
    explicacion,
    datos: b.datos,
    respuesta,
  };
}

// ---------------------------------------------------------------------------
// Porcentaje.

interface GruposParte {
  /** Frase que presenta los dos grupos: recibe A y B ya escritos. */
  presentar: (a: string, b: string) => string;
  /** Pregunta sobre la parte de A: recibe la parte ya escrita («El 25 %», «La mitad»). */
  preguntar: (parte: string) => string;
  nombreA: string;
  nombreB: string;
  unidad: Unidad;
  dinero: boolean;
}

const GRUPOS_PARTE: GruposParte[] = [
  {
    presentar: (a, b) => `La institución tiene ${a} estudiantes en la sede principal y ${b} en la sede rural.`,
    preguntar: (p) =>
      `${p} de los estudiantes de la sede principal almuerza en el restaurante escolar. ¿Cuántos estudiantes de la sede principal almuerzan allí?`,
    nombreA: 'los estudiantes de la sede principal',
    nombreB: 'los estudiantes de la sede rural',
    unidad: { despues: ' estudiantes' },
    dinero: false,
  },
  {
    presentar: (a, b) =>
      `Para la salida pedagógica al museo se inscribieron ${a} estudiantes de la jornada de la mañana y ${b} de la jornada de la tarde.`,
    preguntar: (p) =>
      `${p} de los inscritos de la mañana ya entregó el permiso firmado. ¿Cuántos estudiantes de la mañana lo entregaron?`,
    nombreA: 'los inscritos de la mañana',
    nombreB: 'los inscritos de la tarde',
    unidad: { despues: ' estudiantes' },
    dinero: false,
  },
  {
    presentar: (a, b) =>
      `A la reunión de primaria se citaron ${a} acudientes y a la de bachillerato, ${b}.`,
    preguntar: (p) => `${p} de los acudientes citados de primaria asistió. ¿Cuántos acudientes de primaria asistieron?`,
    nombreA: 'los citados de primaria',
    nombreB: 'los citados de bachillerato',
    unidad: { despues: ' acudientes' },
    dinero: false,
  },
  {
    presentar: (a, b) =>
      `El proyecto de aula de ciencias tiene un presupuesto de ${a} y el de lectura, de ${b}.`,
    preguntar: (p) => `${p} del presupuesto de ciencias se destina a materiales. ¿Cuánto dinero es?`,
    nombreA: 'el presupuesto de ciencias',
    nombreB: 'el presupuesto de lectura',
    unidad: PESOS,
    dinero: true,
  },
];

function cantidades(azar: Azar, g: GruposParte): [number, number] {
  // Múltiplos de 20 en conteos y de 20.000 en dinero: así el 5 % y el 10 % son exactos.
  const paso = g.dinero ? 20000 : 20;
  const [min, max] = g.dinero ? [10, 80] : [3, 24];
  const a = entre(azar, min, max) * paso;
  let b = entre(azar, min, max) * paso;
  if (b === a) b += paso;
  return [a, b];
}

function escribir(g: GruposParte, x: number): string {
  return g.dinero ? pesos(x) : n(x);
}

function porcentajeParte(nivel: 1 | 2, azar: Azar): Borrador {
  const g = elegir(azar, GRUPOS_PARTE);
  const [a, b] = cantidades(azar, g);
  const p = nivel === 1 ? elegir(azar, [10, 25, 50]) : elegir(azar, [5, 15, 20, 30, 35, 40, 45, 55, 60, 65, 70, 75, 80, 85, 90, 95]);
  const r = (a * p) / 100;
  const total = a + b;

  let explicacion: string;
  if (p === 10) {
    explicacion = `El 10 % es la décima parte: se corre la coma un lugar a la izquierda, ${escribir(g, a)} → ${escribir(g, r)}.`;
  } else if (p === 25) {
    explicacion = `El 25 % es la cuarta parte: ${n(a)} ÷ 4 = ${n(r)}. Atajo: la mitad de la mitad, ${n(a)} → ${n(a / 2)} → ${n(r)}.`;
  } else if (p === 50) {
    explicacion = `El 50 % es la mitad: ${n(a)} ÷ 2 = ${n(r)}.`;
  } else {
    const decenas = Math.floor(p / 10);
    const cinco = p % 10 === 5;
    const partes = [
      decenas > 0 ? `${n(decenas)} × ${n(a / 10)} = ${n((decenas * a) / 10)}` : '',
      cinco ? `el 5 % es la mitad del 10 %, ${n(a / 20)}` : '',
    ].filter(Boolean);
    explicacion =
      `El ${pct(p)} de ${n(a)} es ${n(a)} × ${n(p)} ÷ 100 = ${n(r)}. ` +
      `Atajo: el 10 % es ${n(a / 10)} (correr la coma); ${partes.join('; ')}; en total, ${n(r)}.`;
  }
  explicacion += ` La cuenta va sobre ${g.nombreA}, no sobre el total.`;

  return {
    enunciado: `${g.presentar(escribir(g, a), escribir(g, b))} ${g.preguntar(`El ${pct(p)}`)}`,
    respuesta: r,
    datos: { porcentaje: p, base: a, otro: b },
    unidad: g.unidad,
    explicacion,
    entero: true,
    minimo: 1,
    maximo: a - 1,
    distractores: [
      {
        valor: (b * p) / 100,
        error: 'base equivocada',
        nota: () => `sacaste el ${pct(p)} ${de(g.nombreB)}, pero la pregunta es por ${g.nombreA}`,
      },
      {
        valor: (total * p) / 100,
        error: 'base equivocada',
        nota: () => `sacaste el ${pct(p)} del total, ${escribir(g, total)}, pero la pregunta es solo por ${g.nombreA}`,
      },
      {
        valor: a - r,
        error: 'responder la parte contraria',
        nota: () => `ese es el ${pct(100 - p)} que queda, no el ${pct(p)}`,
      },
      {
        valor: r * 10,
        error: 'orden de magnitud',
        nota: () => 'corriste la coma un lugar de menos',
      },
      {
        valor: r / 10,
        error: 'orden de magnitud',
        nota: () => 'corriste la coma un lugar de más',
      },
    ],
  };
}

function cambio(c: number): string {
  return c > 0 ? `subió un ${pct(c)}` : `bajó un ${pct(-c)}`;
}

function factor(c: number): number {
  return (100 + c) / 100;
}

const OBJETOS_SUCESIVOS = [
  'El transporte para la salida pedagógica',
  'El kit de materiales del proyecto de aula',
  'El mercado semanal del restaurante escolar',
  'La impresión de las guías del periodo',
];

function porcentajeSucesivo(azar: Azar): Borrador {
  const objeto = elegir(azar, OBJETOS_SUCESIVOS);
  const base = entre(azar, 10, 90) * 10000;
  const tamanos = [10, 15, 20, 25, 30, 40];
  const c1 = elegir(azar, tamanos) * elegir(azar, [1, -1]);
  const c2 = elegir(azar, tamanos) * elegir(azar, [1, -1]);
  const paso1 = base * factor(c1);
  const r = (base * (100 + c1) * (100 + c2)) / 10000;
  const suma = c1 + c2;
  const factorTotal = exacto2(factor(c1) * factor(c2));

  let explicacion =
    `Cada cambio se aplica sobre el precio anterior: ${pesos(base)} × ${n(factor(c1))} = ${pesos(paso1)}; ` +
    `${pesos(paso1)} × ${n(factor(c2))} = ${pesos(r)}.`;
  if (factorTotal !== null) {
    explicacion += ` Atajo: multiplica los factores, ${n(factor(c1))} × ${n(factor(c2))} = ${n(factorTotal)}, y luego ${pesos(base)} × ${n(factorTotal)} = ${pesos(r)}.`;
  }

  return {
    enunciado: `${objeto} costaba ${pesos(base)}. Primero ${cambio(c1)} y después ${cambio(c2)} sobre el nuevo precio. ¿Cuánto cuesta ahora?`,
    respuesta: r,
    datos: { variante: 0, base, cambio1: c1, cambio2: c2 },
    unidad: PESOS,
    explicacion,
    entero: true,
    minimo: 1,
    mismoLadoQue: base,
    distractores: [
      {
        valor: (base * (100 + suma)) / 100,
        error: 'sumar porcentajes',
        nota: () =>
          `sumaste los porcentajes (${suma >= 0 ? '+' : '−'}${pct(Math.abs(suma))} en total), pero el segundo cambio se aplica sobre el precio ya cambiado`,
      },
      {
        valor: paso1,
        error: 'aplicar solo el primer paso',
        nota: () => 'aplicaste solo el primer cambio',
      },
      {
        valor: (base * (100 + c1) * (100 - c2)) / 10000,
        error: 'invertir el sentido del cambio',
        nota: () => `aplicaste el segundo cambio al revés: era ${c2 > 0 ? 'una subida' : 'una bajada'}`,
      },
    ],
  };
}

const GRUPOS_DOBLE = [
  {
    total: 'En la institución hay',
    grupo: 'está en básica secundaria',
    sub: 'participa en el semillero de ciencias',
    pregunta: '¿Cuántos estudiantes de secundaria participan en el semillero?',
    nombreGrupo: 'secundaria',
  },
  {
    total: 'El restaurante escolar atiende a',
    grupo: 'es de primaria',
    sub: 'recibe refrigerio reforzado',
    pregunta: '¿Cuántos estudiantes de primaria reciben refrigerio reforzado?',
    nombreGrupo: 'primaria',
  },
  {
    total: 'Para la jornada deportiva se inscribieron',
    grupo: 'eligió fútbol',
    sub: 'juega por primera vez en un torneo',
    pregunta: '¿Cuántos de los que eligieron fútbol juegan por primera vez?',
    nombreGrupo: 'fútbol',
  },
];

function porcentajeDoble(azar: Azar): Borrador {
  const g = elegir(azar, GRUPOS_DOBLE);
  const a = entre(azar, 5, 60) * 20;
  const p1 = elegir(azar, [20, 30, 40, 50, 60, 75, 80]);
  const p2 = elegir(azar, [10, 20, 25, 40, 50, 60, 75]);
  const grupo = (a * p1) / 100;
  const r = (a * p1 * p2) / 10000;
  return {
    enunciado: `${g.total} ${n(a)} estudiantes. El ${pct(p1)} ${g.grupo} y, de ellos, el ${pct(p2)} ${g.sub}. ${g.pregunta}`,
    respuesta: r,
    datos: { variante: 1, base: a, porcentaje1: p1, porcentaje2: p2 },
    unidad: { despues: ' estudiantes' },
    explicacion:
      `Es un porcentaje de un porcentaje: el ${pct(p1)} de ${n(a)} es ${n(grupo)}, y el ${pct(p2)} de ${n(grupo)} es ${n(r)}. ` +
      `Atajo: multiplica los porcentajes, ${pct(p1)} × ${pct(p2)} = ${pct((p1 * p2) / 100)}, y saca ese porcentaje de ${n(a)}.`,
    entero: true,
    minimo: 1,
    maximo: a - 1,
    distractores: [
      {
        valor: grupo,
        error: 'aplicar solo el primer paso',
        nota: () => `te quedaste en el primer paso: ${n(grupo)} es todo el grupo de ${g.nombreGrupo}`,
      },
      {
        valor: (a * p2) / 100,
        error: 'base equivocada',
        nota: () => `sacaste el ${pct(p2)} del total; la base es el grupo de ${g.nombreGrupo}`,
      },
      {
        valor: (a * (p1 + p2)) / 100,
        error: 'sumar porcentajes',
        nota: () => `sumaste los porcentajes; el ${pct(p2)} se saca del ${pct(p1)}, no se le suma`,
      },
      {
        valor: grupo - r,
        error: 'responder la parte contraria',
        nota: () => `esos son los de ${g.nombreGrupo} que no cumplen la condición, el ${pct(100 - p2)}`,
      },
      {
        valor: r / 10,
        error: 'orden de magnitud',
        nota: () => 'corriste la coma un lugar de más',
      },
      {
        valor: r * 10,
        error: 'orden de magnitud',
        nota: () => 'corriste la coma un lugar de menos',
      },
    ],
  };
}

function porcentaje(nivel: NivelCalculo, azar: Azar): Borrador {
  if (nivel < 3) return porcentajeParte(nivel as 1 | 2, azar);
  return azar() < 0.5 ? porcentajeSucesivo(azar) : porcentajeDoble(azar);
}

// ---------------------------------------------------------------------------
// Fracción.

const GRUPOS_FRACCION: GruposParte[] = [
  {
    presentar: (a, b) => `En el grado sexto hay ${a} estudiantes y en séptimo, ${b}.`,
    preguntar: (p) => `${p} de los estudiantes de sexto traen el almuerzo de la casa. ¿Cuántos estudiantes de sexto lo traen?`,
    nombreA: 'los estudiantes de sexto',
    nombreB: 'los estudiantes de séptimo',
    unidad: { despues: ' estudiantes' },
    dinero: false,
  },
  {
    presentar: (a, b) => `Para el refrigerio de la semana se compraron ${a} frutas y ${b} panes.`,
    preguntar: (p) => `${p} de las frutas se repartieron el lunes. ¿Cuántas frutas se repartieron el lunes?`,
    nombreA: 'las frutas',
    nombreB: 'los panes',
    unidad: { despues: ' frutas' },
    dinero: false,
  },
  {
    presentar: (a, b) => `Para la jornada de lectura llegaron ${a} libros y ${b} revistas.`,
    preguntar: (p) => `${p} de los libros son para primaria. ¿Cuántos libros son para primaria?`,
    nombreA: 'los libros',
    nombreB: 'las revistas',
    unidad: { despues: ' libros' },
    dinero: false,
  },
  {
    presentar: (a, b) => `La salida pedagógica cuesta ${a} y el refrigerio para ese día, ${b}.`,
    preguntar: (p) => `El fondo de la institución cubre ${p.charAt(0).toLowerCase() + p.slice(1)} del costo de la salida. ¿Cuánto dinero cubre el fondo?`,
    nombreA: 'el costo de la salida',
    nombreB: 'el costo del refrigerio',
    unidad: PESOS,
    dinero: true,
  },
];

function fraccionParte(nivel: 1 | 2, azar: Azar): Borrador {
  const g = elegir(azar, GRUPOS_FRACCION);
  let num: number;
  let den: number;
  if (nivel === 1) {
    [num, den] = elegir(azar, [
      [1, 2],
      [1, 4],
    ]);
  } else {
    do {
      den = entre(azar, 3, 12);
      num = entre(azar, 1, den - 1);
    } while (mcd(num, den) !== 1 || (num === 1 && (den === 2 || den === 4)));
  }
  const paso = g.dinero ? 1000 * den : den;
  const [min, max] = g.dinero ? [Math.ceil(100 / den), Math.floor(1500 / den)] : [Math.ceil(16 / den), Math.floor(240 / den)];
  const a = entre(azar, min, max) * paso;
  let b = entre(azar, min, max) * paso;
  if (b === a) b += paso;
  const r = (a * num) / den;
  const total = a + b;
  const nombreFrac = den === 2 ? 'la mitad' : den === 4 && num === 1 ? 'la cuarta parte' : frac(num, den);

  let explicacion: string;
  if (den === 2) {
    explicacion = `La mitad de ${escribir(g, a)} es ${n(a)} ÷ 2 = ${n(r)}.`;
  } else if (den === 4 && num === 1) {
    explicacion = `La cuarta parte es la mitad de la mitad: ${n(a)} → ${n(a / 2)} → ${n(r)}.`;
  } else if (num === 1) {
    explicacion = `${frac(num, den)} de ${n(a)} es dividir entre ${n(den)}: ${n(a)} ÷ ${n(den)} = ${n(r)}.`;
  } else {
    explicacion =
      `${frac(num, den)} de ${n(a)}: divide entre ${n(den)} y multiplica por ${n(num)}. ` +
      `${n(a)} ÷ ${n(den)} = ${n(a / den)}; ${n(a / den)} × ${n(num)} = ${n(r)}.`;
  }

  return {
    enunciado: `${g.presentar(escribir(g, a), escribir(g, b))} ${g.preguntar(mayuscula(nombreFrac))}`,
    respuesta: r,
    datos: { numerador: num, denominador: den, base: a, otro: b },
    unidad: g.unidad,
    explicacion,
    entero: true,
    minimo: 1,
    maximo: a - 1,
    distractores: [
      {
        valor: (b * num) / den,
        error: 'base equivocada',
        nota: () => `sacaste ${nombreFrac} ${de(g.nombreB)}, pero la pregunta es por ${g.nombreA}`,
      },
      {
        valor: (total * num) / den,
        error: 'base equivocada',
        nota: () => `sacaste ${nombreFrac} del total, ${escribir(g, total)}, pero la pregunta es solo por ${g.nombreA}`,
      },
      {
        valor: a - r,
        error: 'responder la parte contraria',
        nota: () => `esa es la parte que queda, ${frac(den - num, den)}`,
      },
      {
        valor: a / den,
        error: 'olvidar multiplicar',
        nota: () => `dividiste entre ${n(den)} pero no multiplicaste por ${n(num)}`,
      },
      {
        valor: nivel === 1 ? (den === 2 ? a / 4 : a / 2) : 0,
        error: 'confundir la fracción',
        nota: () => (den === 2 ? 'sacaste la cuarta parte y no la mitad' : 'sacaste la mitad y no la cuarta parte'),
      },
      {
        valor: r * 10,
        error: 'orden de magnitud',
        nota: () => 'te sobró un cero',
      },
      {
        valor: r / 10,
        error: 'orden de magnitud',
        nota: () => 'te faltó un cero',
      },
    ],
  };
}

const CONTEXTOS_RESTO = [
  {
    inicio: (p: string) => `El presupuesto del proyecto de aula es de ${p}.`,
    gasto1: 'se gastó en materiales',
    gasto2: 'en transporte',
  },
  {
    inicio: (p: string) => `El fondo del curso para la salida tiene ${p}.`,
    gasto1: 'se pagó en el bus',
    gasto2: 'en refrigerios',
  },
  {
    inicio: (p: string) => `El restaurante escolar recibió ${p} para el mes.`,
    gasto1: 'se usó en el mercado de la primera semana',
    gasto2: 'en implementos de cocina',
  },
];

function fraccionResto(azar: Azar): Borrador {
  const c = elegir(azar, CONTEXTOS_RESTO);
  let n1: number, d1: number, n2: number, d2: number;
  do {
    d1 = entre(azar, 2, 6);
    n1 = entre(azar, 1, d1 - 1);
    d2 = entre(azar, 2, 6);
    n2 = entre(azar, 1, d2 - 1);
    // Que quede entre la quinta parte y las tres cuartas: si queda casi nada, la clave es siempre la menor.
  } while (
    mcd(n1, d1) !== 1 ||
    mcd(n2, d2) !== 1 ||
    (d1 - n1) * (d2 - n2) * 5 < d1 * d2 ||
    (d1 - n1) * (d2 - n2) * 4 > 3 * d1 * d2
  );
  const base = d1 * d2 * 1000 * entre(azar, 5, 40);
  const gasto1 = (base * n1) / d1;
  const resto1 = base - gasto1;
  const gasto2 = (resto1 * n2) / d2;
  const r = resto1 - gasto2;
  const qNum = (d1 - n1) * (d2 - n2);
  const qDen = d1 * d2;

  return {
    enunciado:
      `${c.inicio(pesos(base))} Primero ${frac(n1, d1)} ${c.gasto1} y después ${frac(n2, d2)} de lo que quedaba ${c.gasto2}. ` +
      `¿Cuánto dinero queda?`,
    respuesta: r,
    datos: { base, numerador1: n1, denominador1: d1, numerador2: n2, denominador2: d2 },
    unidad: PESOS,
    explicacion:
      `Primer gasto: ${frac(n1, d1)} de ${pesos(base)} = ${pesos(gasto1)}; quedan ${pesos(resto1)}. ` +
      `Segundo gasto: ${frac(n2, d2)} de ${pesos(resto1)} = ${pesos(gasto2)}; quedan ${pesos(r)}. ` +
      `Atajo: queda ${frac(d1 - n1, d1)} × ${frac(d2 - n2, d2)} = ${frac(qNum, qDen)} del total, y ${pesos(base)} × ${frac(qNum, qDen)} = ${pesos(r)}.`,
    entero: true,
    minimo: 1,
    maximo: base - 1,
    distractores: [
      {
        valor: base - gasto1 - (base * n2) / d2,
        error: 'base equivocada',
        nota: () => `sacaste ${frac(n2, d2)} del total y no de lo que quedaba`,
      },
      {
        valor: resto1,
        error: 'aplicar solo el primer paso',
        nota: () => 'restaste solo el primer gasto',
      },
      {
        valor: gasto2,
        error: 'responder la parte contraria',
        nota: () => 'ese es el segundo gasto, no lo que queda',
      },
      {
        valor: gasto1,
        error: 'responder la parte contraria',
        nota: () => 'ese es el primer gasto, no lo que queda',
      },
      {
        valor: r / 10,
        error: 'orden de magnitud',
        nota: () => 'te faltó un cero',
      },
      {
        valor: base - r,
        error: 'responder la parte contraria',
        nota: () => 'eso es lo que se gastó, no lo que queda',
      },
      {
        valor: (base * (d1 + d2 - n1 - n2)) / (d1 + d2),
        error: 'sumar mal las fracciones',
        nota: () => {
          const num = n1 * d2 + n2 * d1;
          const den = d1 * d2;
          const g = mcd(num, den);
          // Si la suma da un entero (1/3 + 2/3), se escribe «1» y no «1/1».
          const bien = den / g === 1 ? n(num / g) : frac(num / g, den / g);
          return (
            `sumaste las fracciones numerador con numerador y denominador con denominador: ` +
            `${frac(n1, d1)} + ${frac(n2, d2)} no es ${frac(n1 + n2, d1 + d2)}; es ${bien}. ` +
            `Además, la segunda fracción se saca de lo que quedaba, no del total`
          );
        },
      },
    ],
  };
}

function fraccion(nivel: NivelCalculo, azar: Azar): Borrador {
  return nivel < 3 ? fraccionParte(nivel as 1 | 2, azar) : fraccionResto(azar);
}

// ---------------------------------------------------------------------------
// Proporción.

const RAZONES_SIMPLES = [
  {
    texto: (a: string, b: string) => `En la huerta escolar, por cada ${a} matas de tomate se siembran ${b} de cilantro.`,
    pregunta: (c: string) => `Si hay ${c} matas de tomate, ¿cuántas matas de cilantro hay?`,
    total: 'matas de tomate y de cilantro',
    razones: undefined,
    veces: [2, 3, 4, 5, 10],
    unidad: { despues: ' matas' },
  },
  {
    texto: (a: string, b: string) => `En la receta del restaurante escolar, por cada ${a} tazas de arroz van ${b} tazas de agua.`,
    pregunta: (c: string) => `Si se preparan ${c} tazas de arroz, ¿cuántas tazas de agua se necesitan?`,
    total: 'tazas de arroz y de agua',
    // Recetas creíbles: entre 1 y 2 tazas de agua por taza de arroz.
    razones: [
      [2, 3],
      [3, 4],
      [3, 5],
      [4, 5],
      [4, 7],
    ],
    veces: [2, 3, 4, 5, 10],
    unidad: { despues: ' tazas' },
  },
  {
    texto: (a: string, b: string) => `Para la salida pedagógica, por cada ${a} docentes acompañantes van ${b} estudiantes.`,
    pregunta: (c: string) => `Si van ${c} docentes, ¿cuántos estudiantes van?`,
    total: 'docentes y estudiantes',
    // Un acompañante por cada 12 a 17 estudiantes.
    razones: [
      [2, 25],
      [2, 35],
      [3, 40],
      [3, 50],
    ],
    veces: [2, 3, 4, 5],
    unidad: { despues: ' estudiantes' },
  },
];

function proporcionSimple(azar: Azar): Borrador {
  const ctx = elegir(azar, RAZONES_SIMPLES);
  let a: number, b: number;
  if (ctx.razones) {
    [a, b] = elegir(azar, ctx.razones);
  } else {
    do {
      a = entre(azar, 2, 5);
      b = entre(azar, 2, 10);
    } while (a === b || mcd(a, b) !== 1);
  }
  const k = elegir(azar, ctx.veces);
  const conocido = a * k;
  const r = b * k;
  return {
    enunciado: `${ctx.texto(n(a), n(b))} ${ctx.pregunta(n(conocido))}`,
    respuesta: r,
    datos: { a, b, conocido },
    unidad: ctx.unidad,
    explicacion:
      `Razón ${n(a)} a ${n(b)}: ${n(conocido)} ÷ ${n(a)} = ${n(k)} grupos, y cada grupo lleva ${n(b)}: ${n(k)} × ${n(b)} = ${n(r)}. ` +
      `Atajo: ${n(conocido)} es ${n(k)} veces ${n(a)}, así que la respuesta es ${n(k)} veces ${n(b)}.`,
    entero: true,
    minimo: 2,
    mismoLadoQue: conocido,
    distractores: [
      {
        valor: (conocido * a) / b,
        error: 'invertir la proporción',
        nota: () => `usaste la razón al revés, ${n(b)} a ${n(a)}`,
      },
      {
        valor: conocido + (b - a),
        error: 'razonamiento aditivo',
        nota: () => `${b > a ? 'sumaste' : 'restaste'} la diferencia (${n(Math.abs(b - a))}) en vez de multiplicar`,
      },
      {
        valor: k,
        error: 'olvidar multiplicar',
        nota: () => `${n(k)} es el número de grupos; faltó multiplicar por ${n(b)}`,
      },
      {
        valor: r / 10,
        error: 'orden de magnitud',
        nota: () => 'te faltó un cero',
      },
      {
        valor: conocido + r,
        error: 'confundir la parte con el total',
        nota: () => `ese es el total de ${ctx.total}; la pregunta es por una sola parte`,
      },
      {
        valor: r * 10,
        error: 'orden de magnitud',
        nota: () => 'te sobró un cero',
      },
    ],
  };
}

const RAZONES_REPARTO = [
  {
    texto: (t: string, a: string, b: string) =>
      `En el grado noveno hay ${t} estudiantes; la razón entre los que llegan caminando y los que llegan en bus es ${a}:${b}.`,
    pregunta: '¿Cuántos estudiantes llegan caminando?',
    primero: 'los que llegan caminando',
    unidad: { despues: ' estudiantes' },
    dinero: false,
  },
  {
    texto: (t: string, a: string, b: string) =>
      `La huerta escolar tiene ${t} plantas de cilantro y de tomate, en la razón ${a}:${b}.`,
    pregunta: '¿Cuántas plantas de cilantro hay?',
    primero: 'el cilantro',
    unidad: { despues: ' plantas' },
    dinero: false,
  },
  {
    texto: (t: string, a: string, b: string) =>
      `Sexto A y sexto B reparten ${t} de una rifa en la razón ${a}:${b}, según los boletos que vendió cada curso.`,
    pregunta: '¿Cuánto recibe sexto A?',
    primero: 'sexto A',
    unidad: PESOS,
    dinero: true,
  },
];

function proporcionReparto(azar: Azar): Borrador {
  const ctx = elegir(azar, RAZONES_REPARTO);
  let a: number, b: number;
  do {
    a = entre(azar, 2, 7);
    b = entre(azar, a + 1, 9);
  } while (mcd(a, b) !== 1);
  const partes = a + b;
  // En conteos, partes de 5 en 5: así «te faltó un cero» y las divisiones mal hechas salen enteras a veces.
  const unidadParte = ctx.dinero ? entre(azar, 5, 60) * 1000 : entre(azar, 1, 4) * 5;
  const total = partes * unidadParte;
  const r = unidadParte * a;
  const t = ctx.dinero ? pesos(total) : n(total);
  const u = (x: number) => (ctx.dinero ? pesos(x) : n(x));
  return {
    enunciado: `${ctx.texto(t, n(a), n(b))} ${ctx.pregunta}`,
    respuesta: r,
    datos: { a, b, total },
    unidad: ctx.unidad,
    explicacion:
      `La razón ${n(a)}:${n(b)} parte el total en ${n(a)} + ${n(b)} = ${n(partes)} partes iguales. ` +
      `Cada parte es ${t} ÷ ${n(partes)} = ${u(unidadParte)}, y la parte ${de(ctx.primero)} ocupa ${n(a)} de ellas: ${n(a)} × ${u(unidadParte)} = ${u(r)}.`,
    entero: true,
    minimo: 1,
    maximo: total - 1,
    distractores: [
      {
        valor: unidadParte * b,
        error: 'invertir la proporción',
        nota: () => `esa es la otra parte, la de ${n(b)}`,
      },
      {
        valor: (total * a) / b,
        error: 'tomar la razón como fracción',
        nota: () => `tomaste ${n(a)}:${n(b)} como si fuera ${frac(a, b)} del total; el total son ${n(partes)} partes`,
      },
      {
        valor: total / 2,
        error: 'repartir en partes iguales',
        nota: () => 'repartiste mitad y mitad, sin la razón',
      },
      {
        valor: unidadParte,
        error: 'olvidar multiplicar',
        nota: () => `eso vale una sola parte; faltó multiplicar por ${n(a)}`,
      },
      {
        valor: total / b,
        error: 'dividir entre un solo término',
        nota: () => `dividiste el total entre ${n(b)}, que es solo un término de la razón; son ${n(partes)} partes`,
      },
      {
        valor: total / a,
        error: 'dividir entre un solo término',
        nota: () => `dividiste el total entre ${n(a)}, que es solo un término de la razón; son ${n(partes)} partes`,
      },
      {
        valor: r / 10,
        error: 'orden de magnitud',
        nota: () => 'te faltó un cero',
      },
    ],
  };
}

const CURSOS = ['sexto', 'séptimo', 'octavo'];

const CONTEXTOS_TRES = [
  {
    texto: (t: string) => `La rectoría reparte ${t} para materiales entre tres cursos, en proporción al número de estudiantes:`,
    pregunta: (curso: string) => `¿Cuánto dinero le corresponde a ${curso}?`,
    unidad: PESOS,
    dinero: true,
  },
  {
    texto: (t: string) => `El restaurante escolar reparte ${t} frutas entre tres cursos, en proporción al número de estudiantes:`,
    pregunta: (curso: string) => `¿Cuántas frutas le tocan a ${curso}?`,
    unidad: { despues: ' frutas' },
    dinero: false,
  },
];

function proporcionTres(azar: Azar): Borrador {
  const ctx = elegir(azar, CONTEXTOS_TRES);
  let base: number[];
  do {
    base = [entre(azar, 2, 9), entre(azar, 2, 9), entre(azar, 2, 9)];
  } while (new Set(base).size < 3 || mcd(mcd(base[0], base[1]), base[2]) !== 1);
  const m = entre(azar, 3, 8);
  const [a, b, c] = base.map((x) => x * m);
  const sumaBase = base[0] + base[1] + base[2];
  const suma = a + b + c;
  const unidadParte = ctx.dinero ? entre(azar, 5, 50) * 1000 : entre(azar, 2, 10);
  const total = sumaBase * unidadParte;
  const pedido = entre(azar, 1, 3);
  const v = [a, b, c][pedido - 1];
  const vb = base[pedido - 1];
  const r = unidadParte * vb;
  const u = (x: number) => (ctx.dinero ? pesos(x) : n(x));
  const curso = CURSOS[pedido - 1];
  // Al revés: el curso con más estudiantes recibe la parte del que tiene menos, y viceversa.
  const ordenados = [...base].sort((x, y) => x - y);
  const espejo = ordenados[2 - ordenados.indexOf(vb)];

  return {
    enunciado:
      `${ctx.texto(u(total))} ${n(a)} estudiantes en sexto, ${n(b)} en séptimo y ${n(c)} en octavo. ${ctx.pregunta(curso)}`,
    respuesta: r,
    datos: { a, b, c, total, pedido },
    unidad: ctx.unidad,
    explicacion:
      `Simplifica la razón: ${n(a)}:${n(b)}:${n(c)} = ${n(base[0])}:${n(base[1])}:${n(base[2])}, que suma ${n(sumaBase)} partes. ` +
      `Cada parte es ${u(total)} ÷ ${n(sumaBase)} = ${u(unidadParte)}, y a ${curso} le tocan ${n(vb)}: ${n(vb)} × ${u(unidadParte)} = ${u(r)}.`,
    entero: true,
    minimo: 1,
    maximo: total - 1,
    distractores: [
      {
        valor: total / 3,
        error: 'repartir en partes iguales',
        nota: () => 'repartiste por igual entre los tres cursos, sin la proporción',
      },
      {
        valor: (total * v) / (suma - v),
        error: 'base equivocada',
        nota: () => `dividiste entre los estudiantes de los otros dos cursos (${n(suma - v)}); la base son los ${n(suma)}`,
      },
      {
        valor: unidadParte * espejo,
        error: 'invertir la proporción',
        nota: () => 'repartiste al revés: le diste más al curso con menos estudiantes',
      },
      {
        valor: unidadParte,
        error: 'olvidar multiplicar',
        nota: () => `eso vale una sola parte; faltó multiplicar por ${n(vb)}`,
      },
    ],
  };
}

function proporcion(nivel: NivelCalculo, azar: Azar): Borrador {
  if (nivel === 1) return proporcionSimple(azar);
  if (nivel === 2) return proporcionReparto(azar);
  return proporcionTres(azar);
}

// ---------------------------------------------------------------------------
// Regla de tres.

const DIRECTAS = [
  {
    texto: (a: string, b: string, c: string) => `Si ${a} cuadernos cuestan ${b}, ¿cuánto cuestan ${c} cuadernos?`,
    uno: 'Un cuaderno cuesta',
    unitarios: [1500, 2000, 2500, 3000, 3500, 4000],
    dinero: true,
    unidad: PESOS,
  },
  {
    texto: (a: string, b: string, c: string) => `Fotocopiar ${a} guías cuesta ${b}. ¿Cuánto cuesta fotocopiar ${c} guías?`,
    uno: 'Una guía cuesta',
    unitarios: [200, 300, 400, 500, 600, 800],
    dinero: true,
    unidad: PESOS,
  },
  {
    texto: (a: string, b: string, c: string) =>
      `En el restaurante escolar, ${a} kilos de arroz alcanzan para ${b} almuerzos. ¿Para cuántos almuerzos alcanzan ${c} kilos?`,
    uno: 'Un kilo alcanza para',
    unitarios: [8, 10, 12, 15, 20],
    dinero: false,
    unidad: { despues: ' almuerzos' },
  },
  {
    texto: (a: string, b: string, c: string) =>
      `Para la salida pedagógica, ${a} buses iguales llevan a ${b} estudiantes. ¿Cuántos estudiantes llevan ${c} buses?`,
    uno: 'Un bus lleva a',
    unitarios: [30, 35, 40, 45],
    dinero: false,
    unidad: { despues: ' estudiantes' },
  },
];

function reglaDirecta(nivel: 1 | 2, azar: Azar): Borrador {
  const ctx = elegir(azar, DIRECTAS);
  const unitario = elegir(azar, ctx.unitarios);
  const v = (x: number) => (ctx.dinero ? pesos(x) : n(x));
  let a: number, c: number, atajo: string;
  if (nivel === 1) {
    a = entre(azar, 2, 6);
    if (a >= 4 && a % 2 === 0 && azar() < 0.3) {
      c = a / 2;
      atajo = `Atajo: ${n(c)} es la mitad de ${n(a)}, así que la respuesta es la mitad de ${v(unitario * a)}.`;
    } else {
      const k = elegir(azar, [2, 3, 5, 10]);
      c = a * k;
      atajo = `Atajo: ${n(c)} es ${n(k)} veces ${n(a)}, así que la respuesta es ${n(k)} veces ${v(unitario * a)}.`;
    }
  } else {
    a = entre(azar, 3, 12);
    do {
      c = entre(azar, 2, 20);
    } while (c === a || c % a === 0 || a % c === 0);
    atajo = `Atajo: busca el valor de uno y multiplícalo.`;
  }
  const b = unitario * a;
  const r = unitario * c;
  return {
    enunciado: ctx.texto(n(a), v(b), n(c)),
    respuesta: r,
    datos: { cantidad1: a, valor1: b, cantidad2: c },
    unidad: ctx.unidad,
    explicacion: `Es directa: a más cantidad, más resultado. ${ctx.uno} ${v(b)} ÷ ${n(a)} = ${v(unitario)}; con ${n(c)}: ${n(c)} × ${v(unitario)} = ${v(r)}. ${atajo}`,
    entero: true,
    minimo: 1,
    mismoLadoQue: b,
    distractores: [
      {
        valor: (b * a) / c,
        error: 'invertir la proporción',
        nota: () => 'la trataste como inversa; aquí, a más cantidad, más resultado',
      },
      {
        valor: unitario * Math.abs(c - a),
        error: 'usar solo la diferencia',
        nota: () => `calculaste solo lo de la diferencia, ${n(Math.abs(c - a))}`,
      },
      {
        valor: b * c,
        error: 'olvidar dividir',
        nota: () => `multiplicaste ${v(b)} × ${n(c)} y olvidaste dividir entre ${n(a)}`,
      },
      {
        valor: r * 10,
        error: 'orden de magnitud',
        nota: () => 'te sobró un cero',
      },
      {
        valor: r / 10,
        error: 'orden de magnitud',
        nota: () => 'te faltó un cero',
      },
    ],
  };
}

const INVERSAS = [
  {
    texto: (a: string, b: string, c: string) =>
      `Entre ${a} padres de familia pintan el mural del colegio en ${b} días. Al mismo ritmo, ¿en cuántos días lo pintan ${c} padres?`,
    quienes: 'padres',
    trabajo: 'días de trabajo de una persona',
    escala: 1,
    unidad: { despues: ' días' },
  },
  {
    texto: (a: string, b: string, c: string) =>
      `El mercado del restaurante escolar alcanza ${b} días si comen ${a} estudiantes. ¿Cuántos días alcanza si comen ${c}?`,
    quienes: 'estudiantes',
    trabajo: 'raciones',
    escala: 10,
    unidad: { despues: ' días' },
  },
  {
    texto: (a: string, b: string, c: string) =>
      `Con ${a} docentes, revisar las pruebas del grado toma ${b} horas. ¿Cuántas horas toma con ${c} docentes?`,
    quienes: 'docentes',
    trabajo: 'horas de revisión de una persona',
    escala: 1,
    unidad: { despues: ' horas' },
  },
];

function reglaInversa(azar: Azar): Borrador {
  const ctx = elegir(azar, INVERSAS);
  const a0 = entre(azar, 2, 12);
  const b = entre(azar, 2, 20);
  const divisores: number[] = [];
  for (let d = 2; d <= 30; d++) if ((a0 * b) % d === 0 && d !== a0 && (a0 * b) / d !== b) divisores.push(d);
  if (divisores.length === 0) throw new Regenerar();
  const c0 = elegir(azar, divisores);
  // Con escala 10, «6 estudiantes» pasa a 60: la cuenta es la misma.
  const a = a0 * ctx.escala;
  const c = c0 * ctx.escala;
  const total = a * b;
  const r = total / c;
  return {
    enunciado: ctx.texto(n(a), n(b), n(c)),
    respuesta: r,
    datos: { cantidad1: a, valor1: b, cantidad2: c },
    unidad: ctx.unidad,
    explicacion:
      `Es inversa: a más ${ctx.quienes}, menos tiempo. El total es ${n(a)} × ${n(b)} = ${n(total)} ${ctx.trabajo}; ` +
      `repartido entre ${n(c)}: ${n(total)} ÷ ${n(c)} = ${n(r)}. Atajo: en la inversa se multiplican los datos de la misma fila y se divide entre el nuevo.`,
    entero: true,
    minimo: 1,
    mismoLadoQue: b,
    distractores: [
      {
        valor: (b * c) / a,
        error: 'invertir la proporción',
        nota: () => `la trataste como directa; aquí, a más ${ctx.quienes}, menos tiempo`,
      },
      {
        valor: b - (c - a),
        error: 'razonamiento aditivo',
        nota: () => `${c > a ? 'restaste' : 'sumaste'} la diferencia de ${ctx.quienes} (${n(Math.abs(c - a))}) a los ${n(b)}`,
      },
      {
        valor: total,
        error: 'olvidar dividir',
        nota: () => `${n(total)} es el total de ${ctx.trabajo}; faltó dividir entre ${n(c)}`,
      },
    ],
  };
}

function reglaDeTres(nivel: NivelCalculo, azar: Azar): Borrador {
  return nivel < 3 ? reglaDirecta(nivel as 1 | 2, azar) : reglaInversa(azar);
}

// ---------------------------------------------------------------------------
// Promedio.

/** Nivel 1: tres enteros con rango amplio. */
const SERIES_ENTERAS = [
  {
    texto: (l: string, k: string) => `La asistencia de un curso en ${k} días fue de ${l} estudiantes. ¿Cuál fue la asistencia promedio?`,
    rango: [22, 40],
    decimal: false,
    unidad: { despues: ' estudiantes' },
  },
  {
    texto: (l: string, k: string) =>
      `En ${k} jornadas de reciclaje se recogieron ${l} kilos de papel. ¿Cuál es el promedio por jornada?`,
    rango: [10, 60],
    decimal: false,
    unidad: { despues: ' kilos' },
  },
  {
    texto: (l: string, k: string) =>
      `Un estudiante sacó ${l} puntos en ${k} pruebas de lectura, en la escala de 0 a 100. ¿Cuál es su puntaje promedio?`,
    rango: [40, 100],
    decimal: false,
    unidad: { despues: ' puntos' },
  },
];

const SERIES = [
  {
    texto: (l: string, k: string) => `La asistencia de un curso en ${k} días fue de ${l} estudiantes. ¿Cuál fue la asistencia promedio?`,
    rango: [24, 38],
    decimal: false,
    unidad: { despues: ' estudiantes' },
  },
  {
    texto: (l: string, k: string) =>
      `En ${k} jornadas de reciclaje se recogieron ${l} kilos de papel. ¿Cuál es el promedio por jornada?`,
    rango: [10, 60],
    decimal: false,
    unidad: { despues: ' kilos' },
  },
  {
    texto: (l: string, k: string) =>
      `Una estudiante sacó ${l} en ${k} quices de matemáticas, en la escala de 1 a 5. ¿Cuál es su promedio?`,
    rango: [1, 5],
    decimal: true,
    unidad: {},
  },
];

const PALABRAS: Record<number, string> = { 3: 'tres', 4: 'cuatro', 5: 'cinco' };

function promedioSimple(nivel: 1 | 2, azar: Azar): Borrador {
  const ctx = elegir(azar, nivel === 1 ? SERIES_ENTERAS : SERIES);
  const cuantos = nivel === 1 ? 3 : entre(azar, 4, 5);
  const [lo, hi] = ctx.rango;
  let datos: number[];
  if (nivel === 1) {
    // Se parte de la media entera y de desvíos pares que suman cero: la media sale exacta sin
    // reintentos, y los promedios de dos datos también son enteros, como la clave.
    const m = entre(azar, lo + 2, hi - 2);
    const s = Math.floor(Math.min(m - lo, hi - m) / 2);
    const d1 = 2 * entre(azar, -s, s);
    const d2 = 2 * entre(azar, -s, s);
    datos = [m + d1, m + d2, m - d1 - d2];
    if (datos.some((x) => x < lo || x > hi) || new Set(datos).size < 3 || mediana(datos) === m) {
      throw new Regenerar();
    }
  } else {
    datos = Array.from({ length: cuantos }, () =>
      ctx.decimal ? entre(azar, lo * 10 + 10, hi * 10) / 10 : entre(azar, lo, hi)
    );
  }
  const suma = redondear2(datos.reduce((s, x) => s + x, 0));
  const r = suma / cuantos;
  const min = Math.min(...datos);
  const max = Math.max(...datos);
  const ref = Math.floor(min);
  const difs = datos.map((x) => redondear2(x - ref));
  const sumaDifs = redondear2(difs.reduce((s, x) => s + x, 0));

  const registro: Record<string, number> = { n: cuantos };
  datos.forEach((x, i) => (registro[`dato${i + 1}`] = x));

  return {
    enunciado: ctx.texto(lista(datos), PALABRAS[cuantos]),
    respuesta: r,
    datos: registro,
    unidad: ctx.unidad,
    explicacion:
      `Suma y divide entre ${n(cuantos)}: ${datos.map(n).join(' + ')} = ${n(suma)}; ${n(suma)} ÷ ${n(cuantos)} = ${n(r)}. ` +
      `Atajo: toma ${n(ref)} como referencia; las diferencias suman ${n(sumaDifs)}, que entre ${n(cuantos)} da ${n(sumaDifs / cuantos)}, y ${n(ref)} + ${n(sumaDifs / cuantos)} = ${n(r)}.`,
    // Con tres datos enteros la media es entera; un distractor con decimales la delataría.
    entero: nivel === 1,
    minimo: min,
    maximo: max,
    distractores: [
      {
        valor: mediana(datos),
        error: 'confundir media y mediana',
        nota: () => 'tomaste el dato del medio, que es la mediana, no la media',
      },
      {
        valor: (min + max) / 2,
        error: 'promediar solo los extremos',
        nota: () => `promediaste solo el menor y el mayor, ${n(min)} y ${n(max)}`,
      },
      ...datos.map((x) => ({
        valor: (suma - x) / (cuantos - 1),
        error: 'dejar un dato por fuera' as const,
        nota: () => `dejaste por fuera el dato ${n(x)}`,
      })),
      {
        valor: suma / (cuantos - 1),
        error: 'contar mal los datos',
        nota: () => `dividiste entre ${n(cuantos - 1)}; son ${n(cuantos)} datos`,
      },
      {
        valor: suma / (cuantos + 1),
        error: 'contar mal los datos',
        nota: () => `dividiste entre ${n(cuantos + 1)}; son ${n(cuantos)} datos`,
      },
    ],
  };
}

const COMPONENTES = [
  ['el examen final', 'los talleres', 'la participación'],
  ['la evaluación del periodo', 'el trabajo en clase', 'la autoevaluación'],
  ['el proyecto', 'las pruebas escritas', 'las tareas'],
];

function promedioPonderado(azar: Azar): Borrador {
  const nombres = elegir(azar, COMPONENTES);
  const cuantos = entre(azar, 2, 3);
  let w: number[];
  do {
    if (cuantos === 2) {
      const w1 = entre(azar, 2, 8) * 10;
      w = [w1, 100 - w1];
    } else {
      const w1 = entre(azar, 2, 6) * 10;
      const w2 = entre(azar, 1, (100 - w1) / 10 - 1) * 10;
      w = [w1, w2, 100 - w1 - w2];
    }
  } while (new Set(w).size < cuantos);
  let x: number[];
  do {
    // En décimas. Con tres notas, la última se ajusta para que la suma sea múltiplo de 3:
    // así la media sin ponderar es exacta y sigue disponible como distractor.
    const decimas = Array.from({ length: cuantos }, () => entre(azar, 20, 50));
    if (cuantos === 3) {
      const resto = (decimas[0] + decimas[1] + decimas[2]) % 3;
      decimas[2] += decimas[2] - resto >= 20 ? -resto : 3 - resto;
    }
    x = decimas.map((d) => d / 10);
  } while (new Set(x).size < cuantos);

  const productos = x.map((xi, i) => (xi * w[i]) / 100);
  const r = productos.reduce((s, p) => s + p, 0);
  const iMayor = w.indexOf(Math.max(...w));
  const cruzados = cuantos === 2 ? [[w[1], w[0]]] : [[w[2], w[1], w[0]], [w[1], w[2], w[0]]];
  const registro: Record<string, number> = { n: cuantos };
  x.forEach((xi, i) => {
    registro[`nota${i + 1}`] = xi;
    registro[`peso${i + 1}`] = w[i];
  });

  const partes = nombres.slice(0, cuantos).map((nombre, i) => `${nombre}, ${pct(w[i])}`);
  const notas = lista(x);
  let atajo = '';
  if (cuantos === 2) {
    const [iLo, iHi] = x[0] < x[1] ? [0, 1] : [1, 0];
    atajo = ` Atajo: parte de la nota menor y súmale la diferencia por el peso de la mayor: ${n(x[iLo])} + ${n(x[iHi] - x[iLo])} × ${pct(w[iHi])} = ${n(r)}.`;
  }

  return {
    enunciado:
      `La nota del periodo se calcula así: ${partes.join('; ')}. Un estudiante sacó ${notas}, en ese orden. ¿Cuál es su nota definitiva?`,
    respuesta: r,
    datos: registro,
    unidad: {},
    explicacion:
      `Multiplica cada nota por su peso y suma: ${x.map((xi, i) => `${n(xi)} × ${pct(w[i])} = ${n(productos[i])}`).join('; ')}; ` +
      `en total, ${n(r)}.${atajo}`,
    minimo: Math.min(...x),
    maximo: Math.max(...x),
    distractores: [
      {
        valor: x.reduce((s, xi) => s + xi, 0) / cuantos,
        error: 'media sin ponderar',
        nota: () => 'promediaste las notas sin tener en cuenta los pesos',
      },
      ...cruzados.map((wc) => ({
        valor: x.reduce((s, xi, i) => s + xi * wc[i], 0) / 100,
        error: 'cruzar los pesos' as const,
        nota: () =>
          `cruzaste los pesos: ${x.map((xi, i) => `a ${n(xi)} le pusiste el ${pct(wc[i])}`).join(', ')}; ` +
          `cada nota va con el porcentaje de su componente`,
      })),
      {
        valor: x[iMayor],
        error: 'quedarse con el peso mayor',
        nota: () => `te quedaste con la nota del componente que más pesa, ${n(x[iMayor])}`,
      },
    ],
  };
}

function promedio(nivel: NivelCalculo, azar: Azar): Borrador {
  return nivel < 3 ? promedioSimple(nivel as 1 | 2, azar) : promedioPonderado(azar);
}

// ---------------------------------------------------------------------------
// Estimación. Cada ejercicio lleva un distractor de orden de magnitud y otro que sale de un
// error de redondeo típico, a 15–40 % de la clave y más lejos que ella del valor exacto.

/** Un número cercano a `redondo` que vuelve a él al redondear a una cifra significativa. */
function cercaDe(azar: Azar, redondo: number, decimales = 0): number {
  const escala = Math.pow(10, decimales);
  const margen = Math.max(1, Math.floor((redondo * escala * 3) / 100));
  for (let i = 0; i < 20; i++) {
    const x = (Math.round(redondo * escala) + entre(azar, -margen, margen)) / escala;
    if (x > 0 && x !== redondo && unaCifra(x) === redondo) return x;
  }
  throw new Regenerar();
}

/** Trunca a una cifra significativa: 584 → 500, 4,8 → 4. */
function truncarUnaCifra(x: number): number {
  const potencia = Math.pow(10, Math.floor(Math.log10(x)));
  return redondear2(Math.floor(x / potencia + 1e-9) * potencia);
}

function distractoresDeMagnitud(r: number): Distractor[] {
  return [
    { valor: r * 10, error: 'orden de magnitud', nota: () => 'es 10 veces más: sobra un cero' },
    { valor: r * 100, error: 'orden de magnitud', nota: () => 'es 100 veces más: sobran dos ceros' },
    { valor: r / 10, error: 'orden de magnitud', nota: () => 'es 10 veces menos: falta un cero' },
    { valor: r / 100, error: 'orden de magnitud', nota: () => 'es 100 veces menos: faltan dos ceros' },
  ];
}

interface Factor {
  valor: number;
  redondo: number;
  escribir: (x: number) => string;
}

const ALEJAMIENTO_MINIMO = 0.15;
const ALEJAMIENTO_MAXIMO = 0.4;

/**
 * Elige un error de redondeo en uno de los factores: truncar si el dato está por debajo de su
 * redondeo (584 → 500), o redondear hacia el lado equivocado si está por encima (612 → 700).
 * Solo sirven los que se alejan de la clave entre 15 % y 40 % y quedan más lejos que ella del
 * valor exacto; si ninguno sirve, se sortean otros datos.
 */
function distractorDeRedondeo(
  azar: Azar,
  factores: Factor[],
  combinar: (valores: number[]) => number,
  r: number
): Distractor {
  const exacto = combinar(factores.map((f) => f.valor));
  const redondos = factores.map((f) => f.redondo);
  const candidatos: Distractor[] = [];
  factores.forEach((f, i) => {
    const truncar = f.valor < f.redondo;
    const otro = truncar ? truncarUnaCifra(f.valor) : f.redondo + Math.pow(10, Math.floor(Math.log10(f.redondo)));
    if (otro <= 0) return;
    const valor = combinar(redondos.map((x, j) => (j === i ? otro : x)));
    const alejamiento = Math.abs(valor - r) / r;
    if (alejamiento < ALEJAMIENTO_MINIMO || alejamiento > ALEJAMIENTO_MAXIMO) return;
    if (Math.abs(exacto - valor) <= Math.abs(exacto - r)) return;
    candidatos.push(
      truncar
        ? {
            valor,
            error: 'truncar en vez de redondear',
            nota: () =>
              `cortaste ${f.escribir(f.valor)} a ${f.escribir(otro)}; redondeado a una cifra es ${f.escribir(f.redondo)}`,
          }
        : {
            valor,
            error: 'redondear en el sentido equivocado',
            nota: () =>
              `subiste ${f.escribir(f.valor)} a ${f.escribir(otro)}; el redondeo más cercano es ${f.escribir(f.redondo)}`,
          }
    );
  });
  if (candidatos.length === 0) throw new Regenerar();
  return elegir(azar, candidatos);
}

/** Primeras cifras de 3 a 6: así un error de redondeo mueve el resultado entre 15 % y 40 %. */
const PRODUCTOS = [
  {
    texto: (a: string, b: string) =>
      `El restaurante escolar sirve ${a} almuerzos al día. ¿Cuál de estos valores se acerca más al total de almuerzos de ${b} días de clase?`,
    a: [300, 400, 500, 600],
    b: [20, 30, 40],
    unidad: { despues: ' almuerzos' },
  },
  {
    texto: (a: string, b: string) =>
      `Cada uno de los ${a} estudiantes de la jornada trae ${b} tapas para el proyecto de reciclaje. ¿Cuál de estos valores se acerca más al total de tapas?`,
    a: [300, 400, 500, 600],
    b: [20, 30, 40, 50],
    unidad: { despues: ' tapas' },
  },
];

function estimacionProducto(azar: Azar): Borrador {
  const ctx = elegir(azar, PRODUCTOS);
  const ra = elegir(azar, ctx.a);
  const rb = elegir(azar, ctx.b);
  const a = cercaDe(azar, ra);
  const b = cercaDe(azar, rb);
  const r = ra * rb;
  const producto = ([x, y]: number[]) => x * y;
  return {
    enunciado: ctx.texto(n(a), n(b)),
    respuesta: r,
    datos: { a, b },
    unidad: ctx.unidad,
    explicacion:
      `Redondea cada dato a una cifra: ${n(a)} ≈ ${n(ra)} y ${n(b)} ≈ ${n(rb)}. ${n(ra)} × ${n(rb)} = ${n(r)}; ` +
      `el valor exacto, ${n(a * b)}, está cerca. Atajo: multiplica las cifras (${n(ra / Math.pow(10, Math.floor(Math.log10(ra))))} × ${n(rb / Math.pow(10, Math.floor(Math.log10(rb))))}) y agrega los ceros.`,
    entero: true,
    minimo: 1,
    distractores: [
      distractorDeRedondeo(
        azar,
        [
          { valor: a, redondo: ra, escribir: n },
          { valor: b, redondo: rb, escribir: n },
        ],
        producto,
        r
      ),
      ...distractoresDeMagnitud(r),
    ],
  };
}

const COCIENTES = [
  {
    texto: (t: string, p: string) =>
      `Para la salida se recogieron ${t} entre ${p} familias, con aportes parecidos. ¿Cuál de estos valores se acerca más a lo que aportó cada familia?`,
    total: [300000, 400000, 500000, 600000, 800000],
    partes: [20, 30, 40, 50],
    dinero: true,
    unidad: PESOS,
  },
  {
    texto: (t: string, p: string) =>
      `La institución compró ${t} hojas para fotocopias y las reparte por igual entre ${p} cursos. ¿Cuál de estos valores se acerca más a las hojas de cada curso?`,
    total: [3000, 4000, 5000, 6000, 8000],
    partes: [20, 30, 40, 50],
    dinero: false,
    unidad: { despues: ' hojas' },
  },
];

function estimacionCociente(azar: Azar): Borrador {
  const ctx = elegir(azar, COCIENTES);
  const rt = elegir(azar, ctx.total);
  const rp = elegir(azar, ctx.partes.filter((p) => rt % p === 0));
  if (rp === undefined) throw new Regenerar();
  const total = ctx.dinero ? cercaDe(azar, rt / 100) * 100 : cercaDe(azar, rt);
  const partes = cercaDe(azar, rp);
  const r = rt / rp;
  const v = (x: number) => (ctx.dinero ? pesos(x) : n(x));
  return {
    enunciado: ctx.texto(v(total), n(partes)),
    respuesta: r,
    datos: { total, partes },
    unidad: ctx.unidad,
    explicacion:
      `Redondea a una cifra: ${v(total)} ≈ ${v(rt)} y ${n(partes)} ≈ ${n(rp)}. ${v(rt)} ÷ ${n(rp)} = ${v(r)}. ` +
      `Atajo: quita a los dos el mismo número de ceros antes de dividir.`,
    entero: true,
    minimo: 1,
    // Lo de cada uno no puede pasar del total.
    maximo: total - 1,
    distractores: [
      distractorDeRedondeo(
        azar,
        [
          { valor: total, redondo: rt, escribir: v },
          { valor: partes, redondo: rp, escribir: n },
        ],
        ([x, y]) => x / y,
        r
      ),
      ...distractoresDeMagnitud(r),
    ],
  };
}

function estimacionDecimal(azar: Azar): Borrador {
  if (azar() < 0.5) {
    const ra = elegir(azar, [3000, 4000, 5000]);
    const rb = elegir(azar, [4, 5, 6, 30]);
    const a = cercaDe(azar, ra / 10) * 10;
    const b = cercaDe(azar, rb, 1);
    const r = ra * rb;
    return {
      enunciado:
        `Un litro de leche para el restaurante escolar cuesta ${pesos(a)} y cada día se compran ${n(b)} litros. ` +
        `¿Cuál de estos valores se acerca más al gasto diario en leche?`,
      respuesta: r,
      datos: { variante: 0, a, b },
      unidad: PESOS,
      explicacion:
        `Redondea a una cifra: ${pesos(a)} ≈ ${pesos(ra)} y ${n(b)} ≈ ${n(rb)}. ${pesos(ra)} × ${n(rb)} = ${pesos(r)}; ` +
        `el valor exacto, ${pesos(a * b)}, está cerca. Atajo: el decimal se redondea al entero o a la decena más cercana antes de multiplicar.`,
      entero: true,
      minimo: 1,
      distractores: [
        distractorDeRedondeo(
          azar,
          [
            { valor: a, redondo: ra, escribir: pesos },
            { valor: b, redondo: rb, escribir: n },
          ],
          ([x, y]) => x * y,
          r
        ),
        ...distractoresDeMagnitud(r),
      ],
    };
  }
  const rp = elegir(azar, [10, 20, 30, 40, 50]);
  const rn = elegir(azar, [3000, 4000, 5000, 6000]);
  const p = cercaDe(azar, rp, 1);
  const base = cercaDe(azar, rn / 10) * 10;
  const r = (rp * rn) / 100;
  const atajo =
    rp === 50
      ? 'Atajo: el 50 % es la mitad.'
      : rp === 10
        ? 'Atajo: el 10 % es correr la coma un lugar.'
        : `Atajo: el 10 % es correr la coma un lugar, y el ${pct(rp)} es ${n(rp / 10)} veces eso.`;
  return {
    enunciado:
      `En el municipio hay ${n(base)} estudiantes de colegios oficiales y el ${pct(p)} recibe beca de transporte. ` +
      `¿Cuál de estos valores se acerca más al número de becados?`,
    respuesta: r,
    datos: { variante: 1, porcentaje: p, base },
    unidad: { despues: ' estudiantes' },
    explicacion:
      `Redondea a una cifra: ${pct(p)} ≈ ${pct(rp)} y ${n(base)} ≈ ${n(rn)}. El ${pct(rp)} de ${n(rn)} es ${n(r)}; ` +
      `el valor exacto, ${n((p * base) / 100)}, está cerca. ${atajo}`,
    entero: true,
    minimo: 1,
    // Los becados no pueden ser más que los estudiantes.
    maximo: base - 1,
    distractores: [
      distractorDeRedondeo(
        azar,
        [
          { valor: p, redondo: rp, escribir: pct },
          { valor: base, redondo: rn, escribir: n },
        ],
        ([x, y]) => (x * y) / 100,
        r
      ),
      ...distractoresDeMagnitud(r),
    ],
  };
}

function estimacion(nivel: NivelCalculo, azar: Azar): Borrador {
  if (nivel === 1) return estimacionProducto(azar);
  if (nivel === 2) return estimacionCociente(azar);
  return estimacionDecimal(azar);
}

// ---------------------------------------------------------------------------
// API.

const GENERADORES: Record<TipoCalculo, (nivel: NivelCalculo, azar: Azar) => Borrador> = {
  porcentaje,
  fraccion,
  proporcion,
  'regla-de-tres': reglaDeTres,
  promedio,
  estimacion,
};

const INTENTOS = 500;

export function generarEjercicio(tipo: TipoCalculo, nivel: NivelCalculo, azar: () => number): Ejercicio {
  for (let i = 0; i < INTENTOS; i++) {
    try {
      const e = armar(tipo, nivel, GENERADORES[tipo](nivel, azar), azar);
      if (e) return e;
    } catch (err) {
      if (!(err instanceof Regenerar)) throw err;
    }
  }
  throw new Error(`No se pudo generar un ejercicio de ${tipo}, nivel ${nivel}`);
}

/** Reparte los tipos de forma cíclica, después de barajarlos, sin repetir enunciados. */
export function generarRonda(nivel: NivelCalculo, azar: () => number, cuantos = 10): Ejercicio[] {
  const tipos = barajar(TIPOS_CALCULO, azar);
  const vistos = new Set<string>();
  const ronda: Ejercicio[] = [];
  for (let i = 0; i < cuantos; i++) {
    const tipo = tipos[i % tipos.length];
    let e = generarEjercicio(tipo, nivel, azar);
    for (let k = 0; k < 50 && vistos.has(e.enunciado); k++) e = generarEjercicio(tipo, nivel, azar);
    if (vistos.has(e.enunciado)) throw new Error(`No se pudo evitar un enunciado repetido de ${tipo}`);
    vistos.add(e.enunciado);
    ronda.push(e);
  }
  return ronda;
}

/** Sube con 80 % de aciertos dentro de la meta de tiempo; baja con 50 % o menos. */
export function siguienteNivel(
  nivel: NivelCalculo,
  ronda: { aciertos: number; total: number; msPromedio: number }
): NivelCalculo {
  if (ronda.total <= 0) return nivel;
  const tasa = ronda.aciertos / ronda.total;
  if (tasa >= 0.8 && ronda.msPromedio <= METAS_CALCULO[nivel] * 1000) return Math.min(nivel + 1, 3) as NivelCalculo;
  if (tasa <= 0.5) return Math.max(nivel - 1, 1) as NivelCalculo;
  return nivel;
}

/** Lo que muestra la pantalla de resultado de una ronda. */
export interface ResultadoRonda {
  aciertos: number;
  total: number;
  msPromedio: number;
  nivelJugado: NivelCalculo;
  nivelNuevo: NivelCalculo;
}

/**
 * Segundos por ejercicio para mostrar, redondeados. Si el ritmo pasa la meta por menos de medio
 * segundo, el redondeo diría el mismo número que la meta; entonces se muestra la décima hacia arriba.
 */
export function segundosDeRonda(ms: number, metaSegundos: number): string {
  const redondo = Math.round(ms / 1000);
  if (ms > metaSegundos * 1000 && redondo <= metaSegundos) return formatearNumero(Math.ceil(ms / 100) / 10);
  return formatearNumero(redondo);
}

/** El porqué del nivel nuevo, con los números de la ronda. */
export function motivoDeNivel(r: ResultadoRonda): string {
  const { aciertos, total, nivelJugado, nivelNuevo } = r;
  const meta = METAS_CALCULO[nivelJugado];
  const ritmo = `${segundosDeRonda(r.msPromedio, meta)} s por ejercicio`;
  const tope = nivelJugado === 3;
  if (nivelNuevo > nivelJugado) return `Subes al nivel ${nivelNuevo}: acertaste ${aciertos} de ${total} en ${ritmo}.`;
  if (nivelNuevo < nivelJugado) {
    return `Bajas al nivel ${nivelNuevo}: acertaste ${aciertos} de ${total}; con la mitad o menos conviene afianzar el nivel anterior.`;
  }
  const enMeta = r.msPromedio <= meta * 1000;
  if (tope && aciertos / total >= 0.8 && enMeta) {
    return `Sigues en el nivel 3, el más alto: acertaste ${aciertos} de ${total} en ${ritmo}.`;
  }
  if (aciertos / total >= 0.8) {
    const regla = tope
      ? 'El nivel 3 es el más alto: la meta es acertar al menos el 80 % dentro de ese tiempo.'
      : 'Para subir hay que acertar al menos el 80 % dentro de la meta.';
    return `Te quedas en el nivel ${nivelJugado}: acertaste ${aciertos} de ${total}, pero en ${ritmo} y la meta es ${meta} s. ${regla}`;
  }
  const regla = tope
    ? `La meta del nivel más alto es acertar al menos el 80 % en ${meta} s por ejercicio o menos.`
    : `Para subir hay que acertar al menos el 80 % en ${meta} s por ejercicio o menos.`;
  return `Te quedas en el nivel ${nivelJugado}: acertaste ${aciertos} de ${total}. ${regla}`;
}

// ---------------------------------------------------------------------------
// Progreso, en localStorage. No se mezcla con el dominio del banco.

export interface ProgresoCalculo {
  nivel: NivelCalculo;
  rondas: { fecha: string; nivel: NivelCalculo; aciertos: number; total: number; msPromedio: number }[];
}

const MAX_RONDAS = 20;

const esquemaNivel = z.union([z.literal(1), z.literal(2), z.literal(3)]);

const esquemaRonda = z
  .object({
    fecha: z.string().min(1),
    nivel: esquemaNivel,
    aciertos: z.number().int().nonnegative(),
    total: z.number().int().positive(),
    msPromedio: z.number().nonnegative(),
  })
  .refine((r) => r.aciertos <= r.total);

const esquemaProgreso = z.object({
  nivel: esquemaNivel,
  rondas: z.array(esquemaRonda),
});

export { claveCalculo };

function progresoInicial(): ProgresoCalculo {
  return { nivel: 1, rondas: [] };
}

/** Sin almacén, sin valor, ilegible o inválido: se empieza en el nivel 1. */
export function leerProgresoCalculo(almacen: Pick<Storage, 'getItem'> | null, prefijo: string): ProgresoCalculo {
  if (!almacen) return progresoInicial();
  try {
    const crudo = almacen.getItem(claveCalculo(prefijo));
    if (crudo === null) return progresoInicial();
    const res = esquemaProgreso.safeParse(JSON.parse(crudo));
    if (!res.success) return progresoInicial();
    return { nivel: res.data.nivel, rondas: res.data.rondas.slice(-MAX_RONDAS) };
  } catch {
    return progresoInicial();
  }
}

/**
 * Agrega la ronda, guarda las últimas 20 y calcula el nivel nuevo con `siguienteNivel`.
 * Devuelve el progreso aunque no pueda guardarlo. Una ronda inválida no cambia nada.
 */
export function guardarRonda(
  almacen: Pick<Storage, 'getItem' | 'setItem'> | null,
  prefijo: string,
  ronda: ProgresoCalculo['rondas'][number]
): ProgresoCalculo {
  const actual = leerProgresoCalculo(almacen, prefijo);
  const res = esquemaRonda.safeParse(ronda);
  if (!res.success) return actual;
  const nuevo: ProgresoCalculo = {
    nivel: siguienteNivel(res.data.nivel, res.data),
    rondas: [...actual.rondas, res.data].slice(-MAX_RONDAS),
  };
  if (almacen) {
    try {
      almacen.setItem(claveCalculo(prefijo), JSON.stringify(nuevo));
    } catch {
      // Sin almacenamiento la ronda cuenta igual; solo no se recuerda.
    }
  }
  return nuevo;
}
