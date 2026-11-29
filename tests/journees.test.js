import test from 'node:test';
import assert from 'node:assert/strict';
import { commencer, mettreEnPause, reprendre, terminer, dureeTravaillee, enPause, kmParcourus, verifierJournee } from '../js/calculs/journees.js';
import { le } from './outils.js';

const H = 3600000;

test('journée avec pause : la pause n’est pas comptée', () => {
  let j = commencer('x', le(2026, 11, 28, 20), 1000);
  j = mettreEnPause(j, le(2026, 11, 28, 23));
  assert.equal(enPause(j), true);
  assert.equal(dureeTravaillee(j, le(2026, 11, 29, 1)), 3 * H);
  j = reprendre(j, le(2026, 11, 29, 0));
  j = terminer(j, le(2026, 11, 29, 3), 1180);
  assert.equal(dureeTravaillee(j, le(2026, 11, 30)), 6 * H);
  assert.equal(kmParcourus(j), 180);
});
test('terminer pendant une pause ferme la pause', () => {
  let j = commencer('x', le(2026, 11, 28, 8), null);
  j = mettreEnPause(j, le(2026, 11, 28, 10));
  j = terminer(j, le(2026, 11, 28, 12), null);
  assert.equal(enPause(j), false);
  assert.equal(dureeTravaillee(j, le(2026, 11, 29)), 2 * H);
});
test('deux pauses de suite ne se cumulent pas par erreur', () => {
  let j = commencer('x', le(2026, 11, 28, 8), null);
  j = mettreEnPause(mettreEnPause(j, le(2026, 11, 28, 9)), le(2026, 11, 28, 10));
  assert.equal(j.pauses.length, 1);
});
test('nuit du changement d’heure : durée réelle', () => {
  const j = terminer(commencer('x', le(2026, 10, 24, 22), null), le(2026, 10, 25, 4), null);
  assert.equal(dureeTravaillee(j, 0), 7 * H);
});
test('km inconnus ou incohérents : pas de distance', () => {
  assert.equal(kmParcourus({ kmDebut: 100, kmFin: null }), null);
  assert.equal(kmParcourus({ kmDebut: 100, kmFin: 90 }), null);
});
test('correction manuelle : erreurs expliquées', () => {
  const base = { debut: le(2026, 11, 28, 8), fin: le(2026, 11, 28, 12), pauses: [], kmDebut: 10, kmFin: 20 };
  assert.equal(verifierJournee(base), null);
  assert.match(verifierJournee({ ...base, fin: le(2026, 11, 28, 7) }), /fin/);
  assert.match(verifierJournee({ ...base, kmFin: 5 }), /kilom/);
});
