import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';

/** Carpeta del contenido de un paquete de `concursos/`, relativa a la raíz del proyecto. */
export function contenidoDe(id: string): string {
  return `concursos/${id}/contenido`;
}

/** Los paquetes de `concursos/` que tienen `paquete.ts` y `contenido/`, en orden alfabético. */
export function paquetesConContenido(): string[] {
  return readdirSync('concursos', { withFileTypes: true })
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .filter((id) => existsSync(join('concursos', id, 'paquete.ts')) && existsSync(contenidoDe(id)))
    .sort();
}

/** Carpeta del contenido del paquete docente, que es el que leen las pruebas del motor. */
export const CONTENIDO = contenidoDe('docente-2026');

export type Registro = { id: string; datos: unknown };

function listar(dir: string, extensiones: string[]): string[] {
  if (!existsSync(dir)) return [];
  const archivos: string[] = [];
  for (const entrada of readdirSync(dir, { withFileTypes: true })) {
    const ruta = join(dir, entrada.name);
    if (entrada.isDirectory()) archivos.push(...listar(ruta, extensiones));
    else if (extensiones.some((ext) => entrada.name.endsWith(ext))) archivos.push(ruta);
  }
  return archivos.sort();
}

function idDe(dir: string, archivo: string): string {
  return relative(dir, archivo)
    .replaceAll('\\', '/')
    .replace(/\.[^./]+$/, '');
}

export function leerYaml(dir: string): Registro[] {
  return listar(dir, ['.yaml', '.yml']).map((archivo) => ({
    id: idDe(dir, archivo),
    datos: parse(readFileSync(archivo, 'utf8')),
  }));
}

export function leerFrontmatter(dir: string): Registro[] {
  return listar(dir, ['.md', '.mdx']).map((archivo) => {
    const coincidencia = /^---\r?\n([\s\S]*?)\r?\n---/.exec(readFileSync(archivo, 'utf8'));
    return {
      id: idDe(dir, archivo),
      datos: coincidencia ? parse(coincidencia[1]) : undefined,
    };
  });
}
