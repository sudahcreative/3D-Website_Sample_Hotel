import { build } from 'esbuild';
import fs from 'node:fs';

const out = await build({
  entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'iife', write: false, target: 'es2020', legalComments: 'none',
});
const js = out.outputFiles[0].text.replace(/<\/script/g, '<\\/script');
const font = (pkg, file, family, weight, style = 'normal') => {
  const b = fs.readFileSync(`node_modules/@fontsource/${pkg}/files/${file}`).toString('base64');
  return `@font-face{font-family:'${family}';font-style:${style};font-weight:${weight};font-display:swap;src:url(data:font/woff2;base64,${b}) format('woff2')}`;
};
const fonts = [
  font('cormorant-garamond', 'cormorant-garamond-latin-300-normal.woff2', 'Cormorant Garamond', 300),
  font('cormorant-garamond', 'cormorant-garamond-latin-400-normal.woff2', 'Cormorant Garamond', 400),
  font('cormorant-garamond', 'cormorant-garamond-latin-500-normal.woff2', 'Cormorant Garamond', 500),
  font('cormorant-garamond', 'cormorant-garamond-latin-400-italic.woff2', 'Cormorant Garamond', 400, 'italic'),
  font('inter', 'inter-latin-300-normal.woff2', 'Inter', 300),
  font('inter', 'inter-latin-400-normal.woff2', 'Inter', 400),
  font('inter', 'inter-latin-500-normal.woff2', 'Inter', 500),
].join('\n');
const logo = 'data:image/png;base64,' + fs.readFileSync('src/sudah.png').toString('base64');
let html = fs.readFileSync('src/index.html', 'utf8');
html = html.replace('/*__FONTS__*/', () => fonts).replace('/*__LOGO__*/', () => logo).replace('/*__APP__*/', () => js);
fs.mkdirSync('dist', { recursive: true });
fs.writeFileSync('dist/index.html', html);
console.log('built', (html.length / 1024).toFixed(0), 'KB');
