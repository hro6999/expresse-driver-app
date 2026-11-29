import test from 'node:test';
import assert from 'node:assert/strict';
import { nouveauModele, genererRecurrentes, prochaineEcheance } from '../js/calculs/recurrentes.js';
import { cleDate } from '../js/calculs/periodes.js';

const modele = (extra = {}) => ({ ...nouveauModele({ id: 'm1', categorie: 'assurance', montant: 9000, note: '', dateCle: '2026-01-31' }), ...extra });
const jours = r => r.depenses.map(d => cleDate(new Date(d.date)));

test('rattrape les mois manqués, le 31 devient le dernier jour du mois', () => {
  const r = genererRecurrentes([modele()], '2026-04-30');
  assert.deepEqual(jours(r), ['2026-01-31', '2026-02-28', '2026-03-31', '2026-04-30']);
  assert.equal(r.modeles[0].genereJusqua, '2026-04');
  assert.equal(r.depenses[0].id, 'm1-2026-01');
  assert.equal(r.depenses[0].montant, 9000);
  assert.equal(r.depenses[0].modeleId, 'm1');
});
test('n’ajoute rien avant le jour prévu', () => {
  assert.deepEqual(jours(genererRecurrentes([modele()], '2026-02-27')), ['2026-01-31']);
});
test('relancer ne crée aucun doublon', () => {
  const r = genererRecurrentes([modele()], '2026-03-31');
  const encore = genererRecurrentes(r.modeles, '2026-03-31');
  assert.deepEqual([encore.depenses.length, encore.modeles.length], [0, 0]);
});
test('passe correctement à l’année suivante', () => {
  const r = genererRecurrentes([modele({ jour: 5, genereJusqua: '2026-11' })], '2027-01-05');
  assert.deepEqual(jours(r), ['2026-12-05', '2027-01-05']);
});
test('modèle arrêté ou terminé', () => {
  assert.equal(genererRecurrentes([modele({ active: false })], '2026-06-30').depenses.length, 0);
  assert.equal(genererRecurrentes([modele({ fin: '2026-02' })], '2026-06-30').depenses.length, 2);
});
test('prochaine échéance affichée', () => {
  assert.equal(prochaineEcheance(modele({ genereJusqua: '2026-01' })), '2026-02-28');
  assert.equal(prochaineEcheance(modele({ active: false })), null);
});
