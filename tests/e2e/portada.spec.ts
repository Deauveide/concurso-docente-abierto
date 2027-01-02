import { test, expect } from '@playwright/test';

test.describe('portada', () => {
  // El reloj se fija antes de abrir: las frases salen de la fecha de Colombia.
  const casos = [
    { cuando: '2027-01-10T15:00:00Z', abierta: 'en febrero de 2027', reserva: 'cierra en 5 días, el 15 de enero de 2027.' },
    // Son las 11:30 p. m. del 15 en Colombia, aunque en UTC ya sea 16.
    { cuando: '2027-01-16T04:30:00Z', abierta: 'en febrero de 2027', reserva: 'hoy es el último día para inscribirse.' },
    { cuando: '2027-01-20T15:00:00Z', abierta: 'en febrero de 2027', reserva: 'cerró el 15 de enero de 2027.' },
    { cuando: '2027-02-10T15:00:00Z', abierta: 'La CNSC aún no publica los días', reserva: 'cerró el 15 de enero de 2027.' },
    { cuando: '2027-03-05T15:00:00Z', abierta: 'este sitio no tiene cargadas las fechas', reserva: 'cerró el 15 de enero de 2027.' },
  ];
  for (const c of casos) {
    test(`dice en qué va la inscripción: ${c.cuando}`, async ({ page }) => {
      await page.clock.setFixedTime(new Date(c.cuando));
      await page.goto('./');
      const bloque = page.getByRole('region', { name: 'Inscripciones' });
      await expect(bloque.getByText('Abierta a todos:')).toContainText(c.abierta);
      await expect(bloque.getByText('Con reserva para personas con discapacidad:')).toContainText(c.reserva);
    });
  }

  test('sin JavaScript, las fechas se leen como intervalo', async ({ browser }) => {
    const ctx = await browser.newContext({ javaScriptEnabled: false, baseURL: test.info().project.use.baseURL });
    const page = await ctx.newPage();
    await page.goto('./');
    const bloque = page.getByRole('region', { name: 'Inscripciones' });
    await expect(bloque.getByText('Abierta a todos: en febrero de 2027.')).toBeVisible();
    await expect(bloque.getByText('del 23 de noviembre de 2026 al 15 de enero de 2027.')).toBeVisible();
    await ctx.close();
  });

  test('desde las inscripciones se llega a comparar, a lo que suma y a entrenar', async ({ page }) => {
    await page.goto('./');
    const bloque = page.getByRole('region', { name: 'Inscripciones' });
    const base = '/concurso-docente-abierto';
    await expect(bloque.getByRole('link', { name: 'Comparar entidades' })).toHaveAttribute('href', `${base}/entidades/`);
    await expect(bloque.getByRole('link', { name: 'Qué suma más puntaje' })).toHaveAttribute('href', `${base}/herramientas/antecedentes/#que-sube`);
    await expect(bloque.getByRole('link', { name: 'Entrenar hoy' })).toHaveAttribute('href', `${base}/entrenar/`);
    await expect(bloque.getByRole('link', { name: 'Avisos de la CNSC' })).toHaveAttribute('href', /^https:\/\/www\.cnsc\.gov\.co\//);
  });

  test('la cita de la fecha común de causación está en la lección de antecedentes', async ({ page }) => {
    await page.goto('./ruta/antecedentes/');
    await expect(page.getByText('conserva la fecha común de causación de los requisitos')).toBeVisible();
  });

  test('muestra la ventana de inscripción con reserva y la fuente de cada bloque', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByText('del 23 de noviembre de 2026 al 15 de enero de 2027, en SIMO')).toBeVisible();
    await expect(page.getByText('Fuente de la ponderación y del mínimo: Acuerdo 270 de 2026, art. 13')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Las etapas del concurso' })).toHaveAttribute(
      'href',
      '/concurso-docente-abierto/ruta/etapas/',
    );
  });

  test('enlaza la calculadora bajo el prefijo del sitio', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('link', { name: /Calculadora de antecedentes/ })).toHaveAttribute(
      'href',
      '/concurso-docente-abierto/herramientas/antecedentes/',
    );
  });

  test('enlaza el entrenamiento y Aprende', async ({ page }) => {
    await page.goto('./');
    await expect(page.getByRole('link', { name: /Entrenar para la prueba/ })).toHaveAttribute(
      'href',
      '/concurso-docente-abierto/entrenar/',
    );
    await expect(page.getByRole('link', { name: /Aprende/ }).first()).toHaveAttribute('href', '/concurso-docente-abierto/aprende/');
  });
});
