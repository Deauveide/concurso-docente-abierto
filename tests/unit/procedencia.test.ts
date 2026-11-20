import { describe, it, expect } from 'vitest';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import Procedencia from '../../src/components/Procedencia.astro';

describe('Procedencia', () => {
  it('muestra el aviso de borrador y quién elaboró la pieza', async () => {
    const contenedor = await AstroContainer.create();
    const html = await contenedor.renderToString(Procedencia, {
      props: { estado: 'borrador', elaborado_con: 'ia' },
    });
    expect(html).toContain('Borrador sin verificar');
    expect(html).toContain('Elaborado con: IA');
    expect(html).toContain('Sin verificar');
  });

  it('muestra la fecha de verificación y oculta el aviso', async () => {
    const contenedor = await AstroContainer.create();
    const html = await contenedor.renderToString(Procedencia, {
      props: {
        estado: 'verificado-contra-fuente',
        elaborado_con: 'mixto',
        verificado_en: new Date('2026-11-20'),
      },
    });
    expect(html).not.toContain('Borrador sin verificar');
    expect(html).toContain('Elaborado con: IA y una persona');
    expect(html).toContain('Verificado contra la fuente el 20 de noviembre de 2026');
  });
});
