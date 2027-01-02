import { describe, expect, it } from 'vitest';
// @ts-expect-error El script es JavaScript sin tipos.
import { avisosNuevos, extraerAvisos } from '../../scripts/avisos-cnsc.mjs';

const aviso = (titulo: string, fecha: string) => `
  <div class="class-header" id="heading0"><h5 class="mb-0">
    <button class="btn btn-link" data-toggle="collapse" aria-expanded="true">
      ${titulo}
    </button></h5></div>
  <div class="card-body"><strong><time datetime="${fecha}T18:30:14-05:00" class="datetime">Jueves</time></strong></div>`;

const PAGINA = `<style>.class-header{ text-align: center; }</style>
  ${aviso('Ajuste de la oferta &amp; otros&nbsp;cambios', '2026-11-19')}
  ${aviso('Inicio de las <em>inscripciones</em>', '2026-11-06')}`;

describe('extraerAvisos', () => {
  it('lee el título y la fecha de cada aviso', () => {
    expect(extraerAvisos(PAGINA)).toEqual([
      { titulo: 'Ajuste de la oferta & otros cambios', fecha: '2026-11-19' },
      { titulo: 'Inicio de las inscripciones', fecha: '2026-11-06' },
    ]);
  });

  it('una página sin avisos es un error, no «nada nuevo»', () => {
    expect(() => extraerAvisos('<html><body>En mantenimiento</body></html>')).toThrow('ningún aviso');
  });

  it('un aviso sin fecha también es un error: la página cambió', () => {
    expect(() => extraerAvisos(PAGINA.replace(/<time datetime="2026-11-06[^>]*>/, '<time>'))).toThrow('fecha');
  });
});

describe('avisosNuevos', () => {
  const [a, b] = extraerAvisos(PAGINA);

  it('los ya vistos no salen', () => {
    expect(avisosNuevos([b], [a, b])).toEqual([a]);
    expect(avisosNuevos([a, b], [a, b])).toEqual([]);
  });

  it('el mismo título con otra fecha sí es nuevo', () => {
    const otraVez = { ...b, fecha: '2027-01-20' };
    expect(avisosNuevos([a, b], [otraVez, a, b])).toEqual([otraVez]);
  });
});
