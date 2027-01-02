import { test, expect, type Page } from '@playwright/test';
import { EJES_REFERENCIA } from '@concurso/entrenamiento';
import { intentosGuardados, responder, sinViolaciones, usarBancoDePrueba } from './ayudas';
import { BANCO_PRUEBA } from './datos/banco-prueba';

// El banco de prueba da 3 preguntas por componente (15 en total). En cada componente, las dos del
// caso llevan su primer eje de referencia y la suelta el segundo (o el primero si solo hay uno).

const NOMBRES = [
  'Lectura crítica',
  'Razonamiento cuantitativo',
  'Competencias blandas',
  'Pedagogía y normativa',
  'Disciplinar: Lengua Castellana',
];

async function abrir(page: Page) {
  await page.goto('./entrenar/cuestionario/');
  await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
}

function grupoComponente(page: Page, nombre: string) {
  return page.getByRole('group', { name: nombre, exact: true });
}

/** Deja marcado solo el componente indicado (por su nombre visible). */
async function soloComponente(page: Page, nombre: string) {
  for (const otro of NOMBRES) {
    const casilla = grupoComponente(page, otro).getByRole('checkbox', { name: `Incluir ${otro}` });
    if (otro === nombre) await casilla.check();
    else await casilla.uncheck();
  }
}

/** La pregunta en pantalla, buscada en el banco de prueba por su sufijo (rio-1, rio-2, suelta-1). */
async function preguntaEnPantalla(page: Page) {
  const id = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
  const sufijo = id.split('/')[1];
  return { sufijo, datos: BANCO_PRUEBA.preguntas.find((p) => p.id.split('/')[1] === sufijo)! };
}

test.describe('cuestionario a medida', () => {
  test.use({ serviceWorkers: 'block' });

  test.beforeEach(async ({ page }) => {
    await usarBancoDePrueba(page);
  });

  test('la configuración tiene modo, componentes y ejes, y número de preguntas', async ({ page }) => {
    await abrir(page);
    await expect(page.getByRole('heading', { level: 1, name: 'Cuestionario a medida' })).toBeVisible();

    const modo = page.getByRole('radiogroup', { name: 'Modo' });
    await expect(modo.getByRole('radio', { name: 'Retroalimentación' })).toBeChecked();
    await expect(modo.getByRole('radio', { name: 'Retroalimentación' })).toHaveAccessibleDescription(/justificación/);
    await expect(modo.getByRole('radio', { name: 'Prueba escrita' })).toHaveAccessibleDescription(/tiempo/);

    const componentes = page.getByRole('group', { name: 'Componentes y ejes' });
    await expect(componentes.getByRole('group')).toHaveCount(5);
    await expect(grupoComponente(page, 'Pedagogía y normativa').getByRole('checkbox')).toHaveCount(
      1 + EJES_REFERENCIA.porComponente.pedagogico.length
    );
    await expect(componentes.getByRole('button', { name: 'Seleccionar todo' })).toBeVisible();

    const numero = page.getByRole('radiogroup', { name: 'Número de preguntas' });
    await expect(numero.getByRole('radio')).toHaveCount(3);
    await expect(numero.getByRole('radio', { name: '20 preguntas' })).toBeChecked();

    await expect(page.getByText('Hay 15 preguntas disponibles con esta selección.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Empezar' })).toBeEnabled();
  });

  test('filtrar por un eje limita las preguntas disponibles', async ({ page }) => {
    await abrir(page);
    await soloComponente(page, 'Pedagogía y normativa');
    await expect(page.getByText('Hay 3 preguntas disponibles con esta selección.')).toBeVisible();

    await grupoComponente(page, 'Pedagogía y normativa')
      .getByRole('checkbox', { name: 'Evaluación del aprendizaje' })
      .check();
    await expect(page.getByText('Hay 2 preguntas disponibles con esta selección.')).toBeVisible();

    await grupoComponente(page, 'Pedagogía y normativa')
      .getByRole('checkbox', { name: 'Incluir Pedagogía y normativa' })
      .uncheck();
    await expect(page.getByText('No hay preguntas con esta selección.')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Empezar' })).toBeDisabled();

    // Marcar un eje incluye su componente.
    await grupoComponente(page, 'Razonamiento cuantitativo')
      .getByRole('checkbox', { name: 'Razonamiento matemático' })
      .check();
    await expect(
      grupoComponente(page, 'Razonamiento cuantitativo').getByRole('checkbox', {
        name: 'Incluir Razonamiento cuantitativo',
      })
    ).toBeChecked();
    await expect(page.getByText('Hay 1 pregunta disponible con esta selección.')).toBeVisible();

    await page.getByRole('button', { name: 'Seleccionar todo' }).click();
    await expect(page.getByText('Hay 15 preguntas disponibles con esta selección.')).toBeVisible();
  });

  test('retroalimentación muestra la justificación al responder', async ({ page }) => {
    await abrir(page);
    await soloComponente(page, 'Lectura crítica');
    await page.getByRole('button', { name: 'Empezar' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Pregunta 1 de 3' })).toBeVisible();
    // Sin cuenta regresiva: solo el cronómetro de la pregunta, que no corta nada.
    await expect(page.getByRole('timer', { name: 'Tiempo restante' })).toHaveCount(0);

    for (let i = 1; i <= 3; i++) {
      await page.locator('article[data-pregunta] input[type="radio"]').first().check();
      await page.getByRole('button', { name: 'Responder' }).click();
      await expect(page.locator('ul.justificaciones li')).toHaveCount(3);
      await page.getByRole('button', { name: i < 3 ? 'Siguiente pregunta' : 'Ver resultado' }).click();
    }

    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3, name: 'Por eje' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Resultado por eje' }).locator('tbody tr')).toHaveCount(1);

    const intentos = await intentosGuardados(page);
    expect(intentos).toHaveLength(3);
    expect(intentos.every((i) => i.modo === 'cuestionario')).toBe(true);
    await expect(page.getByRole('button', { name: 'Hacer otro cuestionario' })).toBeVisible();
  });

  test('doble toque en Responder muestra la justificación y no salta a la siguiente', async ({ page }) => {
    await abrir(page);
    await soloComponente(page, 'Lectura crítica');
    await page.getByRole('button', { name: 'Empezar' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Pregunta 1 de 3' })).toBeVisible();

    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await page.getByRole('button', { name: 'Responder' }).dblclick();

    await expect(page.locator('ul.justificaciones li')).toHaveCount(3);
    await expect(page.getByRole('heading', { level: 2, name: 'Pregunta 1 de 3' })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Siguiente pregunta' })).toBeVisible();
    expect(await intentosGuardados(page)).toHaveLength(1);
  });

  test('prueba escrita muestra el temporizador y califica al final, con la tabla por eje', async ({ page }) => {
    await abrir(page);
    await page.getByRole('radio', { name: 'Prueba escrita' }).check();
    await page.getByRole('radio', { name: '10 preguntas' }).check();
    const tiempo = page.getByRole('radiogroup', { name: 'Tiempo' });
    await expect(tiempo.getByRole('radio', { name: /^\d+ minutos$/ })).toBeChecked();
    await expect(tiempo.getByRole('radio', { name: 'Sin límite de tiempo' })).toBeVisible();

    await page.getByRole('button', { name: 'Empezar' }).click();
    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: /^Pregunta 1 de (9|10)$/ })).toBeVisible();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await expect(page.getByRole('button', { name: 'Pregunta 1, respondida' })).toBeVisible();

    // La sesión del cuestionario sobrevive a una recarga.
    await page.reload();
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('timer')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Pregunta 1, respondida' })).toBeVisible();

    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    await expect(page.getByRole('heading', { level: 2, name: 'Resultado' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Resultado por componente' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 3, name: 'Por eje' })).toBeVisible();
    await expect(page.getByRole('table', { name: 'Resultado por eje' }).getByRole('columnheader')).toHaveText([
      'Eje',
      'Correctas',
      'Total',
      'Porcentaje',
    ]);
    await expect(page.getByRole('heading', { level: 2, name: 'Análisis de errores' })).toBeVisible();

    const intentos = await intentosGuardados(page);
    expect(intentos).toHaveLength(1);
    expect(intentos[0].modo).toBe('cuestionario');
  });

  test('la ronda con retroalimentación termina también con el análisis de errores', async ({ page }) => {
    await abrir(page);
    await soloComponente(page, 'Pedagogía y normativa');
    await page.getByRole('button', { name: 'Empezar' }).click();
    for (let n = 1; n <= 3; n++) {
      await responder(page, n === 1);
      await page.getByRole('button', { name: n === 3 ? 'Ver resultado' : 'Siguiente pregunta' }).click();
    }
    await expect(page.getByRole('heading', { level: 2, name: 'Análisis de errores' })).toBeVisible();
    await expect(page.locator('li[data-error]')).toHaveCount(2);
    await expect(page.locator('li[data-acierto]')).toHaveCount(1);
    await sinViolaciones(page);
  });

  test('un eje con menos de 2/3 de aciertos dice Repasa este eje', async ({ page }) => {
    await abrir(page);
    await soloComponente(page, 'Pedagogía y normativa');
    await page.getByRole('radio', { name: 'Prueba escrita' }).check();
    await page.getByRole('button', { name: 'Empezar' }).click();

    // Las dos del caso (Evaluación del aprendizaje) mal; la suelta (Pedagogía y didáctica) bien.
    for (let i = 1; i <= 3; i++) {
      await expect(page.getByRole('heading', { level: 2, name: `Pregunta ${i} de 3` })).toBeVisible();
      const { sufijo, datos } = await preguntaEnPantalla(page);
      const opcion =
        sufijo === 'suelta-1'
          ? datos.opciones.find((o) => o.id === datos.clave)!
          : datos.opciones.find((o) => o.id !== datos.clave)!;
      await page.getByRole('radio', { name: opcion.texto }).check();
      if (i < 3) await page.getByRole('button', { name: 'Siguiente' }).click();
    }
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();

    const tabla = page.getByRole('table', { name: 'Resultado por eje' });
    const bien = tabla.getByRole('row').filter({ hasText: 'Pedagogía y didáctica' });
    const mal = tabla.getByRole('row').filter({ hasText: 'Evaluación del aprendizaje' });
    await expect(bien.getByRole('cell')).toHaveText(['1', '1', '100 %']);
    await expect(bien.getByRole('link', { name: /Repasa este eje/ })).toHaveCount(0);
    await expect(mal.getByRole('cell')).toHaveText(['0', '2', '0 %']);
    await expect(mal.getByRole('link', { name: /Repasa este eje/ })).toHaveAttribute(
      'href',
      /\/aprende\/pedagogico\/que-evalua\/$/
    );
  });

  test('abre con el componente y el eje que llegan en la dirección', async ({ page }) => {
    await page.goto('./entrenar/cuestionario/?componente=pedagogico&eje=pedagogia-y-didactica');
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');

    for (const nombre of NOMBRES) {
      const casilla = grupoComponente(page, nombre).getByRole('checkbox', { name: `Incluir ${nombre}` });
      if (nombre === 'Pedagogía y normativa') await expect(casilla).toBeChecked();
      else await expect(casilla).not.toBeChecked();
    }
    const ejes = grupoComponente(page, 'Pedagogía y normativa').getByRole('listitem');
    await expect(ejes.filter({ hasText: 'Pedagogía y didáctica' }).getByRole('checkbox')).toBeChecked();
    await expect(ejes.filter({ hasText: 'Evaluación del aprendizaje' }).getByRole('checkbox')).not.toBeChecked();
    // Solo la pregunta suelta lleva ese eje en el banco de prueba.
    await expect(page.getByRole('status').filter({ hasText: 'disponible' })).toHaveText(
      'Hay 1 pregunta disponible con esta selección.'
    );
  });

  test('abre con varios ejes de componentes distintos y la ronda trae solo sus preguntas', async ({ page }) => {
    const ejeBlandas = EJES_REFERENCIA.porComponente['competencias-blandas'][0];
    await page.goto(
      `./entrenar/cuestionario/?ejes=pedagogico/pedagogia-y-didactica,nada/inventado,competencias-blandas/${ejeBlandas.id}`
    );
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');

    const marcadas = page.getByRole('group', { name: 'Componentes y ejes' }).getByRole('checkbox', { checked: true });
    await expect(marcadas).toHaveCount(4);
    for (const nombre of ['Pedagogía y normativa', 'Competencias blandas']) {
      await expect(grupoComponente(page, nombre).getByRole('checkbox', { name: `Incluir ${nombre}` })).toBeChecked();
    }
    await expect(grupoComponente(page, 'Pedagogía y normativa').getByRole('checkbox', { name: 'Pedagogía y didáctica' })).toBeChecked();
    await expect(grupoComponente(page, 'Competencias blandas').getByRole('checkbox', { name: ejeBlandas.nombre })).toBeChecked();

    // En el banco de prueba, la suelta de pedagógico y las dos del caso de blandas.
    await expect(page.getByRole('status').filter({ hasText: 'disponible' })).toHaveText(
      'Hay 3 preguntas disponibles con esta selección.'
    );
    await page.getByRole('button', { name: 'Empezar' }).click();
    for (let i = 0; i < 3; i++) {
      const id = (await page.locator('article[data-pregunta]').getAttribute('data-pregunta'))!;
      expect(['pedagogico/suelta-1', 'competencias-blandas/rio-1', 'competencias-blandas/rio-2']).toContain(id);
      await page.locator('article[data-pregunta]').getByRole('radio').first().check();
      await page.getByRole('button', { name: 'Responder' }).click();
      await page.getByRole('button', { name: i < 2 ? 'Siguiente pregunta' : 'Ver resultado' }).click();
    }
    await expect(page.getByRole('heading', { name: 'Resultado' })).toBeVisible();
  });

  test('con una prueba a medias, los temas de la dirección no la tapan ni la borran', async ({ page }) => {
    await abrir(page);
    await page.getByRole('radio', { name: 'Prueba escrita' }).check();
    await page.getByRole('button', { name: 'Empezar' }).click();
    await page.locator('article[data-pregunta] input[type="radio"]').first().check();
    await expect(page.getByRole('button', { name: 'Pregunta 1, respondida' })).toBeVisible();

    await page.goto('./entrenar/cuestionario/?componente=pedagogico&eje=pedagogia-y-didactica');
    await expect(page.getByRole('heading', { level: 2, name: 'Tienes una prueba a medias' })).toBeVisible();
    await expect(page.locator('.prueba-a-medias')).toContainText(/Respondiste 1 de \d+ preguntas\. Su tiempo sigue corriendo\./);
    await page.getByRole('button', { name: 'Practicar estos temas' }).click();
    await expect(page.locator('.configuracion-cuestionario')).toBeFocused();
    await expect(page.getByRole('status').filter({ hasText: 'disponible' })).toHaveText(
      'Hay 1 pregunta disponible con esta selección.'
    );

    await abrir(page);
    await expect(page.getByRole('button', { name: 'Pregunta 1, respondida' })).toBeVisible();
  });

  test('un eje inválido se ignora y queda el componente', async ({ page }) => {
    await page.goto('./entrenar/cuestionario/?componente=pedagogico&eje=inventado');
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
    for (const nombre of NOMBRES) {
      const casilla = grupoComponente(page, nombre).getByRole('checkbox', { name: `Incluir ${nombre}` });
      if (nombre === 'Pedagogía y normativa') await expect(casilla).toBeChecked();
      else await expect(casilla).not.toBeChecked();
    }
    await expect(page.getByRole('radio', { name: 'Retroalimentación' })).toBeChecked();
  });

  test('modo=prueba en la dirección abre en Prueba escrita con solo ese componente', async ({ page }) => {
    await page.goto('./entrenar/cuestionario/?componente=pedagogico&modo=prueba');
    await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
    await expect(page.getByRole('radio', { name: 'Prueba escrita' })).toBeChecked();
    for (const nombre of NOMBRES) {
      const casilla = grupoComponente(page, nombre).getByRole('checkbox', { name: `Incluir ${nombre}` });
      if (nombre === 'Pedagogía y normativa') await expect(casilla).toBeChecked();
      else await expect(casilla).not.toBeChecked();
    }
  });

  test('ignora un componente o un eje inválido en la dirección', async ({ page }) => {
    for (const consulta of [
      '?componente=inventado&eje=pedagogia-y-didactica',
    ]) {
      await page.goto(`./entrenar/cuestionario/${consulta}`);
      await expect(page.locator('.cuestionario-contenedor')).toHaveAttribute('data-listo', 'true');
      for (const nombre of NOMBRES) {
        await expect(
          grupoComponente(page, nombre).getByRole('checkbox', { name: `Incluir ${nombre}` })
        ).toBeChecked();
      }
      await expect(page.getByRole('status').filter({ hasText: 'disponibles' })).toHaveText(
        'Hay 15 preguntas disponibles con esta selección.'
      );
    }
  });

  test('sin violaciones WCAG en la configuración y en el resultado', async ({ page }) => {
    await abrir(page);
    await page.getByRole('radio', { name: 'Prueba escrita' }).check();
    await sinViolaciones(page);

    await soloComponente(page, 'Lectura crítica');
    await page.getByRole('button', { name: 'Empezar' }).click();
    await page.getByRole('button', { name: 'Terminar y calificar' }).click();
    await page.getByRole('button', { name: 'Sí, terminar ahora' }).click();
    await expect(page.getByRole('link', { name: /Repasa este eje/ })).toHaveCount(1);
    await sinViolaciones(page);
  });
});

test.describe('cuestionario sin javascript', () => {
  test.use({ javaScriptEnabled: false });

  test('sin JavaScript avisa', async ({ page }) => {
    await page.goto('./entrenar/cuestionario/');
    expect(await page.content()).toContain('El cuestionario necesita JavaScript');
  });
});
