import { describe, it, expect } from 'vitest';
import {
  formatearFecha,
  fechaColombia,
  diasEntre,
  estadoCierre,
  estadoInscripcion,
  validarVentana,
  type VentanaInscripcion,
} from '../../src/lib/fechas';

describe('formatearFecha', () => {
  it('muestra la fecha en español sin correrse un día', () => {
    expect(formatearFecha(new Date('2026-11-20'))).toBe('20 de noviembre de 2026');
  });
});

describe('fechaColombia', () => {
  it('usa la fecha de Bogotá y no la de UTC por la noche', () => {
    expect(fechaColombia(new Date('2026-11-21T03:00:00Z'))).toBe('2026-11-20'); // 22:00 en Bogotá
  });
  it('de día coincide con UTC', () => {
    expect(fechaColombia(new Date('2026-11-20T15:00:00Z'))).toBe('2026-11-20');
  });
});

describe('diasEntre', () => {
  it('cuenta días de calendario', () => {
    expect(diasEntre('2026-11-20', '2027-01-15')).toBe(56);
    expect(diasEntre('2027-01-15', '2027-01-15')).toBe(0);
    expect(diasEntre('2027-01-16', '2027-01-15')).toBe(-1);
  });
});

describe('estadoCierre', () => {
  it('cubre los cuatro estados', () => {
    expect(estadoCierre('2026-11-20', null)).toEqual({ tipo: 'sin-fecha' });
    expect(estadoCierre('2026-11-20', '2027-01-15')).toEqual({ tipo: 'abierto', dias: 56 });
    expect(estadoCierre('2027-01-15', '2027-01-15')).toEqual({ tipo: 'hoy' });
    expect(estadoCierre('2027-01-16', '2027-01-15')).toEqual({ tipo: 'cerrado' });
  });
});

const anunciada: VentanaInscripcion = { inicio: null, cierre: null, mesAnunciado: '2027-02', consultadoEn: '2027-01-01' };
const conFechas: VentanaInscripcion = { ...anunciada, inicio: '2027-02-08', cierre: '2027-02-26' };

describe('estadoInscripcion', () => {
  it('sin días publicados, sigue anunciada hasta que pasa el mes', () => {
    for (const hoy of ['2027-01-10', '2027-01-20', '2027-02-10', '2027-02-28']) {
      expect(estadoInscripcion(hoy, anunciada), hoy).toEqual({
        tipo: 'anunciada',
        mes: '2027-02',
        consultadoEn: '2027-01-01',
      });
    }
  });

  it('si pasó el mes anunciado y no hay fechas, lo dice', () => {
    expect(estadoInscripcion('2027-03-01', anunciada)).toEqual({ tipo: 'sin-cargar' });
    expect(estadoInscripcion('2027-03-05', anunciada)).toEqual({ tipo: 'sin-cargar' });
  });

  it('con fechas, cuenta los días para abrir y para cerrar', () => {
    expect(estadoInscripcion('2027-01-27', conFechas)).toEqual({ tipo: 'por-abrir', dias: 12, inicio: '2027-02-08' });
    expect(estadoInscripcion('2027-02-07', conFechas)).toEqual({ tipo: 'por-abrir', dias: 1, inicio: '2027-02-08' });
    expect(estadoInscripcion('2027-02-08', conFechas)).toEqual({ tipo: 'abierta', dias: 18, cierre: '2027-02-26' });
    expect(estadoInscripcion('2027-02-25', conFechas)).toEqual({ tipo: 'abierta', dias: 1, cierre: '2027-02-26' });
    expect(estadoInscripcion('2027-02-26', conFechas)).toEqual({ tipo: 'ultimo-dia' });
    expect(estadoInscripcion('2027-02-27', conFechas)).toEqual({ tipo: 'cerrada', cierre: '2027-02-26' });
  });

  it('una ventana de un solo día es, ese día, el último', () => {
    const unDia = { ...conFechas, cierre: '2027-02-08' };
    expect(estadoInscripcion('2027-02-08', unDia)).toEqual({ tipo: 'ultimo-dia' });
  });
});

describe('validarVentana', () => {
  it('devuelve la misma ventana si está bien', () => {
    expect(validarVentana(anunciada)).toEqual(anunciada);
    expect(validarVentana(conFechas)).toEqual(conFechas);
    expect(validarVentana({ ...conFechas, mesAnunciado: null })).toEqual({ ...conFechas, mesAnunciado: null });
  });

  it.each([
    ['inicio', { ...conFechas, inicio: '2027-2-8' }],
    ['cierre', { ...conFechas, cierre: '2027-02-30' }],
    ['cierre', { ...conFechas, cierre: '26/02/2027' }],
    ['consultadoEn', { ...anunciada, consultadoEn: '' }],
    ['mesAnunciado', { ...anunciada, mesAnunciado: '2027-13' }],
    ['mesAnunciado', { ...anunciada, mesAnunciado: null }],
    ['cierre', { ...conFechas, cierre: '2027-02-07' }],
    ['cierre', { ...conFechas, cierre: null }],
    ['inicio', { ...conFechas, inicio: null }],
  ])('rechaza la ventana y nombra el campo dañado: %s', (campo, ventana) => {
    expect(() => validarVentana(ventana)).toThrow(campo);
  });
});
