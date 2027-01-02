import { describe, expect, it } from 'vitest';
import { resumen2022, textoZona, vacantes2022 } from '../lib/cortes';
import type { Lista2022, Zona2022 } from '../lib/cortes-esquema';

const lista = (cambios: Partial<Lista2022> = {}): Lista2022 => ({
  empleo: 1,
  grupo: null,
  vacantes: 9,
  en_lista: 20,
  corte: 64.94,
  alcanzo_toda: false,
  ...cambios,
});
const zona = (...listas: Lista2022[]): Zona2022 => ({ estado: 'con-lista', listas });

describe('textoZona', () => {
  it('una lista: el último puntaje, siempre con dos decimales', () => {
    expect(textoZona(zona(lista()))).toBe('64,94');
    expect(textoZona(zona(lista({ corte: 61.9 })))).toBe('61,90');
  });

  it('varias listas: del menor al mayor y cuántas son', () => {
    const grupos = zona(
      lista({ grupo: 'A', corte: 65.52 }),
      lista({ grupo: 'B', corte: 61.2 }),
      lista({ grupo: 'C', corte: 63 }),
    );
    expect(textoZona(grupos)).toBe('de 61,20 a 65,52 (3 listas)');
  });

  it('si alcanzó toda la lista, lo dice: no hubo competencia que fijara el puntaje', () => {
    expect(textoZona(zona(lista({ corte: 53.38, alcanzo_toda: true })))).toBe('Alcanzó toda la lista, desde 53,38');
  });

  it('sin número, dice por qué', () => {
    expect(textoZona({ estado: 'no-ofrecio' })).toBe('No ofreció este empleo en 2022');
    expect(textoZona({ estado: 'sin-lista', vacantes: 2 })).toBe('Sin lista en 2022');
  });
});

describe('vacantes2022', () => {
  it('suma las dos zonas y todas sus listas', () => {
    expect(vacantes2022({ slug: 'x', no_rural: zona(lista(), lista({ vacantes: 1 })), rural: zona(lista({ vacantes: 14 })) })).toBe(24);
    expect(vacantes2022({ slug: 'x', no_rural: { estado: 'sin-lista', vacantes: 2 }, rural: { estado: 'no-ofrecio' } })).toBe(2);
  });

  it('es null si no ofreció el empleo en ninguna zona', () => {
    expect(vacantes2022({ slug: 'x', no_rural: { estado: 'no-ofrecio' }, rural: { estado: 'no-ofrecio' } })).toBeNull();
  });
});

describe('resumen2022', () => {
  it('da los textos de cada zona, o null si no ofreció el empleo', () => {
    expect(resumen2022({ slug: 'x', no_rural: zona(lista()), rural: { estado: 'no-ofrecio' } })).toEqual({
      vacantes: 9,
      zonas: { no_rural: '64,94', rural: 'No ofreció este empleo en 2022' },
    });
    expect(resumen2022({ slug: 'x', no_rural: { estado: 'no-ofrecio' }, rural: { estado: 'no-ofrecio' } })).toEqual({
      vacantes: 0,
      zonas: null,
    });
  });
});
