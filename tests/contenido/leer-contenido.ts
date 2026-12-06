import { existsSync, readdirSync, readFileSync } from 'node:fs';
import { join, relative } from 'node:path';
import { parse } from 'yaml';

/** Carpeta del contenido del paquete docente, que es el que leen las pruebas. */
export const CONTENIDO = 'concursos/docente-2026/contenido';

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
