export interface PiezaAporte {
  id: string;
  titulo: string;
  url: string;
}

/** Enlace para abrir un issue de GitHub prellenado con la pieza que se quiere corregir. */
export function urlAporte(repo: { owner: string; nombre: string }, pieza: PiezaAporte): string {
  const cuerpo = [
    `Pieza: ${pieza.id}`,
    `Página: ${pieza.url}`,
    '',
    '¿Qué corregirías o aportarías? Si puedes, cita la fuente.',
  ].join('\n');
  const params = new URLSearchParams({
    title: `[Aporte] ${pieza.titulo}`,
    labels: 'aporte',
    body: cuerpo,
  });
  return `https://github.com/${repo.owner}/${repo.nombre}/issues/new?${params.toString()}`;
}
