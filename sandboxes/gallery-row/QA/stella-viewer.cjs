// Run with node QA/stella-viewer.cjs. The portable viewer does not depend on the street.
const fs = require('node:fs');
const path = require('node:path');
const esbuild = require('esbuild');
const scene = path.resolve(__dirname, '../World/quarry');
const art = path.resolve(__dirname, '../Content/Gallery/art');
const stella = path.resolve(__dirname, '../../../assets/characters/stella');
const read = (dir, file) => fs.readFileSync(path.join(dir, file), 'utf8');
const data = (dir, file, type) =>
  'data:' + type + ';base64,' + fs.readFileSync(path.join(dir, file)).toString('base64');
const js = esbuild.buildSync({
  entryPoints: [path.join(scene, 'stella-viewer.js')],
  bundle: true, write: false, target: 'es2021', minify: true, legalComments: 'inline',
  logOverride: {'import-is-undefined':'error'}
}).outputFiles[0].text;
const licenses = [read(art, '../THREE-LICENSE.txt'), read(art, 'fraunces-LICENSE.txt'),
  read(art, 'dm-sans-LICENSE.txt')].join('\n').replaceAll('--', '—');
const page = read(scene, 'stella-viewer.html')
  .replace('@@DM@@', data(art, 'dm-sans.woff2', 'font/woff2'))
  .replace('@@FRAUNCES@@', data(art, 'fraunces.woff2', 'font/woff2'))
  .replace('@@CONCEPT@@', data(stella, 'Stella.png', 'image/png'))
  .replace('<!--BUNDLE-->', () => '<!--\n' + licenses + '\n-->\n<script>' +
    js.replace(/<\/script/gi, '<\\/script') + '</script>');
const dest = path.join(stella, 'Stella-3D.html');
fs.writeFileSync(dest, page);
console.log('Built', dest, fs.statSync(dest).size, 'bytes');
