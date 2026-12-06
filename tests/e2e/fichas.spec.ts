import { readFileSync } from 'node:fs';
import AxeBuilder from '@axe-core/playwright';
import { test, expect } from '@playwright/test';
import { formatearEntero, type DatosOpec } from '../../concursos/docente-2026/lib/entidades';

const datos = JSON.parse(readFileSync('concursos/docente-2026/datos/opec-lengua-castellana.json', 'utf8')) as DatosOpec;
const tulua = datos.entidades.find((e) => e.slug === 'tulua');

test.describe('fichas territoriales', () => {
  test('la ficha de Tuluá muestra su nombre y las vacantes del JSON', async ({ page }) => {
    expect(tulua, 'Tuluá debe estar en opec-lengua-castellana.json').toBeDefined();
    await page.goto('./entidades/tulua/');

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Tuluá');
    await expect(page.getByTestId('vacantes-ficha')).toHaveText(formatearEntero(tulua!.vacantes));
    for (const seccion of ['Contexto educativo', 'Territorio y escuela', 'Enlaces oficiales']) {
      await expect(page.getByRole('heading', { level: 2, name: seccion })).toBeVisible();
    }
    await expect(page.getByText('Elaborado con: IA')).toBeVisible();
  });

  test('la ficha no tiene fallas de accesibilidad que detecte axe (WCAG 2.2 AA)', async ({ page }) => {
    await page.goto('./entidades/valle-del-cauca/');
    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    expect(resultado.violations.map((v) => `${v.id}: ${v.help}`)).toEqual([]);
  });

  test('el comparador enlaza la ficha de Tuluá', async ({ page }) => {
    await page.goto('./entidades/');

    const fila = page.locator('tbody tr').filter({ hasText: 'Tuluá' });
    const enlace = fila.getByRole('link', { name: /^Ver ficha/ });
    await expect(enlace).toHaveAttribute('href', '/concurso-docente-abierto/entidades/tulua/');

    await enlace.click();
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Tuluá');
  });
});
