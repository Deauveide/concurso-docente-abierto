import { describe, expect, it } from 'vitest';
import { crearAzar } from '../../src/lib/azar';
import { formatearNumero } from '../../src/lib/numeros';
import {
  METAS_CALCULO,
  TIPOS_CALCULO,
  claveCalculo,
  fraccionDe,
  generarEjercicio,
  generarRonda,
  guardarRonda,
  leerProgresoCalculo,
  media,
  motivoDeNivel,
  segundosDeRonda,
  mediaPonderada,
  porcentajeDe,
  reglaDeTresDirecta,
  reglaDeTresInversa,
  siguienteNivel,
  type Ejercicio,
  type NivelCalculo,
  type ProgresoCalculo,
  type TipoCalculo,
} from '../../src/lib/calculo-rapido';

const NIVELES: NivelCalculo[] = [1, 2, 3];
const SEMILLAS = 500;

/** Redondea a centésimas para comparar sin el ruido de la coma flotante. */
function c2(x: number): number {
  return Math.round(x * 100) / 100;
}

function tieneHasta2Decimales(x: number): boolean {
  return Math.abs(x * 100 - Math.round(x * 100)) < 1e-6;
}

/** Redondeo a una cifra significativa, la regla de las estimaciones. */
function unaCifra(x: number): number {
  const potencia = Math.pow(10, Math.floor(Math.log10(x)));
  return c2(Math.round(x / potencia) * potencia);
}

/** Recalcula la respuesta desde `datos`, sin usar el módulo. */
function recalcular(e: Ejercicio): number {
  const d = e.datos;
  switch (e.tipo) {
    case 'porcentaje':
      if (e.nivel < 3) return (d.base * d.porcentaje) / 100;
      if (d.variante === 0) return (d.base * (100 + d.cambio1) * (100 + d.cambio2)) / 10000;
      return (d.base * d.porcentaje1 * d.porcentaje2) / 10000;
    case 'fraccion':
      if (e.nivel < 3) return (d.base * d.numerador) / d.denominador;
      return (
        (d.base * (d.denominador1 - d.numerador1) * (d.denominador2 - d.numerador2)) /
        (d.denominador1 * d.denominador2)
      );
    case 'proporcion':
      if (e.nivel === 1) return (d.conocido * d.b) / d.a;
      if (e.nivel === 2) return (d.total * d.a) / (d.a + d.b);
      return (d.total * [d.a, d.b, d.c][d.pedido - 1]) / (d.a + d.b + d.c);
    case 'regla-de-tres':
      if (e.nivel < 3) return (d.valor1 * d.cantidad2) / d.cantidad1;
      return (d.valor1 * d.cantidad1) / d.cantidad2;
    case 'promedio': {
      if (e.nivel < 3) {
        let suma = 0;
        for (let i = 1; i <= d.n; i++) suma += d[`dato${i}`];
        return suma / d.n;
      }
      let total = 0;
      for (let i = 1; i <= d.n; i++) total += d[`nota${i}`] * d[`peso${i}`];
      return total / 100;
    }
    case 'estimacion':
      if (e.nivel === 1) return unaCifra(d.a) * unaCifra(d.b);
      if (e.nivel === 2) return unaCifra(d.total) / unaCifra(d.partes);
      if (d.variante === 0) return unaCifra(d.a) * unaCifra(d.b);
      return (unaCifra(d.porcentaje) * unaCifra(d.base)) / 100;
  }
}

/** Separa la unidad del número: «$ 15.000», «27 estudiantes» o «3,6». */
const FORMA_OPCION = /^(?:\$ )?(\d{1,3}(?:\.\d{3})*(?:,\d{1,2})?)(?: [a-záéíóúñ ]+)?$/;

function valorDeOpcion(texto: string): number {
  const m = FORMA_OPCION.exec(texto);
  if (!m) throw new Error(`opción con forma inesperada: «${texto}»`);
  return Number(m[1].replace(/\./g, '').replace(',', '.'));
}

function numeroDeOpcion(texto: string): string {
  return FORMA_OPCION.exec(texto)?.[1] ?? '';
}

function revisarTexto(texto: string): void {
  expect(texto).not.toMatch(/NaN|Infinity|undefined|null/);
  // Más de 2 decimales con coma, o un punto usado como coma decimal.
  expect(texto).not.toMatch(/\d,\d{3}/);
  expect(texto).not.toMatch(/\d\.\d{1,2}(?!\d)/);
}

const muestras = new Map<string, Ejercicio[]>();

/** 500 ejercicios por tipo y nivel, con semillas fijas; se generan una sola vez. */
function muestra(tipo: TipoCalculo, nivel: NivelCalculo): Ejercicio[] {
  const clave = `${tipo}-${nivel}`;
  let lista = muestras.get(clave);
  if (!lista) {
    lista = [];
    for (let s = 1; s <= SEMILLAS; s++) lista.push(generarEjercicio(tipo, nivel, crearAzar(s * 7919 + nivel)));
    muestras.set(clave, lista);
  }
  return lista;
}

describe('generarEjercicio', () => {
  for (const tipo of TIPOS_CALCULO) {
    for (const nivel of NIVELES) {
      it(`cada ejercicio es correcto por construcción: ${tipo}, nivel ${nivel}`, () => {
        for (const e of muestra(tipo, nivel)) {
          expect(e.tipo).toBe(tipo);
          expect(e.nivel).toBe(nivel);
          expect(e.id).toMatch(/\S/);
          expect(e.opciones.map((o) => o.id)).toEqual(['a', 'b', 'c']);

          const textos = e.opciones.map((o) => o.texto);
          expect(new Set(textos).size).toBe(3);
          expect(e.opciones.filter((o) => o.id === e.clave)).toHaveLength(1);

          expect(Number.isFinite(e.respuesta)).toBe(true);
          expect(e.respuesta).toBeGreaterThan(0);
          expect(tieneHasta2Decimales(e.respuesta)).toBe(true);
          expect(e.respuesta).toBeCloseTo(c2(recalcular(e)), 9);
          for (const v of Object.values(e.datos)) expect(Number.isFinite(v)).toBe(true);

          const clave = e.opciones.find((o) => o.id === e.clave)!;
          expect(numeroDeOpcion(clave.texto)).toBe(formatearNumero(e.respuesta));

          const unidades = new Set(textos.map((t) => t.replace(FORMA_OPCION.exec(t)?.[1] ?? '', '#')));
          expect(unidades.size).toBe(1);
          for (const t of textos) {
            const v = valorDeOpcion(t);
            expect(Number.isFinite(v)).toBe(true);
            expect(v).toBeGreaterThan(0);
          }

          revisarTexto(e.enunciado);
          revisarTexto(e.explicacion);
          expect(e.explicacion).toContain(formatearNumero(e.respuesta));
        }
      });
    }
  }

  it('es determinista con la misma semilla', () => {
    for (const tipo of TIPOS_CALCULO) {
      expect(generarEjercicio(tipo, 2, crearAzar(11))).toEqual(generarEjercicio(tipo, 2, crearAzar(11)));
    }
  });
});

describe('la clave no se deja adivinar por su forma', () => {
  for (const tipo of TIPOS_CALCULO) {
    for (const nivel of NIVELES) {
      it(`${tipo}, nivel ${nivel}: ni la posición de valor ni la letra se concentran`, () => {
        const posiciones = [0, 0, 0];
        const letras: Record<string, number> = { a: 0, b: 0, c: 0 };
        const lista = muestra(tipo, nivel);
        for (const e of lista) {
          const valores = e.opciones.map((o) => valorDeOpcion(o.texto)).sort((x, y) => x - y);
          posiciones[valores.indexOf(e.respuesta)]++;
          letras[e.clave]++;
        }
        for (const p of posiciones) expect(p / lista.length).toBeLessThanOrEqual(0.6);
        for (const l of Object.values(letras)) expect(l / lista.length).toBeGreaterThanOrEqual(0.2);
      });
    }
  }
});

// ---------------------------------------------------------------------------
// Ronda 1 de revisión: cada distractor nombra el error que de verdad lo produce.

const NOTA = /Si marcaste (.+?): (.*?) \(([^()]+)\)\.(?= Si marcaste|$)/g;

/** Las notas de la explicación: texto de la opción → etiqueta del error. */
function etiquetas(e: Ejercicio): Map<string, string> {
  const mapa = new Map<string, string>();
  for (const m of e.explicacion.matchAll(NOTA)) mapa.set(m[1], m[3]);
  return mapa;
}

function mcdT(a: number, b: number): number {
  return b === 0 ? a : mcdT(b, a % b);
}

/** Truncar a una cifra significativa: 584 → 500, 4,8 → 4. */
function truncarUnaCifra(x: number): number {
  const potencia = Math.pow(10, Math.floor(Math.log10(x)));
  return c2(Math.floor(x / potencia + 1e-9) * potencia);
}

/** Los factores de una estimación y cómo se combinan, desde `datos`. */
function factoresEstimacion(e: Ejercicio): { factores: number[]; combinar: (f: number[]) => number } {
  const d = e.datos;
  if (e.nivel === 1) return { factores: [d.a, d.b], combinar: ([x, y]) => x * y };
  if (e.nivel === 2) return { factores: [d.total, d.partes], combinar: ([x, y]) => x / y };
  if (d.variante === 0) return { factores: [d.a, d.b], combinar: ([x, y]) => x * y };
  return { factores: [d.porcentaje, d.base], combinar: ([x, y]) => (x * y) / 100 };
}

/** Valores que produce cada error nombrado, recalculados desde `datos` sin usar el módulo. */
function valoresDelError(e: Ejercicio, etiqueta: string): number[] {
  const d = e.datos;
  const r = e.respuesta;
  const magnitud = [r * 10, r / 10, r * 100, r / 100];
  switch (e.tipo) {
    case 'porcentaje': {
      if (e.nivel < 3) {
        const { base: A, otro: B, porcentaje: p } = d;
        return (
          {
            'base equivocada': [(B * p) / 100, ((A + B) * p) / 100],
            'responder la parte contraria': [A - r],
            'orden de magnitud': magnitud,
          } as Record<string, number[]>
        )[etiqueta] ?? [];
      }
      if (d.variante === 0) {
        const { base: P, cambio1: c1, cambio2: k2 } = d;
        return (
          {
            'sumar porcentajes': [(P * (100 + c1 + k2)) / 100],
            'aplicar solo el primer paso': [(P * (100 + c1)) / 100],
            'invertir el sentido del cambio': [(P * (100 + c1) * (100 - k2)) / 10000],
          } as Record<string, number[]>
        )[etiqueta] ?? [];
      }
      const { base: A, porcentaje1: p1, porcentaje2: p2 } = d;
      return (
        {
          'aplicar solo el primer paso': [(A * p1) / 100],
          'base equivocada': [(A * p2) / 100],
          'sumar porcentajes': [(A * (p1 + p2)) / 100],
          'responder la parte contraria': [(A * p1) / 100 - r],
          'orden de magnitud': magnitud,
        } as Record<string, number[]>
      )[etiqueta] ?? [];
    }
    case 'fraccion': {
      if (e.nivel < 3) {
        const { base: A, otro: B, numerador: nu, denominador: de } = d;
        return (
          {
            'base equivocada': [(B * nu) / de, ((A + B) * nu) / de],
            'responder la parte contraria': [A - r],
            'olvidar multiplicar': [A / de],
            'confundir la fracción': [de === 2 ? A / 4 : A / 2],
            'orden de magnitud': magnitud,
          } as Record<string, number[]>
        )[etiqueta] ?? [];
      }
      const { base: P, numerador1: n1, denominador1: d1, numerador2: n2, denominador2: d2 } = d;
      const resto1 = P - (P * n1) / d1;
      return (
        {
          'base equivocada': [P - (P * n1) / d1 - (P * n2) / d2],
          'aplicar solo el primer paso': [resto1],
          'responder la parte contraria': [P - r, (resto1 * n2) / d2, (P * n1) / d1],
          'sumar mal las fracciones': [P * (1 - (n1 + n2) / (d1 + d2))],
          'orden de magnitud': magnitud,
        } as Record<string, number[]>
      )[etiqueta] ?? [];
    }
    case 'proporcion': {
      if (e.nivel === 1) {
        const { a, b, conocido: C } = d;
        return (
          {
            'invertir la proporción': [(C * a) / b],
            'razonamiento aditivo': [C + b - a],
            'olvidar multiplicar': [C / a],
            'confundir la parte con el total': [C + r],
            'orden de magnitud': magnitud,
          } as Record<string, number[]>
        )[etiqueta] ?? [];
      }
      if (e.nivel === 2) {
        const { a, b, total: T } = d;
        return (
          {
            'invertir la proporción': [(T * b) / (a + b)],
            'tomar la razón como fracción': [(T * a) / b],
            'repartir en partes iguales': [T / 2],
            'olvidar multiplicar': [T / (a + b)],
            'dividir entre un solo término': [T / a, T / b],
            'orden de magnitud': magnitud,
          } as Record<string, number[]>
        )[etiqueta] ?? [];
      }
      const { a, b, c, total: T, pedido } = d;
      const cuentas = [a, b, c];
      const v = cuentas[pedido - 1];
      const suma = a + b + c;
      const g = mcdT(mcdT(a, b), c);
      const ordenados = [...cuentas].sort((x, y) => x - y);
      const espejo = ordenados[2 - ordenados.indexOf(v)];
      return (
        {
          'repartir en partes iguales': [T / 3],
          'base equivocada': [(T * v) / (suma - v)],
          'invertir la proporción': [(T * espejo) / suma],
          'olvidar multiplicar': [(T * g) / suma],
        } as Record<string, number[]>
      )[etiqueta] ?? [];
    }
    case 'regla-de-tres': {
      const { cantidad1: a, valor1: b, cantidad2: c } = d;
      if (e.nivel < 3) {
        return (
          {
            'invertir la proporción': [(b * a) / c],
            'usar solo la diferencia': [(b / a) * Math.abs(c - a)],
            'olvidar dividir': [b * c],
            'orden de magnitud': magnitud,
          } as Record<string, number[]>
        )[etiqueta] ?? [];
      }
      return (
        {
          'invertir la proporción': [(b * c) / a],
          'razonamiento aditivo': [b - (c - a)],
          'olvidar dividir': [a * b],
        } as Record<string, number[]>
      )[etiqueta] ?? [];
    }
    case 'promedio': {
      if (e.nivel < 3) {
        const datos = Array.from({ length: d.n }, (_, i) => d[`dato${i + 1}`]);
        const suma = datos.reduce((s, x) => s + x, 0);
        const o = [...datos].sort((x, y) => x - y);
        const m = Math.floor(o.length / 2);
        const med = o.length % 2 ? o[m] : (o[m - 1] + o[m]) / 2;
        return (
          {
            'confundir media y mediana': [med],
            'promediar solo los extremos': [(o[0] + o[o.length - 1]) / 2],
            'dejar un dato por fuera': datos.map((x) => (suma - x) / (d.n - 1)),
            'contar mal los datos': [suma / (d.n - 1), suma / (d.n + 1)],
          } as Record<string, number[]>
        )[etiqueta] ?? [];
      }
      const x = Array.from({ length: d.n }, (_, i) => d[`nota${i + 1}`]);
      const w = Array.from({ length: d.n }, (_, i) => d[`peso${i + 1}`]);
      const permutaciones = d.n === 2 ? [[w[1], w[0]]] : [[w[2], w[1], w[0]], [w[1], w[2], w[0]], [w[2], w[0], w[1]], [w[0], w[2], w[1]], [w[1], w[0], w[2]]];
      return (
        {
          'media sin ponderar': [x.reduce((s, v) => s + v, 0) / d.n],
          'cruzar los pesos': permutaciones.map((p) => x.reduce((s, v, i) => s + v * p[i], 0) / 100),
          'quedarse con el peso mayor': [x[w.indexOf(Math.max(...w))]],
        } as Record<string, number[]>
      )[etiqueta] ?? [];
    }
    case 'estimacion': {
      if (etiqueta === 'orden de magnitud') return magnitud;
      const { factores, combinar } = factoresEstimacion(e);
      const redondos = factores.map(unaCifra);
      const salida: number[] = [];
      factores.forEach((f, i) => {
        const R = redondos[i];
        const truncar = f < R && etiqueta === 'truncar en vez de redondear';
        const alReves = f > R && etiqueta === 'redondear en el sentido equivocado';
        if (!truncar && !alReves) return;
        const otro = truncar ? truncarUnaCifra(f) : R + Math.pow(10, Math.floor(Math.log10(R)));
        salida.push(combinar(redondos.map((x, j) => (j === i ? otro : x))));
      });
      return salida;
    }
  }
}

/** Datos que no se escriben en el enunciado como número. */
function datoVisible(e: Ejercicio, clave: string): boolean {
  if (['variante', 'n', 'pedido'].includes(clave)) return false;
  if (e.tipo === 'fraccion' && e.nivel === 1 && (clave === 'numerador' || clave === 'denominador')) return false;
  return true;
}

function contieneNumero(texto: string, x: number): boolean {
  const f = formatearNumero(Math.abs(x)).replace(/\./g, '\\.');
  return new RegExp(`(?<![\\d.,])${f}(?![\\d]|[.,]\\d)`).test(texto);
}

describe('cada distractor nombra su propio error', () => {
  for (const tipo of TIPOS_CALCULO) {
    for (const nivel of NIVELES) {
      it(`${tipo}, nivel ${nivel}: etiquetas distintas y valores que salen del error nombrado`, () => {
        for (const e of muestra(tipo, nivel)) {
          const mapa = etiquetas(e);
          const distractores = e.opciones.filter((o) => o.id !== e.clave);
          expect(mapa.size).toBe(2);
          const usadas = distractores.map((o) => mapa.get(o.texto));
          expect(usadas.every((u) => u !== undefined)).toBe(true);
          expect(new Set(usadas).size).toBe(2);
          for (const o of distractores) {
            const posibles = valoresDelError(e, mapa.get(o.texto)!).map(c2);
            expect(posibles, `${mapa.get(o.texto)} → ${o.texto} en «${e.enunciado}»`).toContain(valorDeOpcion(o.texto));
          }
        }
      });

      it(`${tipo}, nivel ${nivel}: los números del enunciado son los de datos`, () => {
        for (const e of muestra(tipo, nivel)) {
          for (const [clave, x] of Object.entries(e.datos)) {
            if (!datoVisible(e, clave)) continue;
            expect(contieneNumero(e.enunciado, x), `${clave} = ${x} en «${e.enunciado}»`).toBe(true);
          }
        }
      });
    }
  }
});

describe('la estimación exige estimar', () => {
  for (const nivel of NIVELES) {
    it(`nivel ${nivel}: un distractor de magnitud, otro de redondeo a 15–40 % y la clave es la más cercana al valor exacto`, () => {
      for (const e of muestra('estimacion', nivel)) {
        const mapa = etiquetas(e);
        const distractores = e.opciones.filter((o) => o.id !== e.clave);
        const tipos = distractores.map((o) => mapa.get(o.texto)!);
        expect(tipos.filter((t) => t === 'orden de magnitud')).toHaveLength(1);
        expect(['redondear en el sentido equivocado', 'truncar en vez de redondear']).toContain(
          tipos.find((t) => t !== 'orden de magnitud')
        );

        const redondeo = valorDeOpcion(distractores.find((o) => mapa.get(o.texto) !== 'orden de magnitud')!.texto);
        const alejamiento = Math.abs(redondeo - e.respuesta) / e.respuesta;
        expect(alejamiento).toBeGreaterThanOrEqual(0.15 - 1e-9);
        expect(alejamiento).toBeLessThanOrEqual(0.4 + 1e-9);

        const { factores, combinar } = factoresEstimacion(e);
        const exacto = combinar(factores);
        for (const o of distractores) {
          expect(Math.abs(exacto - e.respuesta)).toBeLessThan(Math.abs(exacto - valorDeOpcion(o.texto)));
        }
      }
    });
  }
});

describe('contextos y notas', () => {
  it('las razones de la proporción de nivel 1 son creíbles', () => {
    for (const e of muestra('proporcion', 1)) {
      const { a, b } = e.datos;
      if (e.enunciado.includes('docentes')) expect(b / a).toBeGreaterThanOrEqual(10);
      if (e.enunciado.includes('tazas de arroz')) {
        expect(b / a).toBeGreaterThan(1);
        expect(b / a).toBeLessThanOrEqual(2);
      }
    }
  });

  it('la nota de «sumar mal las fracciones» dice cuánto da la suma bien hecha', () => {
    let vistas = 0;
    for (const e of muestra('fraccion', 3)) {
      expect(e.explicacion).not.toContain('≠');
      const m = /numerador con numerador y denominador con denominador: (\d+)\/(\d+) \+ (\d+)\/(\d+) no es (\d+)\/(\d+); es (\d+)(?:\/(\d+))?\./.exec(e.explicacion);
      if (!e.explicacion.includes('(sumar mal las fracciones)')) continue;
      vistas++;
      expect(m).not.toBeNull();
      const [n1, d1, n2, d2, mn, md, bn, bd] = m!.slice(1).map((x) => (x === undefined ? 1 : Number(x)));
      expect([mn, md]).toEqual([n1 + n2, d1 + d2]);
      expect(bn * d1 * d2).toBe((n1 * d2 + n2 * d1) * bd);
      expect(mcdT(bn, bd)).toBe(1);
    }
    expect(vistas).toBeGreaterThan(0);
  });

  it('una suma de fracciones que da un entero se escribe como entero, no como «1/1»', () => {
    let enteras = 0;
    for (let s = 1; s <= 4000; s++) {
      const e = generarEjercicio('fraccion', 3, crearAzar(s * 104729));
      expect(e.explicacion, e.explicacion).not.toMatch(/\d\/1(?!\d)/);
      if (/no es \d+\/\d+; es 1\./.test(e.explicacion)) enteras++;
    }
    expect(enteras).toBeGreaterThan(0);
  });
});

describe('casos fijos', () => {
  it('el 25 % de 80 es 20', () => expect(porcentajeDe(25, 80)).toBe(20));
  it('3/5 de 45 es 27', () => expect(fraccionDe(3, 5, 45)).toBe(27));
  it('si 4 cuadernos cuestan 10.000, 6 cuestan 15.000', () => expect(reglaDeTresDirecta(4, 10000, 6)).toBe(15000));
  it('si 6 personas tardan 4 días, 8 tardan 3', () => expect(reglaDeTresInversa(6, 4, 8)).toBe(3));
  it('la media de 3, 4 y 5 es 4', () => expect(media([3, 4, 5])).toBe(4));
  it('la ponderada de 4 (60 %) y 3 (40 %) es 3,6', () =>
    expect(
      mediaPonderada([
        { valor: 4, peso: 60 },
        { valor: 3, peso: 40 },
      ])
    ).toBe(3.6));
});

describe('generarRonda', () => {
  it('da 10 ejercicios del nivel, con los 6 tipos y sin enunciados repetidos', () => {
    for (const nivel of NIVELES) {
      for (let s = 1; s <= 30; s++) {
        const ronda = generarRonda(nivel, crearAzar(s));
        expect(ronda).toHaveLength(10);
        expect(new Set(ronda.map((e) => e.tipo)).size).toBe(6);
        expect(new Set(ronda.map((e) => e.enunciado)).size).toBe(10);
        expect(ronda.every((e) => e.nivel === nivel)).toBe(true);
      }
    }
  });

  it('casi no reintenta: una ronda usa pocas llamadas al azar', () => {
    // Medida determinista del costo: cada reintento consume azar. Ver el tiempo en el informe.
    for (const nivel of NIVELES) {
      for (let s = 1; s <= 300; s++) {
        const base = crearAzar(s);
        let llamadas = 0;
        generarRonda(nivel, () => {
          llamadas++;
          return base();
        });
        expect(llamadas).toBeLessThanOrEqual(600);
      }
    }
  });

  it('respeta la cantidad pedida', () => {
    expect(generarRonda(1, crearAzar(3), 4)).toHaveLength(4);
  });
});

describe('siguienteNivel', () => {
  it('las metas son 30, 45 y 60 segundos', () => expect(METAS_CALCULO).toEqual({ 1: 30, 2: 45, 3: 60 }));
  it('8 de 10 a 25 s en el nivel 1 sube a 2', () =>
    expect(siguienteNivel(1, { aciertos: 8, total: 10, msPromedio: 25000 })).toBe(2));
  it('8 de 10 a 35 s en el nivel 1 se queda en 1', () =>
    expect(siguienteNivel(1, { aciertos: 8, total: 10, msPromedio: 35000 })).toBe(1));
  it('5 de 10 en el nivel 2 baja a 1', () =>
    expect(siguienteNivel(2, { aciertos: 5, total: 10, msPromedio: 20000 })).toBe(1));
  it('10 de 10 en el nivel 3 se queda en 3', () =>
    expect(siguienteNivel(3, { aciertos: 10, total: 10, msPromedio: 10000 })).toBe(3));
  it('en el nivel 1 no baja de 1', () =>
    expect(siguienteNivel(1, { aciertos: 0, total: 10, msPromedio: 10000 })).toBe(1));
  it('7 de 10 se queda', () => expect(siguienteNivel(2, { aciertos: 7, total: 10, msPromedio: 1000 })).toBe(2));
});

function almacenDe(inicial: Record<string, string> = {}) {
  const datos = { ...inicial };
  return {
    datos,
    getItem: (k: string) => (k in datos ? datos[k] : null),
    setItem: (k: string, v: string) => {
      datos[k] = v;
    },
  };
}

const RONDA = { fecha: '2026-12-14', nivel: 1 as NivelCalculo, aciertos: 9, total: 10, msPromedio: 20000 };

describe('progreso del cálculo rápido', () => {
  it('la clave usa el prefijo del paquete', () => expect(claveCalculo('cd')).toBe('cd:calculo-rapido:v1'));

  it('sin almacén, sin valor, ilegible o inválido empieza en el nivel 1', () => {
    const inicial: ProgresoCalculo = { nivel: 1, rondas: [] };
    expect(leerProgresoCalculo(null, 'cd')).toEqual(inicial);
    expect(leerProgresoCalculo(almacenDe(), 'cd')).toEqual(inicial);
    expect(leerProgresoCalculo(almacenDe({ 'cd:calculo-rapido:v1': '{' }), 'cd')).toEqual(inicial);
    expect(leerProgresoCalculo(almacenDe({ 'cd:calculo-rapido:v1': '{"nivel":7}' }), 'cd')).toEqual(inicial);
  });

  it('si leer lanza, empieza en el nivel 1', () => {
    const bloqueado = {
      getItem: () => {
        throw new Error('SecurityError');
      },
    };
    expect(leerProgresoCalculo(bloqueado, 'cd')).toEqual({ nivel: 1, rondas: [] });
  });

  it('guardarRonda guarda, sube el nivel y se puede volver a leer', () => {
    const almacen = almacenDe();
    const nuevo = guardarRonda(almacen, 'cd', RONDA);
    expect(nuevo).toEqual({ nivel: 2, rondas: [RONDA] });
    expect(leerProgresoCalculo(almacen, 'cd')).toEqual(nuevo);
  });

  it('guarda solo las últimas 20 rondas', () => {
    const almacen = almacenDe();
    let progreso: ProgresoCalculo = { nivel: 1, rondas: [] };
    for (let i = 0; i < 25; i++) {
      progreso = guardarRonda(almacen, 'cd', { ...RONDA, nivel: progreso.nivel, aciertos: 7, fecha: `r${i}` });
    }
    expect(progreso.rondas).toHaveLength(20);
    expect(progreso.rondas[0].fecha).toBe('r5');
    expect(leerProgresoCalculo(almacen, 'cd').rondas).toHaveLength(20);
  });

  it('si setItem lanza, devuelve el progreso nuevo sin lanzar', () => {
    const lleno = {
      getItem: () => null,
      setItem: () => {
        throw new Error('QuotaExceededError');
      },
    };
    expect(guardarRonda(lleno, 'cd', RONDA)).toEqual({ nivel: 2, rondas: [RONDA] });
    expect(guardarRonda(null, 'cd', RONDA)).toEqual({ nivel: 2, rondas: [RONDA] });
  });

  it('una ronda inválida no se guarda ni cambia el nivel', () => {
    const almacen = almacenDe();
    const progreso = guardarRonda(almacen, 'cd', { ...RONDA, total: 0, aciertos: 0 });
    expect(progreso).toEqual({ nivel: 1, rondas: [] });
    expect(almacen.datos).toEqual({});
  });
});

describe('motivoDeNivel', () => {
  const r = (nivelJugado: NivelCalculo, nivelNuevo: NivelCalculo, aciertos: number, msPromedio: number) => ({
    aciertos,
    total: 10,
    msPromedio,
    nivelJugado,
    nivelNuevo,
  });

  it('sube con los aciertos y el ritmo', () =>
    expect(motivoDeNivel(r(1, 2, 9, 20000))).toBe('Subes al nivel 2: acertaste 9 de 10 en 20 s por ejercicio.'));

  it('baja con la mitad o menos', () =>
    expect(motivoDeNivel(r(2, 1, 5, 20000))).toBe(
      'Bajas al nivel 1: acertaste 5 de 10; con la mitad o menos conviene afianzar el nivel anterior.'
    ));

  it('en el nivel 3, con aciertos y ritmo, sigue en el más alto', () =>
    expect(motivoDeNivel(r(3, 3, 9, 50000))).toBe(
      'Sigues en el nivel 3, el más alto: acertaste 9 de 10 en 50 s por ejercicio.'
    ));

  it('se queda por lento con los aciertos suficientes', () =>
    expect(motivoDeNivel(r(1, 1, 8, 35000))).toBe(
      'Te quedas en el nivel 1: acertaste 8 de 10, pero en 35 s por ejercicio y la meta es 30 s. ' +
        'Para subir hay que acertar al menos el 80 % dentro de la meta.'
    ));

  it('se queda por los aciertos', () =>
    expect(motivoDeNivel(r(2, 2, 7, 20000))).toBe(
      'Te quedas en el nivel 2: acertaste 7 de 10. Para subir hay que acertar al menos el 80 % en 45 s por ejercicio o menos.'
    ));

  it('el redondeo no lo contradice: por encima de la meta nunca dice el mismo número que la meta', () => {
    for (const ms of [30001, 30400, 30499]) {
      const texto = motivoDeNivel(r(1, 1, 9, ms));
      expect(texto).not.toContain('en 30 s por ejercicio');
      expect(texto).toMatch(/en 30,\d s por ejercicio y la meta es 30 s/);
    }
  });

  it('en el nivel 3 no habla de subir', () => {
    expect(motivoDeNivel(r(3, 3, 9, 70000))).not.toContain('subir');
    expect(motivoDeNivel(r(3, 3, 7, 20000))).not.toContain('subir');
    expect(motivoDeNivel(r(3, 3, 9, 70000))).toContain('la meta es 60 s');
  });
});

describe('segundosDeRonda', () => {
  it('redondea al segundo', () => {
    expect(segundosDeRonda(35000, 30)).toBe('35');
    expect(segundosDeRonda(29600, 30)).toBe('30');
    expect(segundosDeRonda(30000, 30)).toBe('30');
  });

  it('si pasa la meta por menos de medio segundo, muestra la décima hacia arriba', () => {
    expect(segundosDeRonda(30400, 30)).toBe('30,4');
    expect(segundosDeRonda(30001, 30)).toBe('30,1');
    expect(segundosDeRonda(30500, 30)).toBe('31');
  });
});
