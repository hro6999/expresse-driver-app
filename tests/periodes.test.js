import test from 'node:test';
import assert from 'node:assert/strict';
import { cleJour, ajouterJours, ecartJours, periode, decaler, comparaison, libelle } from '../js/calculs/periodes.js';
import { le } from './outils.js';

const bornes = p => [p.debut, p.fin];

test('la journée commence à l’heure choisie', () => {
  assert.equal(cleJour(le(2026, 11, 29, 2), 4), '2026-11-28');
  assert.equal(cleJour(le(2026, 11, 29, 3, 59), 4), '2026-11-28');
  assert.equal(cleJour(le(2026, 11, 29, 4), 4), '2026-11-29');
  assert.equal(cleJour(le(2026, 11, 29, 2), 0), '2026-11-29');
});
test('la nuit du 31 décembre reste en décembre et dans l’ancienne année', () => {
  assert.equal(cleJour(le(2027, 1, 1, 1, 30), 4), '2026-12-31');
});
test('changements d’heure d’octobre et de mars', () => {
  assert.equal(cleJour(le(2026, 10, 25, 3, 30), 4), '2026-10-24');
  assert.equal(cleJour(le(2026, 10, 25, 4, 30), 4), '2026-10-25');
  assert.equal(cleJour(le(2027, 3, 28, 3, 30), 4), '2027-03-27');
  assert.equal(cleJour(le(2027, 3, 28, 4, 30), 4), '2027-03-28');
  assert.equal(ajouterJours('2026-10-24', 2), '2026-10-26');
  assert.equal(ajouterJours('2027-03-27', 2), '2027-03-29');
  assert.equal(ecartJours('2027-03-27', '2027-03-29'), 2);
});
test('semaine du lundi au dimanche, à cheval sur deux années', () => {
  for (const jour of ['2026-12-28', '2026-12-31', '2027-01-01', '2027-01-03']) {
    assert.deepEqual(bornes(periode('semaine', jour)), ['2026-12-28', '2027-01-03'], jour);
  }
  assert.deepEqual(bornes(periode('semaine', '2026-11-29')), ['2026-11-23', '2026-11-29']);
});
test('jour, mois et année', () => {
  assert.deepEqual(bornes(periode('jour', '2026-11-29')), ['2026-11-29', '2026-11-29']);
  assert.deepEqual(bornes(periode('mois', '2028-02-10')), ['2028-02-01', '2028-02-29']);
  assert.deepEqual(bornes(periode('annee', '2026-06-15')), ['2026-01-01', '2026-12-31']);
});
test('navigation avec les flèches', () => {
  assert.deepEqual(bornes(decaler(periode('mois', '2026-01-31'), -1)), ['2025-12-01', '2025-12-31']);
  assert.deepEqual(bornes(decaler(periode('mois', '2026-12-05'), 1)), ['2027-01-01', '2027-01-31']);
  assert.deepEqual(bornes(decaler(periode('semaine', '2027-01-01'), -1)), ['2026-12-21', '2026-12-27']);
  assert.deepEqual(bornes(decaler(periode('annee', '2026-03-01'), -1)), ['2025-01-01', '2025-12-31']);
  assert.deepEqual(bornes(decaler(periode('jour', '2027-01-01'), -1)), ['2026-12-31', '2026-12-31']);
});
test('comparaison d’une période terminée : période précédente entière', () => {
  assert.deepEqual(bornes(comparaison(periode('mois', '2026-10-15'), '2026-11-29')), ['2026-09-01', '2026-09-30']);
});
test('comparaison d’une période en cours : même durée écoulée', () => {
  assert.deepEqual(bornes(comparaison(periode('semaine', '2026-11-25'), '2026-11-25')), ['2026-11-16', '2026-11-18']);
  assert.deepEqual(bornes(comparaison(periode('mois', '2026-11-10'), '2026-11-10')), ['2026-10-01', '2026-10-10']);
  assert.deepEqual(bornes(comparaison(periode('mois', '2027-03-31'), '2027-03-30')), ['2027-02-01', '2027-02-28']);
  assert.deepEqual(bornes(comparaison(periode('annee', '2028-02-29'), '2028-02-29')), ['2027-01-01', '2027-02-28']);
  assert.deepEqual(bornes(comparaison(periode('jour', '2026-11-29'), '2026-11-29')), ['2026-11-28', '2026-11-28']);
});
test('libellés en français', () => {
  assert.equal(libelle(periode('jour', '2026-11-29')), 'Dimanche 29 novembre 2026');
  assert.equal(libelle(periode('semaine', '2026-11-29')), '23 – 29 novembre 2026');
  assert.equal(libelle(periode('semaine', '2026-12-30')), '28 déc. 2026 – 3 janv. 2027');
  assert.equal(libelle(periode('mois', '2026-11-29')), 'Novembre 2026');
  assert.equal(libelle(periode('annee', '2026-11-29')), '2026');
});
