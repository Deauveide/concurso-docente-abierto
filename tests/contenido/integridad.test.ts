import { existsSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import type { DatosOpec } from '../../concursos/docente-2026/lib/entidades';
import {
  crearEsquemas,
  esquemaFuente,
  validarCarpetaPieza,
  validarReglasPieza,
  validarReglasPregunta,
} from '../../src/lib/esquemas';
import type { EntrenamientoPaquete } from '../../src/motor/entrenamiento';
import type { Paquete } from '../../src/motor/paquete';
import { contenidoDe, leerFrontmatter, leerYaml, paquetesConContenido, type Registro } from './leer-contenido';
import { correctaEsLaIntermedia, correctaEsLaMasCorta, correctaEsLaMasLarga, medirAtajos, medirPistas, TRUCOS, UMBRALES_ATAJOS, UMBRALES_PISTAS } from './pistas';

/** Con menos preguntas que estas, un componente no da para medir las pistas de forma. */
const MINIMO_PARA_MEDIR_PISTAS = 6;

/**
 * Componentes (`paquete/componente`) que superan el umbral de la correcta de largo intermedio y todavía no se corrigen.
 * La prueba falla si uno de ellos ya cumple, para obligar a retirar la excepción.
 */
const INTERMEDIA_POR_AUDITAR = new Set<string>([]);

type EntrenamientoDelPaquete = Pick<EntrenamientoPaquete<string>, 'EJES_REFERENCIA' | 'FORMATO_PRUEBA'>;
type PaqueteConContenido = { id: string; PAQUETE: Paquete; entrenamiento: EntrenamientoDelPaquete };

/**
 * Cada paquete se importa por su ruta, no con `@concurso`, que en vitest siempre apunta al docente:
 * así cada uno se revisa con sus propios componentes, contextos, ejes y formato.
 */
const PAQUETES: PaqueteConContenido[] = await Promise.all(
  paquetesConContenido().map(async (id) => ({
    id,
    PAQUETE: (await import(`../../concursos/${id}/paquete.ts`)).PAQUETE as Paquete,
    entrenamiento: (await import(`../../concursos/${id}/entrenamiento.ts`)) as EntrenamientoDelPaquete,
  }))
);

/** Las piezas de contenido de un paquete, por colección. */
function piezasDe(id: string) {
  const contenido = contenidoDe(id);
  return {
    fuentes: leerYaml(`${contenido}/fuentes`),
    lecciones: leerFrontmatter(`${contenido}/lecciones`),
    fichas: leerFrontmatter(`${contenido}/fichas`),
    preguntas: leerYaml(`${contenido}/preguntas`),
    casos: leerYaml(`${contenido}/casos`),
    tarjetas: leerYaml(`${contenido}/tarjetas`),
  };
}

describe.each(PAQUETES)('integridad del contenido de $id', ({ id: idPaquete, PAQUETE, entrenamiento }) => {
  const { EJES_REFERENCIA, FORMATO_PRUEBA } = entrenamiento;
  const { esquemaLeccion, esquemaFicha, esquemaPregunta, esquemaCaso, esquemaTarjeta } = crearEsquemas(PAQUETE);
  const porArea = PAQUETE.componentes.filter((c) => c.porArea).map((c) => c.id);
  const { fuentes, lecciones, fichas, preguntas, casos, tarjetas } = piezasDe(idPaquete);
  const idsFuentes = new Set(fuentes.map((f) => f.id));
  const casosMap = new Map(casos.map((c) => [c.id, c.datos as Record<string, unknown>]));

  it('toda fuente cumple el esquema', () => {
    expect(fuentes.length).toBeGreaterThan(0);
    for (const { id, datos } of fuentes) {
      const resultado = esquemaFuente.safeParse(datos);
      expect(resultado.success, `fuente ${id}: ${resultado.error?.message}`).toBe(true);
    }
  });

  it('toda lección cumple el esquema y las reglas', () => {
    for (const { id, datos } of lecciones) {
      const resultado = esquemaLeccion.safeParse(datos);
      expect(resultado.success, `lección ${id}: ${resultado.error?.message}`).toBe(true);
      if (resultado.success) expect(validarReglasPieza(resultado.data), `lección ${id}`).toEqual([]);
    }
  });

  it('toda ficha cumple el esquema y las reglas', () => {
    for (const { id, datos } of fichas) {
      const resultado = esquemaFicha.safeParse(datos);
      expect(resultado.success, `ficha ${id}: ${resultado.error?.message}`).toBe(true);
      if (resultado.success) expect(validarReglasPieza(resultado.data), `ficha ${id}`).toEqual([]);
    }
  });

  it('toda pregunta cumple el esquema y las reglas', () => {
    for (const { id, datos } of preguntas) {
      const res = esquemaPregunta.safeParse(datos);
      expect(res.success, `pregunta ${id}: ${res.error?.message}`).toBe(true);
      if (res.success) {
        expect(validarReglasPieza(res.data), `pregunta ${id}`).toEqual([]);
        expect(validarReglasPregunta(res.data), `pregunta ${id}`).toEqual([]);
      }
    }
  });

  it('todo caso cumple el esquema y las reglas', () => {
    for (const { id, datos } of casos) {
      const res = esquemaCaso.safeParse(datos);
      expect(res.success, `caso ${id}: ${res.error?.message}`).toBe(true);
      if (res.success) {
        expect(validarReglasPieza(res.data), `caso ${id}`).toEqual([]);
      }
    }
  });

  it('toda tarjeta cumple el esquema y las reglas', () => {
    for (const { id, datos } of tarjetas) {
      const res = esquemaTarjeta.safeParse(datos);
      expect(res.success, `tarjeta ${id}: ${res.error?.message}`).toBe(true);
      if (res.success) {
        expect(validarReglasPieza(res.data), `tarjeta ${id}`).toEqual([]);
      }
    }
  });

  it('toda referencia a fuentes existe', () => {
    for (const { id, datos } of [...lecciones, ...fichas, ...preguntas, ...casos, ...tarjetas]) {
      const pieza = datos as { fuentes?: string[]; acuerdo?: string };
      for (const fuente of pieza.fuentes ?? []) {
        expect(idsFuentes.has(fuente), `${id} cita la fuente inexistente "${fuente}"`).toBe(true);
      }
      if (pieza.acuerdo !== undefined) {
        expect(idsFuentes.has(pieza.acuerdo), `${id} cita el acuerdo inexistente "${pieza.acuerdo}"`).toBe(true);
      }
    }
  });

  it('todo caso citado existe y es del mismo componente', () => {
    for (const { id, datos } of preguntas) {
      const p = datos as { caso?: string; componente?: string };
      if (p.caso) {
        expect(casosMap.has(p.caso), `pregunta ${id} cita el caso inexistente "${p.caso}"`).toBe(true);
        const c = casosMap.get(p.caso);
        if (c) {
          expect(c.componente, `pregunta ${id} y caso ${p.caso} tienen diferente componente`).toBe(p.componente);
        }
      }
    }
  });

  it('todo caso tiene preguntas según el formato', () => {
    const preguntasPorCaso = new Map<string, number>();
    for (const { datos } of preguntas) {
      const p = datos as { caso?: string };
      if (p.caso) {
        preguntasPorCaso.set(p.caso, (preguntasPorCaso.get(p.caso) ?? 0) + 1);
      }
    }
    for (const { id } of casos) {
      const cant = preguntasPorCaso.get(id) ?? 0;
      expect(cant, `caso ${id} no tiene preguntas`).toBeGreaterThan(0);
      if (FORMATO_PRUEBA.preguntasPorCaso) {
        expect(cant, `caso ${id} tiene ${cant} preguntas, fuera del rango`).toBeGreaterThanOrEqual(
          FORMATO_PRUEBA.preguntasPorCaso.min
        );
        expect(cant, `caso ${id} tiene ${cant} preguntas, fuera del rango`).toBeLessThanOrEqual(
          FORMATO_PRUEBA.preguntasPorCaso.max
        );
      }
    }
  });

  it('toda pregunta respeta el formato', () => {
    for (const { id, datos } of preguntas) {
      const p = datos as { opciones: unknown[]; caso?: string };
      expect(
        p.opciones.length,
        `pregunta ${id} tiene ${p.opciones.length} opciones, se esperaban ${FORMATO_PRUEBA.opcionesPorPregunta}`
      ).toBe(FORMATO_PRUEBA.opcionesPorPregunta);
      if (FORMATO_PRUEBA.soloConCaso) {
        expect(Boolean(p.caso), `pregunta ${id} debe tener un caso asociado`).toBe(true);
      }
    }
  });

  it('la carpeta de cada pieza coincide con su componente y las de un componente por área declaran su área', () => {
    for (const { id, datos } of [...preguntas, ...casos, ...tarjetas]) {
      expect(validarCarpetaPieza(id, datos as { componente: string; area?: unknown }, porArea)).toEqual([]);
    }
  });

  it('todo eje de una pregunta existe en los ejes de referencia de su componente', () => {
    const porComponente = EJES_REFERENCIA.porComponente as Record<string, { id: string }[]>;
    for (const { id, datos } of preguntas) {
      const p = datos as { componente: string; ejes?: string[] };
      const validos = new Set((porComponente[p.componente] ?? []).map((e) => e.id));
      for (const eje of p.ejes ?? []) {
        expect(validos.has(eje), `pregunta ${id} usa el eje "${eje}", que no está en EJES_REFERENCIA.porComponente["${p.componente}"]`).toBe(true);
      }
    }
  });

  it('la lección que explica una pieza existe, es de su componente y completa su tema', () => {
    type PiezaConLeccion = { componente: string; leccion?: string; dificultad?: number };
    const componenteDe = new Map(lecciones.map((l) => [l.id, (l.datos as PiezaConLeccion).componente]));
    for (const { id, datos } of [...preguntas, ...tarjetas]) {
      const p = datos as PiezaConLeccion;
      if (p.leccion === undefined) continue;
      expect(componenteDe.get(p.leccion), `${id} cita la lección "${p.leccion}", que no existe o es de otro componente`).toBe(p.componente);
    }
    const enlazadas = (registros: Registro[], leccion: string) =>
      registros.map((r) => r.datos as PiezaConLeccion).filter((d) => d.leccion === leccion);
    for (const leccion of componenteDe.keys()) {
      const propias = enlazadas(preguntas, leccion);
      if (propias.length === 0) continue;
      expect(propias.length, `${leccion}: preguntas`).toBeGreaterThanOrEqual(12);
      const dificiles = propias.filter((p) => p.dificultad === 3).length;
      expect(dificiles / propias.length, `${leccion}: proporción de nivel 3`).toBeGreaterThanOrEqual(0.5);
      const suyas = enlazadas(tarjetas, leccion).length;
      expect(suyas, `${leccion}: tarjetas`).toBeGreaterThanOrEqual(5);
      expect(suyas, `${leccion}: tarjetas`).toBeLessThanOrEqual(8);
    }
  });

  it('la lección con preguntas enlazadas enseña, da un ejemplo resuelto y trae su práctica', () => {
    const enlazadas = new Set(preguntas.map((p) => (p.datos as { leccion?: string }).leccion).filter(Boolean));
    for (const id of enlazadas) {
      const mdx = readFileSync(`${contenidoDe(idPaquete)}/lecciones/${id}.mdx`, 'utf8').replaceAll('\r\n', '\n');
      const cuerpo = mdx.replace(/^---\n[\s\S]*?\n---\n/, '').replace(/^import .*$/gm, '');
      expect([...cuerpo.matchAll(/^## (.+)$/gm)].map((m) => m[1]), id).toEqual([
        'Para qué te sirve',
        'La idea en corto',
        'Ejemplo resuelto',
        'Errores frecuentes',
        'Ahora tú',
        'Para recordar',
      ]);
      const palabras = cuerpo.replace(/<[^>]+>/g, ' ').match(/[\p{L}\p{N}]+(?:[.,][\p{N}]+)*/gu)?.length ?? 0;
      expect(palabras, `${id}: palabras`).toBeGreaterThanOrEqual(900);
      expect(palabras, `${id}: palabras`).toBeLessThanOrEqual(1400);
      const recordar = cuerpo.split('## Para recordar')[1].match(/^- /gm)?.length ?? 0;
      expect(recordar, `${id}: viñetas de «Para recordar»`).toBeGreaterThan(0);
      expect(recordar, `${id}: viñetas de «Para recordar»`).toBeLessThanOrEqual(5);
      expect(cuerpo, `${id}: le falta su práctica`).toMatch(new RegExp(`<AhoraTu[^>]* leccion="${id}"`));
    }
  });

  it('ningún componente se deja adivinar por la opción más amable ni por la más precisa', () => {
    type PreguntaConAtajos = Parameters<typeof medirAtajos>[0][number] & { componente: string };
    const fallas: string[] = [];
    for (const componente of new Set(preguntas.map((p) => (p.datos as PreguntaConAtajos).componente))) {
      const propias = preguntas
        .map(({ id, datos }) => ({ id, ...(datos as PreguntaConAtajos) }))
        .filter((p) => p.componente === componente);
      const medida = medirAtajos(propias);
      for (const truco of TRUCOS) {
        const { declaradas, aciertos, proporcion } = medida[truco];
        if (declaradas < UMBRALES_ATAJOS.minimo) continue;
        if (proporcion >= UMBRALES_ATAJOS.desde && proporcion <= UMBRALES_ATAJOS.hasta) continue;
        const ids = propias.filter((p) => p.atajos?.[truco] === p.clave).map((p) => p.id.split('/').pop());
        fallas.push(`${componente}: «la más ${truco}» acierta ${aciertos} de ${declaradas} (${ids.join(', ')})`);
      }
    }
    expect(fallas).toEqual([]);
  });

  it('ningún componente se deja adivinar por la forma', () => {
    type PreguntaConForma = Parameters<typeof medirPistas>[0][number] & { componente: string };
    const porComponente = new Map<string, { id: string; datos: PreguntaConForma }[]>();
    for (const { id, datos } of preguntas) {
      const p = datos as PreguntaConForma;
      porComponente.set(p.componente, [...(porComponente.get(p.componente) ?? []), { id, datos: p }]);
    }
    for (const [componente, propias] of porComponente) {
      if (propias.length < MINIMO_PARA_MEDIR_PISTAS) continue;
      const medida = medirPistas(propias.map((p) => p.datos));
      const masLargas = propias.filter((p) => correctaEsLaMasLarga(p.datos)).map((p) => p.id);
      const detalle = `${componente}: la correcta es la más larga en ${masLargas.length} de ${propias.length} (${masLargas.join(', ')})`;
      expect(medida.proporcionMasLarga, `${detalle}; proporción`).toBeLessThan(UMBRALES_PISTAS.proporcionMasLarga);
      const masCortas = propias.filter((p) => correctaEsLaMasCorta(p.datos)).map((p) => p.id);
      expect(
        medida.proporcionMasCorta,
        `${componente}: la correcta es la más corta en ${masCortas.length} de ${propias.length} (${masCortas.join(', ')})`,
      ).toBeLessThan(UMBRALES_PISTAS.proporcionMasCorta);
      expect(medida.mediaLargoRelativo, `${detalle}; largo relativo medio`).toBeLessThan(UMBRALES_PISTAS.mediaLargoRelativo);
      for (const [letra, fraccion] of Object.entries(medida.repartoClave)) {
        expect(fraccion, `${componente}: la clave «${letra}» se repite demasiado`).toBeLessThan(UMBRALES_PISTAS.repartoClaveMax);
      }
      const deTres = propias.filter((p) => p.datos.opciones.length === 3).length;
      const intermedias = propias.filter((p) => correctaEsLaIntermedia(p.datos)).map((p) => p.id);
      const detalleIntermedia = `${componente}: la correcta es la de largo intermedio en ${intermedias.length} de ${deTres} preguntas de tres opciones (${intermedias.join(', ')})`;
      if (!INTERMEDIA_POR_AUDITAR.has(`${idPaquete}/${componente}`)) {
        expect(medida.proporcionIntermedia, detalleIntermedia).toBeLessThan(UMBRALES_PISTAS.proporcionIntermedia);
      } else {
        // Una excepción que ya no hace falta se retira: si el componente cumple, esta verificación falla.
        expect(
          medida.proporcionIntermedia,
          `${detalleIntermedia}: ya cumple el umbral, así que hay que retirarlo de INTERMEDIA_POR_AUDITAR`,
        ).toBeGreaterThanOrEqual(UMBRALES_PISTAS.proporcionIntermedia);
      }
    }
    // Una excepción que no nombra un componente medido de este paquete está mal escrita o sobra.
    const medidos = new Set(
      [...porComponente].filter(([, propias]) => propias.length >= MINIMO_PARA_MEDIR_PISTAS).map(([c]) => `${idPaquete}/${c}`),
    );
    for (const entrada of INTERMEDIA_POR_AUDITAR) {
      if (!entrada.startsWith(`${idPaquete}/`)) continue;
      expect(medidos.has(entrada), `${entrada} está en INTERMEDIA_POR_AUDITAR, pero no es un componente medido`).toBe(true);
    }
  });
});

describe('INTERMEDIA_POR_AUDITAR', () => {
  it('solo nombra paquetes que existen', () => {
    const ids = new Set(PAQUETES.map((p) => p.id));
    for (const entrada of INTERMEDIA_POR_AUDITAR) {
      expect(ids.has(entrada.split('/')[0]), `${entrada}: el paquete no existe`).toBe(true);
    }
  });
});

type PiezaSemilla = { componente?: string; dificultad?: number; contextos?: string[]; ejes?: string[] };

/** Mínimos del contenido semilla de un componente de un paquete. */
function metaSemilla(idPaquete: string, componente: string, meta: { preguntas: number; tarjetas: number; contextos: number }): void {
  const { preguntas, casos, tarjetas } = piezasDe(idPaquete);
  const paquete = PAQUETES.find((p) => p.id === idPaquete);
  if (!paquete) throw new Error(`falta el paquete ${idPaquete} en concursos/`);
  const { EJES_REFERENCIA } = paquete.entrenamiento;
  it(`semilla de ${componente}`, () => {
    const delComponente = (registros: Registro[]) =>
      registros.map((r) => r.datos as PiezaSemilla).filter((d) => d.componente === componente);
    const propias = delComponente(preguntas);
    expect(propias.length, `${componente}: preguntas`).toBeGreaterThanOrEqual(meta.preguntas);
    for (const nivel of [1, 2, 3]) {
      const n = propias.filter((p) => p.dificultad === nivel).length;
      expect(n, `${componente}: preguntas de dificultad ${nivel}`).toBeGreaterThanOrEqual(3);
    }
    expect(delComponente(tarjetas).length, `${componente}: tarjetas`).toBeGreaterThanOrEqual(meta.tarjetas);
    const contextos = new Set([...propias, ...delComponente(casos)].flatMap((p) => p.contextos ?? []));
    expect(contextos.size, `${componente}: contextos distintos`).toBeGreaterThanOrEqual(meta.contextos);
    const ejesCubiertos = new Set(propias.flatMap((p) => p.ejes ?? []));
    for (const eje of EJES_REFERENCIA.porComponente[componente] ?? []) {
      expect(ejesCubiertos.has(eje.id), `${componente}: ninguna pregunta cubre el eje "${eje.id}"`).toBe(true);
    }
    expect(
      existsSync(`${contenidoDe(idPaquete)}/lecciones/aprende/${componente}/que-evalua.mdx`),
      `${componente}: falta la lección aprende/${componente}/que-evalua.mdx`
    ).toBe(true);
  });
}

// Solo del docente: sus fichas de entidades salen de la OPEC de Lengua Castellana y su contenido semilla
// tiene mínimos por componente (proceso común de las Tasks 10 a 14).
describe('docente-2026: OPEC y contenido semilla', () => {
  const { fichas } = piezasDe('docente-2026');
  const opec = JSON.parse(readFileSync('concursos/docente-2026/datos/opec-lengua-castellana.json', 'utf8')) as DatosOpec;
  const slugsOpec = new Set(opec.entidades.map((e) => e.slug));

  it('todo slug de ficha existe en los datos de la OPEC', () => {
    for (const { id, datos } of fichas) {
      const { slug } = datos as { slug?: string };
      expect(slugsOpec.has(slug ?? ''), `ficha ${id}: el slug "${slug}" no está en opec-lengua-castellana.json`).toBe(true);
    }
  });

  metaSemilla('docente-2026', 'lectura-critica', { preguntas: 12, tarjetas: 5, contextos: 3 });
  metaSemilla('docente-2026', 'razonamiento-cuantitativo', { preguntas: 26, tarjetas: 5, contextos: 4 });
  metaSemilla('docente-2026', 'competencias-blandas', { preguntas: 30, tarjetas: 12, contextos: 5 });
  metaSemilla('docente-2026', 'pedagogico', { preguntas: 33, tarjetas: 10, contextos: 5 });
  metaSemilla('docente-2026', 'disciplinar', { preguntas: 12, tarjetas: 10, contextos: 4 });
});

describe('car-2026: contenido semilla', () => {
  metaSemilla('car-2026', 'comportamentales', { preguntas: 24, tarjetas: 10, contextos: 3 });
  metaSemilla('car-2026', 'base-comun', { preguntas: 36, tarjetas: 20, contextos: 5 });
  metaSemilla('car-2026', 'territorio-ambiente', { preguntas: 18, tarjetas: 10, contextos: 3 });

  // Las diez competencias del Decreto 815 de 2018 (comunes y del nivel profesional) se practican todas.
  it('cada competencia comportamental tiene al menos dos preguntas', () => {
    const { preguntas } = piezasDe('car-2026');
    const cuenta = new Map<string, number>();
    for (const { datos } of preguntas) {
      const p = datos as { componente: string; ejes?: string[] };
      if (p.componente !== 'comportamentales') continue;
      for (const eje of p.ejes ?? []) cuenta.set(eje, (cuenta.get(eje) ?? 0) + 1);
    }
    expect(cuenta.size).toBe(10);
    for (const [eje, n] of cuenta) expect(n, eje).toBeGreaterThanOrEqual(2);
  });
});
