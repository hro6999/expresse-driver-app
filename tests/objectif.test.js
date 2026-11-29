import test from 'node:test';
import assert from 'node:assert/strict';
import { resumeObjectif } from '../js/calculs/objectifs.js';
import { completerReglages, creerSauvegarde, lireSauvegarde } from '../js/calculs/sauvegarde.js';
import { REGLAGES_DEFAUT } from '../js/calculs/constantes.js';

const textes = (ca, objectif) => {
  const r = resumeObjectif(ca, objectif);
  const t = Object.values(r.textes).map(s => s.replace(/[  ]/g, ' '));
  return [...t, r.atteint];
};

test('après une course à 50 € : 50 € sur 250 €, 20 %, encore 200 €', () => {
  assert.deepEqual(textes(5000, 25000), ['50 €', 'sur 250 €', '20 %', 'encore 200 €', false]);
});
test('début de journée', () => {
  assert.deepEqual(textes(0, 25000), ['0 €', 'sur 250 €', '0 %', 'encore 250 €', false]);
});
test('les centimes restent visibles quand il y en a', () => {
  assert.deepEqual(textes(1850, 25000), ['18,50 €', 'sur 250 €', '7 %', 'encore 231,50 €', false]);
});
test('à un centime près : jamais 100 % avant d’y être', () => {
  assert.deepEqual(textes(24999, 25000), ['249,99 €', 'sur 250 €', '99 %', 'encore 0,01 €', false]);
});
test('objectif atteint puis dépassé', () => {
  assert.deepEqual(textes(25000, 25000), ['250 €', 'sur 250 €', '100 %', 'Objectif atteint', true]);
  assert.deepEqual(textes(30000, 25000), ['300 €', 'sur 250 €', '120 %', 'Objectif atteint', true]);
});
test('pas d’objectif réglé : rien à afficher', () => {
  assert.equal(resumeObjectif(5000, 0), null);
});

const jour = reglages => completerReglages(reglages).objectifs.jour;

test('objectif journalier par défaut : 250 €', () => {
  assert.equal(REGLAGES_DEFAUT.objectifs.jour, 25000);
  assert.equal(jour(undefined), 25000);
});
test('ancien réglage resté à 150 € : passe à 250 €, et l’objectif peut être refêté', () => {
  const r = completerReglages({ objectifs: { jour: 15000, semaine: 90000, mois: 360000 }, celebrations: { 'jour:2026-11-29': true, 'semaine:2026-11-23': true } });
  assert.deepEqual(r.objectifs, { jour: 25000, semaine: 125000, mois: 540000 });
  assert.deepEqual(r.celebrations, {});
});
test('un objectif choisi par le chauffeur est conservé', () => {
  assert.equal(jour({ objectifs: { jour: 20000 } }), 20000);
  assert.equal(jour({ objectifs: { jour: 0 } }), 0);
});
test('après la mise à jour, 150 € choisi volontairement reste à 150 €', () => {
  const choisi = { ...completerReglages({ objectifs: { jour: 15000 } }), objectifs: { jour: 15000, semaine: 90000, mois: 360000 } };
  assert.equal(jour(choisi), 15000);
  const sauvegarde = creerSauvegarde({ journees: [], courses: [], depenses: [], recurrentes: [], taches: [], reglages: choisi }, 0);
  assert.equal(lireSauvegarde(sauvegarde).reglages.objectifs.jour, 15000);
});

const version2 = (objectifs, celebrations = {}) => completerReglages({ versionReglages: 2, objectifs, celebrations });

test('objectifs par défaut : 1 250 € par semaine et 5 400 € par mois', () => {
  assert.deepEqual(REGLAGES_DEFAUT.objectifs, { jour: 25000, semaine: 125000, mois: 540000 });
});
test('réglages en version 2 : semaine et mois remplacés, jour conservé, à refêter', () => {
  const r = version2({ jour: 20000, semaine: 90000, mois: 360000 },
    { 'jour:2026-11-29': true, 'semaine:2026-11-23': true, 'mois:2026-11-01': true });
  assert.deepEqual(r.objectifs, { jour: 20000, semaine: 125000, mois: 540000 });
  assert.deepEqual(r.celebrations, { 'jour:2026-11-29': true });
});
test('150 € choisi volontairement en version 2 reste à 150 €', () => {
  assert.equal(version2({ jour: 15000, semaine: 90000, mois: 360000 }).objectifs.jour, 15000);
});
test('après la version 3, les objectifs choisis sont conservés', () => {
  const r = completerReglages({ versionReglages: 3, objectifs: { jour: 25000, semaine: 100000, mois: 0 }, celebrations: { 'semaine:2026-11-23': true } });
  assert.deepEqual(r.objectifs, { jour: 25000, semaine: 100000, mois: 0 });
  assert.deepEqual(r.celebrations, { 'semaine:2026-11-23': true });
});
test('jauge de la semaine : pourcentage arrondi vers le bas', () => {
  assert.deepEqual(textes(81200, 125000), ['812 €', 'sur 1 250 €', '64 %', 'encore 438 €', false]);
});
test('jauge du mois après une seule course : 0 %', () => {
  assert.deepEqual(textes(5000, 540000), ['50 €', 'sur 5 400 €', '0 %', 'encore 5 350 €', false]);
});
