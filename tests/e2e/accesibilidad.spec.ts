import { test, expect } from '@playwright/test';
import AxeBuilder from '@axe-core/playwright';

const paginas = [
  './',
  './ruta/',
  './ruta/etapas/',
  './herramientas/antecedentes/',
  './postularme/',
  './postularme/#titulo=Comunicación social y periodismo&via=profesional',
  './postularme/#titulo=Arquitectura&via=profesional',
  './entidades/',
  './entidades/tulua/',
  './acerca/',
  './entrenar/',
  './entrenar/practica/',
  './entrenar/practica/lectura-critica/',
  './entrenar/repaso/',
  './entrenar/errores/',
  './entrenar/diagnostico/',
  './entrenar/simulacro/',
  './entrenar/cuestionario/',
  './entrenar/calculo-rapido/',
  './aprende/',
  './aprende/prueba-escrita/',
  './aprende/lectura-critica/que-evalua/',
  './aprende/razonamiento-cuantitativo/que-evalua/',
  './aprende/razonamiento-cuantitativo/atajos-de-calculo/',
  './aprende/competencias-blandas/que-evalua/',
  './aprende/competencias-blandas/convivencia-escolar/',
  './aprende/pedagogico/que-evalua/',
  './aprende/disciplinar/que-evalua/',
  './revision/',
  './esta-pagina-no-existe/',
];

for (const ruta of paginas) {
  test(`sin violaciones WCAG 2.2 AA en ${ruta}`, async ({ page }) => {
    const respuesta = await page.goto(ruta);
    expect(respuesta?.status()).toBe(ruta.includes('no-existe') ? 404 : 200);
    await expect(page.getByRole('heading', { level: 1 }).first()).toBeVisible();
    const listo = page.locator('[data-listo]');
    if ((await listo.count()) > 0) await expect(listo.first()).toHaveAttribute('data-listo', 'true');
    const resultado = await new AxeBuilder({ page })
      .withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'])
      .analyze();
    const resumen = resultado.violations.map((v) => ({
      regla: v.id,
      impacto: v.impact,
      nodos: v.nodes.map((n) => n.target.join(' ') + ' :: ' + (n.failureSummary ?? '').split('\n').slice(0, 3).join(' | ')),
    }));
    expect(resumen).toEqual([]);
  });
}
