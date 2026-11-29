import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, existsSync } from 'node:fs';
import { execFileSync } from 'node:child_process';

const sw = readFileSync('sw.js', 'utf8');
const liste = [...sw.slice(sw.indexOf('const FICHIERS'), sw.indexOf('];')).matchAll(/'([^']+)'/g)].map(m => m[1]);

test('tous les fichiers de l’appli sont copiés pour le hors connexion', () => {
  const attendus = [...execFileSync('sh', ['outils/liste-fichiers.sh'], { encoding: 'utf8' }).matchAll(/'([^']+)'/g)].map(m => m[1]);
  assert.deepEqual(liste, attendus);
  for (const f of liste) assert.ok(existsSync(f), f);
});
test('chaque fichier importé existe', () => {
  for (const f of liste.filter(f => f.endsWith('.js'))) {
    for (const [, cible] of readFileSync(f, 'utf8').matchAll(/from '(\.[^']+)'/g)) {
      const chemin = new URL(cible, new URL(f, 'file:///racine/')).pathname.replace('/racine/', './');
      assert.ok(liste.includes(chemin), `${f} importe ${cible}`);
    }
  }
});
