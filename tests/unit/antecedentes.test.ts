import { describe, expect, it } from 'vitest';
import {
  calcularAntecedentes,
  rangoAntecedentes,
  truncar2,
  type PerfilAntecedentes,
  type Supuestos,
} from '../../src/lib/antecedentes';
import { PERFIL_VACIO } from '../../src/lib/perfil-almacen';

const s: Supuestos = { docenciaUniversitaria: 'relacionada' };

const comunicador = {
  ...PERFIL_VACIO,
  titulosOtrasAreas: ['maestria'],
  saberProQuintil: 4,
  aniosDocenciaUniversitaria: 6,
} satisfies PerfilAntecedentes;

describe('calcularAntecedentes', () => {
  it('perfil vacío: solo los 5 puntos fijos', () => {
    const r = calcularAntecedentes(PERFIL_VACIO, s);
    expect(r.total).toBe(5);
    expect(r.aporteAlTotal).toBe(1.5);
  });

  it('desglose en orden con los nombres del Anexo', () => {
    const r = calcularAntecedentes(PERFIL_VACIO, s);
    expect(r.desglose.map((d) => d.factor)).toEqual([1, 2, 3, 4, 5, 6]);
    expect(r.desglose.map((d) => d.nombre)).toEqual([
      'Educación formal mínima',
      'Educación adicional en ciencias de la educación',
      'Educación adicional en otras áreas',
      'Saber Pro y segunda lengua',
      'Formación continua',
      'Experiencia',
    ]);
    expect(r.desglose.map((d) => d.tope)).toEqual([5, 25, 10, 15, 5, 40]);
  });

  it('perfil del comunicador con docencia universitaria relacionada', () => {
    const rel = calcularAntecedentes(comunicador, s);
    expect(rel.total).toBe(39); // 5 + 0 + 8 + 3 + 0 + 23 (20 relacionada + 1 año excedente × 3)
    expect(rel.aporteAlTotal).toBe(11.7);
  });

  it('perfil del comunicador con docencia universitaria como otros cargos', () => {
    const otros = calcularAntecedentes(comunicador, { docenciaUniversitaria: 'otros-cargos' });
    expect(otros.total).toBe(31); // F6 = min(6 × 3, 15) = 15
  });

  it('rangoAntecedentes devuelve el menor y el mayor total', () => {
    const r = rangoAntecedentes(comunicador);
    expect(r.minimo.total).toBe(31);
    expect(r.maximo.total).toBe(39);
  });

  it('los títulos se acumulan hasta el tope del factor (Anexo 5.1)', () => {
    const f2 = calcularAntecedentes({ ...PERFIL_VACIO, titulosEducacion: ['especializacion', 'maestria'] }, s);
    expect(f2.desglose[1].puntos).toBe(25); // 14 + 18 = 32, tope 25
    const f3a = calcularAntecedentes({ ...PERFIL_VACIO, titulosOtrasAreas: ['profesional', 'especializacion'] }, s);
    expect(f3a.desglose[2].puntos).toBe(10); // 4 + 6
    const f3b = calcularAntecedentes({ ...PERFIL_VACIO, titulosOtrasAreas: ['especializacion', 'maestria'] }, s);
    expect(f3b.desglose[2].puntos).toBe(10); // 6 + 8 = 14, tope 10
  });

  it('Saber Pro y segunda lengua', () => {
    expect(calcularAntecedentes({ ...PERFIL_VACIO, saberProQuintil: 5, segundaLenguaB2: true }, s).desglose[3].puntos).toBe(15);
    expect(calcularAntecedentes({ ...PERFIL_VACIO, saberProQuintil: 5 }, s).desglose[3].puntos).toBe(9);
    expect(calcularAntecedentes({ ...PERFIL_VACIO, saberProQuintil: 3 }, s).desglose[3].puntos).toBe(0);
    expect(calcularAntecedentes({ ...PERFIL_VACIO, segundaLenguaB2: true }, s).desglose[3].puntos).toBe(6);
  });

  it('formación continua: entera, con tope 5 y sin negativos', () => {
    expect(calcularAntecedentes({ ...PERFIL_VACIO, cursosFormacion: 7 }, s).desglose[4].puntos).toBe(5);
    expect(calcularAntecedentes({ ...PERFIL_VACIO, cursosFormacion: -1 }, s).desglose[4].puntos).toBe(0);
    expect(calcularAntecedentes({ ...PERFIL_VACIO, cursosFormacion: 2.9 }, s).desglose[4].puntos).toBe(2);
  });

  it('experiencia: trunca a 2 decimales antes de multiplicar', () => {
    expect(calcularAntecedentes({ ...PERFIL_VACIO, aniosDocenciaRelacionada: 2.359 }, s).desglose[5].puntos).toBe(9.4);
  });

  it('los años negativos cuentan como 0', () => {
    expect(calcularAntecedentes({ ...PERFIL_VACIO, aniosDocenciaRelacionada: -3 }, s).desglose[5].puntos).toBe(0);
  });

  it('proyectos educativos suman 1 por año con tope 5', () => {
    expect(calcularAntecedentes({ ...PERFIL_VACIO, aniosProyectosEducativos: 9 }, s).desglose[5].puntos).toBe(5);
  });
});

describe('truncar2', () => {
  it('no sufre error de coma flotante', () => {
    expect(truncar2(2.35)).toBe(2.35);
    expect(truncar2(1.999)).toBe(1.99);
  });
});
