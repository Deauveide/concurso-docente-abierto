import type { Page } from '@playwright/test';
import type { BancoComponente } from '../../src/lib/banco';
import type { ComponentePractica } from '../../src/lib/esquemas';
import { TARJETAS_PRUEBA, bancoPara } from './datos/banco-prueba';

export async function usarBancoDePrueba(
  page: Page,
  cambiar?: (b: BancoComponente) => BancoComponente
): Promise<void> {
  await page.route('**/entrenar/banco/*.json', async (route) => {
    const url = route.request().url();
    const match = /\/entrenar\/banco\/([^./]+)\.json/.exec(url);
    const componente = (match ? match[1] : 'lectura-critica') as ComponentePractica;
    let banco = bancoPara(componente);
    if (cambiar) {
      banco = cambiar(banco);
    }
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(banco),
    });
  });

  await page.route('**/entrenar/tarjetas.json', async (route) => {
    await route.fulfill({
      status: 200,
      contentType: 'application/json',
      body: JSON.stringify(TARJETAS_PRUEBA),
    });
  });
}
