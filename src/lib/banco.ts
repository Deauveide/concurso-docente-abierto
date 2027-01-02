import {
  COMPONENTES_POR_AREA,
  type ComponentePractica,
  type Estado,
  type ElaboradoCon,
  type Contexto,
  type Pregunta,
  type Caso,
  type Tarjeta,
  type Fuente,
} from './esquemas';
import { crearAzar, barajar, hashTexto } from './azar';
import { enlace } from './rutas';

export interface FuentePublica {
  titulo: string;
  url: string;
}

/** La lección que explica una pregunta o una tarjeta. */
export interface LeccionPublica {
  /** Como `aprende/<componente>/<slug>`: también es su ruta. */
  id: string;
  titulo: string;
}

export interface ProcedenciaPublica {
  estado: Estado;
  elaborado_con: ElaboradoCon;
  verificado_en: string | null;
}

export interface OpcionPublica {
  id: string;
  texto: string;
  justificacion: string;
}

export interface PreguntaPublica {
  id: string;
  titulo: string;
  componente: ComponentePractica;
  caso: string | null;
  enunciado: string;
  opciones: OpcionPublica[];
  clave: string;
  dificultad: 1 | 2 | 3;
  /** Ids de `EJES_REFERENCIA.porComponente[componente]`. */
  ejes: string[];
  contextos: Contexto[];
  leccion: LeccionPublica | null;
  fuentes: FuentePublica[];
  procedencia: ProcedenciaPublica;
}

export interface CasoPublico {
  id: string;
  titulo: string;
  texto: string;
  atribucion: string | null;
  contextos: Contexto[];
  fuentes: FuentePublica[];
  procedencia: ProcedenciaPublica;
}

export interface BancoComponente {
  componente: ComponentePractica;
  /** El área del banco si el componente es `porArea`; null si el paquete no tiene área activa. */
  area: string | null;
  preguntas: PreguntaPublica[];
  casos: Record<string, CasoPublico>;
}

export interface TarjetaPublica {
  id: string;
  componente: ComponentePractica;
  anverso: string;
  reverso: string;
  leccion: LeccionPublica | null;
  fuentes: FuentePublica[];
  procedencia: ProcedenciaPublica;
}

export interface EntradasBanco {
  preguntas: { id: string; data: Pregunta }[];
  casos: { id: string; data: Caso }[];
  fuentes: { id: string; data: Fuente }[];
  lecciones: { id: string; data: { titulo: string } }[];
}

function resolverLeccion(
  leccion: string | undefined,
  lecciones: EntradasBanco['lecciones'],
  piezaId: string
): LeccionPublica | null {
  if (leccion === undefined) return null;
  const l = lecciones.find((x) => x.id === leccion);
  if (!l) throw new Error(`La pieza ${piezaId} cita la lección inexistente "${leccion}"`);
  return { id: l.id, titulo: l.data.titulo };
}

export function parrafos(texto: string): string[] {
  return texto
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter((p) => p.length > 0);
}

export function construirBanco(
  componente: ComponentePractica,
  area: string | null,
  e: EntradasBanco
): BancoComponente {
  const preguntasFiltradas = e.preguntas
    .filter((p) => {
      if (p.data.componente !== componente) return false;
      if (COMPONENTES_POR_AREA.includes(componente)) return p.data.area === area;
      return true;
    })
    .sort((a, b) => a.id.localeCompare(b.id));

  const fuentesMap = new Map(e.fuentes.map((f) => [f.id, f.data]));
  const casosMap = new Map(e.casos.map((c) => [c.id, c.data]));

  function resolverFuentes(fuenteIds: string[], piezaId: string): FuentePublica[] {
    return fuenteIds.map((id) => {
      const f = fuentesMap.get(id);
      if (!f) throw new Error(`La pieza ${piezaId} cita la fuente inexistente "${id}"`);
      return { titulo: f.titulo, url: f.url };
    });
  }

  function resolverProcedencia(data: {
    estado: Estado;
    elaborado_con: ElaboradoCon;
    verificado_en?: Date | string;
  }): ProcedenciaPublica {
    let verifStr: string | null = null;
    if (data.verificado_en) {
      const d =
        typeof data.verificado_en === 'string'
          ? new Date(data.verificado_en)
          : data.verificado_en;
      verifStr = d.toISOString().slice(0, 10);
    }
    return {
      estado: data.estado,
      elaborado_con: data.elaborado_con,
      verificado_en: verifStr,
    };
  }

  const casosCitados: Record<string, CasoPublico> = {};

  const preguntasPublicas: PreguntaPublica[] = preguntasFiltradas.map((p) => {
    if (p.data.caso) {
      const casoData = casosMap.get(p.data.caso);
      if (!casoData) {
        throw new Error(`La pieza ${p.id} cita el caso inexistente "${p.data.caso}"`);
      }
      if (!casosCitados[p.data.caso]) {
        casosCitados[p.data.caso] = {
          id: p.data.caso,
          titulo: casoData.titulo,
          texto: casoData.texto,
          atribucion: casoData.atribucion ?? null,
          contextos: casoData.contextos ?? [],
          fuentes: resolverFuentes(casoData.fuentes, p.data.caso),
          procedencia: resolverProcedencia(casoData),
        };
      }
    }

    return {
      id: p.id,
      titulo: p.data.titulo,
      componente: p.data.componente,
      caso: p.data.caso ?? null,
      enunciado: p.data.enunciado,
      opciones: p.data.opciones.map((o) => ({
        id: o.id,
        texto: o.texto,
        justificacion: o.justificacion,
      })),
      clave: p.data.clave,
      dificultad: p.data.dificultad,
      ejes: p.data.ejes ?? [],
      contextos: p.data.contextos ?? [],
      leccion: resolverLeccion(p.data.leccion, e.lecciones, p.id),
      fuentes: resolverFuentes(p.data.fuentes, p.id),
      procedencia: resolverProcedencia(p.data),
    };
  });

  return {
    componente,
    area,
    preguntas: preguntasPublicas,
    casos: casosCitados,
  };
}

export function construirTarjetas(
  tarjetas: { id: string; data: Tarjeta }[],
  fuentes: EntradasBanco['fuentes'],
  lecciones: EntradasBanco['lecciones'],
  area: string | null
): TarjetaPublica[] {
  const fuentesMap = new Map(fuentes.map((f) => [f.id, f.data]));

  return tarjetas
    .filter((t) => (COMPONENTES_POR_AREA.includes(t.data.componente) ? t.data.area === area : true))
    .sort((a, b) => a.id.localeCompare(b.id))
    .map((t) => {
      const fuentesPublicas = t.data.fuentes.map((fId) => {
        const f = fuentesMap.get(fId);
        if (!f) throw new Error(`La pieza ${t.id} cita la fuente inexistente "${fId}"`);
        return { titulo: f.titulo, url: f.url };
      });

      let verifStr: string | null = null;
      if (t.data.verificado_en) {
        const d =
          typeof t.data.verificado_en === 'string'
            ? new Date(t.data.verificado_en)
            : t.data.verificado_en;
        verifStr = d.toISOString().slice(0, 10);
      }

      return {
        id: t.id,
        componente: t.data.componente,
        anverso: t.data.anverso,
        reverso: t.data.reverso,
        leccion: resolverLeccion(t.data.leccion, lecciones, t.id),
        fuentes: fuentesPublicas,
        procedencia: {
          estado: t.data.estado,
          elaborado_con: t.data.elaborado_con,
          verificado_en: verifStr,
        },
      };
    });
}

export function ordenOpciones(p: PreguntaPublica, semilla: number): OpcionPublica[] {
  return barajar(p.opciones, crearAzar(semilla ^ hashTexto(p.id)));
}

export async function cargarBanco(componente: ComponentePractica): Promise<BancoComponente> {
  const resp = await fetch(enlace(`/entrenar/banco/${componente}.json`));
  if (!resp.ok) {
    throw new Error(`Error al cargar el banco de ${componente}: ${resp.status}`);
  }
  return resp.json();
}

export async function cargarTarjetas(): Promise<TarjetaPublica[]> {
  const resp = await fetch(enlace('/entrenar/tarjetas.json'));
  if (!resp.ok) {
    throw new Error(`Error al cargar las tarjetas: ${resp.status}`);
  }
  return resp.json();
}

/** El caso de una pregunta, o null si es suelta. */
export function casoDe(bancos: readonly BancoComponente[], p: PreguntaPublica): CasoPublico | null {
  if (!p.caso) return null;
  return bancos.find((b) => b.componente === p.componente)?.casos[p.caso] ?? null;
}
