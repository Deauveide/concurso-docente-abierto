import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import type { Server } from 'node:http';
import type { AddressInfo } from 'node:net';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { servirEstatico } from '../../scripts/servir-estatico.mjs';

let carpeta: string;
let servidor: Server;
let raiz: string;

beforeAll(async () => {
  carpeta = mkdtempSync(join(tmpdir(), 'servir-estatico-'));
  writeFileSync(join(carpeta, 'index.html'), '<h1>Portada montada</h1>');
  mkdirSync(join(carpeta, 'entrenar', 'banco'), { recursive: true });
  writeFileSync(join(carpeta, 'entrenar', 'index.html'), '<h1>Entrenar</h1>');
  writeFileSync(join(carpeta, 'entrenar', 'banco', 'basico.json'), '{"preguntas":[]}');
  servidor = servirEstatico([{ prefijo: '/concurso-prueba', carpeta }], 0);
  await new Promise<void>((resolve) => servidor.once('listening', () => resolve()));
  raiz = `http://127.0.0.1:${(servidor.address() as AddressInfo).port}`;
});

afterAll(async () => {
  await new Promise<void>((resolve) => servidor.close(() => resolve()));
  rmSync(carpeta, { recursive: true, force: true });
});

describe('servirEstatico', () => {
  it('/concurso-prueba/ sirve el index.html montado', async () => {
    const r = await fetch(`${raiz}/concurso-prueba/`);
    expect(r.status).toBe(200);
    expect(r.headers.get('content-type')).toContain('text/html');
    expect(await r.text()).toContain('Portada montada');
  });

  it('sirve el index.html de una subcarpeta y un JSON con su tipo', async () => {
    expect(await (await fetch(`${raiz}/concurso-prueba/entrenar/`)).text()).toContain('Entrenar');
    const json = await fetch(`${raiz}/concurso-prueba/entrenar/banco/basico.json`);
    expect(json.headers.get('content-type')).toContain('application/json');
  });

  it('una ruta inexistente da 404', async () => {
    expect((await fetch(`${raiz}/concurso-prueba/no-existe/`)).status).toBe(404);
    expect((await fetch(`${raiz}/otro-sitio/`)).status).toBe(404);
  });

  it('no sale de la carpeta montada', async () => {
    expect((await fetch(`${raiz}/concurso-prueba/..%2f..%2fpackage.json`)).status).toBe(404);
  });
});
