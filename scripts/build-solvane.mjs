// Exporte exclusivement les deux modes locaux du dépôt public egalland/solvane.
// Usage : node scripts/build-solvane.mjs <clone public> [dossier node_modules]
import { execFileSync } from 'node:child_process';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { createRequire } from 'node:module';
import { join, resolve, posix } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));
const release = '7e03f9a1caf08ef12b07bb077b1f58065d3dcaa6';
if (!process.argv[2]) throw Error('Indiquer le clone du dépôt public de Solvane.');
const source = resolve(process.argv[2]);
const modules = resolve(process.argv[3] || join(root, 'node_modules'));
const { build } = createRequire(import.meta.url)(join(modules, 'esbuild'));
const dist = join(root, 'games', 'solvane');
const git = file => execFileSync('git', ['-C', source, 'show', release + ':' + file], { maxBuffer: 8 << 20 });
const fromGame = file => git(file).toString('utf8').replace(/\r\n/g, '\n');
const read = file => readFileSync(file, 'utf8').replace(/\r\n/g, '\n');
const write = (file, data) => writeFileSync(join(dist, file), data);
const entries = new Map([
  ['lib/battle', 'lib/battle.ts'],
  ...['art','arena','world','windows'].map(name => ['app/' + name, 'app/' + name + '.tsx']),
]);

// Les modules d’origine ne sont jamais modifiés. On exclut le réseau du build,
// y compris les panneaux d’invitation et les joueurs distants de la carte.
function localComponent(id) {
  let s = fromGame(entries.get(id));
  s = s.replace(/^import type .*? from "@\/lib\/online";\n/m, '');
  if (id === 'app/world') {
    s = s.replace(/^  (?:players|invite):.*;\n/gm, '')
      .replace('paused, players, position, open, choose, invite', 'paused, position, open, choose')
      .replace(/^  \/\/ En cas d’arrivée.*\n/m, '')
      .replace(/  const occupied =[\s\S]*?(?=  const grip =)/, '')
      .replace(/ *\{visible\.map\(\(p\) => \([\s\S]*?\n *\)\)\}\n/g, '')
      .replaceAll('Portail des défis', 'Duel sur cet écran');
  }
  if (id === 'app/windows') {
    s = s.replace(/export function Duel\([\s\S]*?(?=export function Monsters\()/, '')
      .replace(/Touche un monstre ou défie un joueur\.[\s\S]*?perd le duel\./,
        'Touche un monstre pour jouer en solo ou choisis « Duel local » pour jouer à deux sur cet écran.');
  }
  if (/\/lib\/online|\b(?:invite|players|fetch|WebSocket)\b/.test(s)) throw Error('Vérifier le mode local de ' + id);
  return s.replace(/"\/([cs]"|boulder\.webp"|grass\.webp")/g, '"./$1');
}

const result = await build({
  stdin: { contents: read(join(root, 'portfolio', 'solvane.tsx')), sourcefile: 'solvane.tsx',
    loader: 'tsx', resolveDir: root },
  plugins: [{
    name: 'solvane-local',
    setup(builder) {
      builder.onResolve({ filter: /^(?:@\/|\.\/)/ }, args => {
        if (args.namespace === 'file' && !args.importer.endsWith('solvane.tsx')) return;
        const id = args.path.startsWith('@') ? args.path.slice(2)
          : posix.join(args.namespace === 'solvane' ? posix.dirname(args.importer) : '', args.path);
        if (!entries.has(id)) throw Error('Module non prévu ' + id);
        return { namespace: 'solvane', path: id };
      });
      builder.onLoad({filter: /.*/, namespace: 'solvane'}, args => ({
        contents: localComponent(args.path), loader: 'tsx', resolveDir: root
      }));
    }
  }],
  bundle: true, minify: true, charset: 'utf8', platform: 'browser', jsx: 'automatic', format: 'esm',
  nodePaths: [modules], legalComments: 'eof', target: 'es2020', write: false,
  define: { 'process.env.NODE_ENV': '"production"' },
});
const css = fromGame('app/globals.css').replaceAll('url(/', 'url(./') + `
.toptools .back-games { width: auto; padding: 0 16px; gap: 7px; }
.toptools .back-games b { font-size: .94rem; }
button:focus-visible { outline: 3px solid #fff3d4; outline-offset: 3px; }
@media (max-width: 430px), (max-height: 500px) {
  .toptools .back-games { width: var(--size); padding: 0; }
  .back-games b { display: none; }
}
`;
const versions = { react:'19.2.6', 'react-dom':'19.2.6', scheduler:'0.27.0', 'lucide-react':'1.31.0', esbuild:'0.28.0' };
const credits = ['Solvane · https://github.com/egalland/solvane/tree/' + release,
  'Édition locale pour Games. Voir aussi les licences d’Alegreya et de DM Sans.'];
for (const [name, version] of Object.entries(versions)) {
  const pkg = JSON.parse(read(join(modules, name, 'package.json')));
  if (pkg.version !== version) throw Error(name + ' ' + version + ' requis');
  if (name !== 'esbuild') credits.push(name + ' ' + version, read(join(modules, name, 'LICENSE')).trim());
}

mkdirSync(dist, { recursive: true });
write('credits.txt', credits.join('\n\n').replace(/ +$/gm,'') + '\n');
write('game.js', result.outputFiles[0].contents);
write('game.css', css);
for (const name of [
  'glade.webp', 'grass.webp', 'boulder.webp', 'phone.webp', 'favicon.svg',
  'alegreya.woff2', 'alegreya-license.txt', 'dmsans.woff2', 'dmsans-license.txt',
  ...Array.from({ length: 10 }, (_,i) => 'c' + i + '.webp'),
  ...Array.from({ length: 15 }, (_,i) => 's' + i + '.webp'),
]) {
  const asset = git('public/' + name);
  write(name, name.endsWith('.txt') ? asset.toString('utf8').replace(/[ \t\r]+$/gm,'').trimEnd() + '\n' : asset);
}
console.log('Solvane · jeu local construit depuis ' + release.slice(0,7));
