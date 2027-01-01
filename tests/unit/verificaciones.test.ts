import { describe, expect, it } from 'vitest';
import {
  enlacesPegados,
  enlacesRotos,
  faltanEnPrecache,
  noServiblesEnPrecache,
  resolverEnlace,
  textosAjenosEnJson,
  urlsDelPrecache,
} from '../../scripts/lib/verificaciones.mjs';

const ORIGEN = 'https://deauveide.github.io';
const BASE = '/concurso-prueba/';

describe('resolverEnlace', () => {
  it('resuelve una dirección relativa contra la página', () => {
    expect(resolverEnlace('../x/', '/concurso-prueba/entrenar/practica/a/index.html', ORIGEN)).toBe(
      '/concurso-prueba/entrenar/practica/x/'
    );
  });

  it('una dirección absoluta del sitio queda igual', () => {
    expect(resolverEnlace('/concurso-prueba/entrenar/', '/concurso-prueba/index.html', ORIGEN)).toBe(
      '/concurso-prueba/entrenar/'
    );
  });

  it('trata //host/… como externa', () => {
    expect(resolverEnlace('//otro.host/x', '/concurso-prueba/index.html', ORIGEN)).toBeNull();
  });

  it('trata //host/… del mismo host como interna', () => {
    expect(resolverEnlace('//deauveide.github.io/concurso-prueba/x/', '/concurso-prueba/index.html', ORIGEN)).toBe(
      '/concurso-prueba/x/'
    );
  });

  it('quita la consulta y el ancla de una URL completa del mismo origen', () => {
    expect(
      resolverEnlace('https://deauveide.github.io/concurso-prueba/x/?a=1#b', '/concurso-prueba/index.html', ORIGEN)
    ).toBe('/concurso-prueba/x/');
  });

  it('una URL de otro origen y los esquemas que no son páginas son externos', () => {
    expect(resolverEnlace('https://github.com/x', '/concurso-prueba/index.html', ORIGEN)).toBeNull();
    expect(resolverEnlace('mailto:a@b.co', '/concurso-prueba/index.html', ORIGEN)).toBeNull();
    expect(resolverEnlace('data:image/png;base64,AA', '/concurso-prueba/index.html', ORIGEN)).toBeNull();
  });
});

describe('enlacesRotos', () => {
  const archivos = new Set(['index.html', 'entrenar/index.html', '_astro/a.css']);
  const pagina = (html: string) => [{ ruta: 'index.html', html }];

  it('acepta <ruta>index.html y un archivo que existe', () => {
    const html = '<a href="entrenar/">E</a><link href="/concurso-prueba/_astro/a.css"><a href="#arriba">A</a>';
    expect(enlacesRotos(pagina(html), archivos, BASE, ORIGEN)).toEqual([]);
  });

  it('nombra un enlace cuya página no está en la salida', () => {
    const rotos = enlacesRotos(pagina('<a href="/concurso-prueba/no-existe/">X</a>'), archivos, BASE, ORIGEN);
    expect(rotos).toHaveLength(1);
    expect(rotos[0]).toContain('index.html');
    expect(rotos[0]).toContain('/concurso-prueba/no-existe/');
  });

  it('nombra un enlace interno que sale de la base', () => {
    const rotos = enlacesRotos(pagina('<a href="/herramientas/antecedentes/">X</a>'), archivos, BASE, ORIGEN);
    expect(rotos).toHaveLength(1);
    expect(rotos[0]).toContain('/herramientas/antecedentes/');
  });

  it('no mira los enlaces externos', () => {
    expect(enlacesRotos(pagina('<a href="https://github.com/x">G</a>'), archivos, BASE, ORIGEN)).toEqual([]);
  });
});

describe('enlacesPegados', () => {
  it('nombra los enlaces y códigos pegados a la palabra de al lado', () => {
    const html =
      '<body><p>tal como<a href="x">aquí</a>. Usa<code>x</code>ya, (<a href="y">bien</a>) y <strong>bien</strong>.</p><script>a<b</script></body>';
    const motivos = enlacesPegados([{ ruta: 'a/index.html', html }]);
    expect(motivos).toHaveLength(3); // «como<a», «Usa<code» y «</code>ya»
    expect(motivos[0]).toContain('a/index.html');
    expect(motivos[0]).toContain('tal como');
  });
});

describe('textosAjenosEnJson', () => {
  const patrones = [/docente/i, /lengua castellana/i];

  it('devuelve el camino de cada valor string que coincide', () => {
    expect(textosAjenosEnJson({ a: [{ b: 'Lengua Castellana' }] }, patrones)).toEqual(['a.0.b']);
  });

  it('no mira las claves', () => {
    expect(textosAjenosEnJson({ docente: 'nada', lista: [{ 'lengua castellana': 1 }] }, patrones)).toEqual([]);
  });

  it('nombra la raíz si el valor es una cadena', () => {
    expect(textosAjenosEnJson('el docente', patrones)).toEqual(['(raíz)']);
  });
});

const SW = `importScripts("./workbox-3f7093a2.js");
var { n: e, t } = self.workbox.workbox;self.skipWaiting(),e(),t([{url:\`_astro/Base.css\`,revision:null},{url:\`404/\`,revision:\`e8\`},{url:\`entrenar/banco/basico.json\`,revision:\`a1\`},{url:\`entrenar/\`,revision:\`b2\`},{url:\`/concurso-prueba/\`,revision:\`c3\`},{url:"manifest.webmanifest",revision:"d4"}],{});`;

describe('urlsDelPrecache', () => {
  it('lee las URL del precaché de un sw.js', () => {
    expect(urlsDelPrecache(SW)).toEqual(
      new Set(['_astro/Base.css', '404/', 'entrenar/banco/basico.json', 'entrenar/', '/concurso-prueba/', 'manifest.webmanifest'])
    );
  });

  it('con la base, deja relativas las URL absolutas del sitio', () => {
    const urls = urlsDelPrecache(SW, BASE);
    expect(urls.has('')).toBe(true);
    expect(urls.has('/concurso-prueba/')).toBe(false);
  });
});

describe('faltanEnPrecache', () => {
  const precache = urlsDelPrecache(SW, BASE);

  it('acepta páginas como carpeta y JSON por su ruta', () => {
    expect(faltanEnPrecache(['index.html', '404.html', 'entrenar/index.html', 'entrenar/banco/basico.json'], precache)).toEqual(
      []
    );
  });

  it('nombra el .json que falta', () => {
    expect(faltanEnPrecache(['entrenar/banco/basico.json', 'entrenar/banco/aplicado.json'], precache)).toEqual([
      'entrenar/banco/aplicado.json',
    ]);
  });

  it('solo revisa .html y .json', () => {
    expect(faltanEnPrecache(['_astro/otro.js', 'icono.svg'], precache)).toEqual([]);
  });

  it('no exige 404.html: se deja fuera del precaché a propósito', () => {
    expect(faltanEnPrecache(['404.html', 'index.html'], new Set(['']))).toEqual([]);
    expect(faltanEnPrecache(['entrenar/404.html'], new Set())).toEqual(['entrenar/404.html']);
  });
});

describe('noServiblesEnPrecache', () => {
  const precache = urlsDelPrecache(SW, BASE);

  it('nombra 404/: GitHub Pages lo responde con 404 y el worker no se instala', () => {
    const archivos = ['_astro/Base.css', '404.html', 'entrenar/banco/basico.json', 'entrenar/index.html', 'index.html', 'manifest.webmanifest'];
    expect(noServiblesEnPrecache(precache, archivos)).toEqual(['404/']);
  });

  it('404/ no es servible aunque exista 404/index.html', () => {
    expect(noServiblesEnPrecache(new Set(['404/']), ['404/index.html'])).toEqual(['404/']);
  });

  it('una carpeta X/ es servible solo si existe X/index.html; la portada, si existe index.html', () => {
    expect(noServiblesEnPrecache(new Set(['', 'entrenar/', 'aprende/']), ['index.html', 'entrenar/index.html', 'aprende.html'])).toEqual([
      'aprende/',
    ]);
    expect(noServiblesEnPrecache(new Set(['']), [])).toEqual(['(portada)']);
  });

  it('un archivo es servible solo si existe tal cual', () => {
    expect(noServiblesEnPrecache(new Set(['icono.svg', 'falta.js']), ['icono.svg'])).toEqual(['falta.js']);
  });
});
