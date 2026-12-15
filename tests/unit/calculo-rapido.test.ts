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
