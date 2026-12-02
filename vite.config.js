import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// CSP para el sitio estático (GitHub Pages no permite cabeceras propias, así que va
// como <meta>). Todo se sirve desde el mismo origen: sin scripts ni estilos en línea,
// sin terceros. Notas:
//  · img-src data: → la textura de papel es un SVG en data: URI dentro del CSS.
//  · style-src sin 'unsafe-inline': React aplica los style={{}} vía CSSOM, que la
//    CSP no bloquea.
//  · frame-ancestors, report-uri y sandbox no funcionan en <meta>; se omiten.
// Solo en build: el servidor de desarrollo de Vite inyecta estilos y scripts en línea.
const CSP = [
  "default-src 'none'",
  "script-src 'self'",
  "style-src 'self'",
  "font-src 'self'",
  "img-src 'self' data:",
  "connect-src 'self'",
  "manifest-src 'self'",
  "base-uri 'none'",
  "form-action 'none'",
  "object-src 'none'",
].join('; ')

const injectCsp = () => ({
  name: 'inject-csp',
  apply: 'build',
  transformIndexHtml: {
    order: 'post',
    handler: (html) =>
      html.replace(
        '<meta charset="UTF-8" />',
        `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${CSP}" />`,
      ),
  },
})

export default defineConfig({
  base: './',
  plugins: [react(), tailwindcss(), injectCsp()],
  build: {
    // Nada de fuentes o imágenes incrustadas como data: (la CSP solo permite data: en imágenes)
    assetsInlineLimit: 0,
    // Vite añade un polyfill de modulepreload en línea; no hace falta en navegadores actuales
    modulePreload: { polyfill: false },
  },
})
