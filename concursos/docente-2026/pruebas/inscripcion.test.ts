import { describe, expect, it } from 'vitest';
import { estadoInscripcion, type VentanaInscripcion } from '@motor/lib/fechas';
import { CONCURSO } from '../concurso';
import { QUIEN_ABIERTA, QUIEN_RESERVA, textoFijo, textoInscripcion } from '../lib/inscripcion';

const { abierta, reservaDiscapacidad } = CONCURSO.inscripcion;
const anunciada: VentanaInscripcion = { inicio: null, cierre: null, mesAnunciado: '2027-02', consultadoEn: '2027-01-01' };
const conFechas: VentanaInscripcion = { ...anunciada, inicio: '2027-02-08', cierre: '2027-02-26' };
const dice = (hoy: string, v: VentanaInscripcion, quien = QUIEN_ABIERTA) => textoInscripcion(quien, estadoInscripcion(hoy, v));

describe('textoInscripcion', () => {
  it('anunciada sin días: el mes y la fecha de la consulta', () => {
    for (const hoy of ['2027-01-10', '2027-01-20', '2027-02-10']) {
      expect(dice(hoy, anunciada), hoy).toBe(
        'Abierta a todos: en febrero de 2027. La CNSC aún no publica los días (consulta del 1 de enero de 2027).',
      );
    }
  });

  it('pasó el mes y no hay fechas cargadas: remite a la CNSC', () => {
    expect(dice('2027-03-05', anunciada)).toBe(
      'Abierta a todos: este sitio no tiene cargadas las fechas. Míralas en la CNSC.',
    );
  });

  it('con fechas, cuenta los días', () => {
    expect(dice('2027-01-27', conFechas)).toBe('Abierta a todos: abre en 12 días, el 8 de febrero de 2027.');
    expect(dice('2027-02-07', conFechas)).toBe('Abierta a todos: abre mañana, el 8 de febrero de 2027.');
    expect(dice('2027-02-21', conFechas)).toBe('Abierta a todos: cierra en 5 días, el 26 de febrero de 2027.');
    expect(dice('2027-02-25', conFechas)).toBe('Abierta a todos: cierra mañana, el 26 de febrero de 2027.');
    expect(dice('2027-02-26', conFechas)).toBe('Abierta a todos: hoy es el último día para inscribirse.');
    expect(dice('2027-02-27', conFechas)).toBe('Abierta a todos: cerró el 26 de febrero de 2027.');
  });

  it('la reserva del paquete, con sus fechas reales', () => {
    expect(dice('2027-01-10', reservaDiscapacidad, QUIEN_RESERVA)).toBe(
      'Con reserva para personas con discapacidad: cierra en 5 días, el 15 de enero de 2027.',
    );
    expect(dice('2027-01-20', reservaDiscapacidad, QUIEN_RESERVA)).toBe(
      'Con reserva para personas con discapacidad: cerró el 15 de enero de 2027.',
    );
  });
});

describe('textoFijo, lo que se lee sin JavaScript', () => {
  it('con fechas, da el intervalo: sigue siendo cierto después del cierre', () => {
    expect(textoFijo(QUIEN_RESERVA, reservaDiscapacidad)).toBe(
      'Con reserva para personas con discapacidad: del 23 de noviembre de 2026 al 15 de enero de 2027.',
    );
  });

  it('sin fechas, el mes anunciado y la fecha de la consulta', () => {
    expect(textoFijo(QUIEN_ABIERTA, abierta)).toMatch(/^Abierta a todos: en febrero de 2027\. .*\(consulta del \d+ de \w+ de 2027\)\.$/);
  });
});
