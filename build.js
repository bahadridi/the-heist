import { build } from 'esbuild';
import { readFileSync, writeFileSync } from 'node:fs';
const at = (p) => new URL(p, import.meta.url), out = await build({ entryPoints: ['src/main.js'], bundle: true, minify: true, format: 'esm', write: false });
const js = out.outputFiles[0].text.replaceAll('</script', '<\\/script');
writeFileSync(at('heist.html'), readFileSync(at('src/page.html'), 'utf8').replace('/*GAME*/', () => js));
console.log('built heist.html', Math.round(js.length / 1024) + ' KB');
