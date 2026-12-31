import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const read = (file) => readFileSync(new URL(file, import.meta.url), 'utf8');
const out = await build({
  entryPoints: ['src/main.js'],
  bundle: true,
  minify: true,
  format: 'esm',
  write: false,
});
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
const html = read('src/page.html')
  .replace('/*STYLE*/', () => read('src/style.css'))
  .replace('/*GAME*/', () => js);
writeFileSync(new URL('heist.html', import.meta.url), html);
console.log('Built The House That Lies · ' + Math.round(html.length / 1024) + ' KiB');
