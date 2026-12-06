import { describe, expect, it } from 'vitest';
import { idConcursoActivo, leerPaqueteJson } from '../../src/motor/elegir-paquete.mjs';

describe('idConcursoActivo', () => {
  it('sin CONCURSO elige el paquete docente', () => {
    expect(idConcursoActivo({})).toBe('docente-2026');
  });

  it('devuelve el id de CONCURSO cuando su paquete existe', () => {
    expect(idConcursoActivo({ CONCURSO: 'docente-2026' })).toBe('docente-2026');
  });

  it('falla con el id y la carpeta esperada si el paquete no existe', () => {
    expect(() => idConcursoActivo({ CONCURSO: 'no-existe' })).toThrow(/no-existe/);
    expect(() => idConcursoActivo({ CONCURSO: 'no-existe' })).toThrow('concursos/no-existe/paquete.json');
  });

  it('falla si el id tiene mayúsculas o espacios', () => {
    expect(() => idConcursoActivo({ CONCURSO: 'Docente 2026' })).toThrow();
  });
});

describe('leerPaqueteJson', () => {
  it('lee el paquete.json del paquete docente', () => {
    expect(leerPaqueteJson('docente-2026').sitio.base).toBe('/concurso-docente-abierto');
  });
});
