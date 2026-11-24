import { test, expect } from '@playwright/test';
import { COMPONENTES_PRACTICA } from '../../src/lib/esquemas';

test.describe('endpoints estáticos del banco de preguntas y tarjetas', () => {
  for (const c of COMPONENTES_PRACTICA) {
    test(`el endpoint del componente ${c} responde con JSON válido`, async ({ request }) => {
      const resp = await request.get(`./entrenar/banco/${c}.json`);
      expect(resp.status()).toBe(200);
      expect(resp.headers()['content-type']).toContain('application/json');

      const body = await resp.json();
      expect(body.componente).toBe(c);
      expect(Array.isArray(body.preguntas)).toBe(true);
      expect(typeof body.casos).toBe('object');
    });
  }

  test('el endpoint de tarjetas responde con JSON válido', async ({ request }) => {
    const resp = await request.get('./entrenar/tarjetas.json');
    expect(resp.status()).toBe(200);
    expect(resp.headers()['content-type']).toContain('application/json');

    const body = await resp.json();
    expect(Array.isArray(body)).toBe(true);
  });
});
