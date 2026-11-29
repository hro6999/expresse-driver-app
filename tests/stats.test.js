import test from 'node:test';
import assert from 'node:assert/strict';
import * as S from '../js/calculs/stats.js';
import { periode } from '../js/calculs/periodes.js';
import { le, course, depense, journee, donnees } from './outils.js';

const H = 3600000;
const opts = { coupe: 4, maintenant: le(2027, 1, 10) };
const jeu = donnees({
  courses: [
    course(le(2026, 11, 30, 22), 2000, { pourboire: 200 }),
    course(le(2026, 12, 1, 2), 3000, { plateforme: 'bolt' }),   // nuit du 30 novembre
    course(le(2026, 12, 1, 6), 1000, { plateforme: 'perso' }),
    course(le(2026, 12, 31, 23), 4000),
    course(le(2027, 1, 1, 3), 5000),                            // nuit du 31 décembre
    course(le(2027, 1, 1, 12), 6000, { plateforme: 'heetch' })
  ],
  depenses: [depense(le(2026, 11, 30, 12), 1500), depense(le(2026, 12, 15), 500, { categorie: 'lavage' }), depense(le(2027, 1, 2), 700)],
  journees: [journee(le(2026, 11, 30, 20), le(2026, 12, 1, 3), { kmDebut: 100, kmFin: 160 })]
});
const r = (type, ref) => S.resume(jeu, periode(type, ref), opts);

test('totaux du jour : la nuit compte pour la veille', () => {
  const x = r('jour', '2026-11-30');
  assert.equal(x.ca, 5200);
  assert.equal(x.pourboires, 200);
  assert.equal(x.nbCourses, 2);
  assert.equal(x.depenses, 1500);
  assert.equal(x.benefice, 3700);
  assert.equal(x.joursTravailles, 1);
  assert.equal(x.heuresMs, 7 * H);
  assert.equal(x.km, 60);
  assert.equal(x.moyCourse, 2600);
  assert.equal(x.parHeure, Math.round(5200 / 7));
  assert.equal(x.parKm, Math.round(5200 / 60));
  assert.equal(x.parJour, 5200);
});
test('changement de mois', () => {
  assert.equal(r('mois', '2026-11-01').ca, 5200);
  assert.equal(r('mois', '2026-12-01').ca, 1000 + 4000 + 5000);
  assert.equal(r('mois', '2026-12-01').depenses, 500);
});
test('changement d’année, et semaine à cheval', () => {
  assert.equal(r('annee', '2026-01-01').ca, 15200);
  assert.equal(r('annee', '2027-01-01').ca, 6000);
  assert.equal(r('semaine', '2027-01-01').ca, 15000);
  assert.equal(r('semaine', '2027-01-01').depenses, 700);
});
test('le gain par heure ignore les jours sans horaires', () => {
  // Décembre n’a aucune journée enregistrée : pas de moyenne inventée.
  assert.equal(r('mois', '2026-12-01').parHeure, null);
  assert.equal(r('mois', '2026-12-01').parKm, null);
  const tout = r('annee', '2026-01-01');
  assert.equal(tout.parHeure, Math.round(5200 / 7));
});
test('période vide : zéros et moyennes absentes', () => {
  const x = r('mois', '2025-05-01');
  assert.deepEqual([x.ca, x.benefice, x.nbCourses, x.joursTravailles], [0, 0, 0, 0]);
  assert.deepEqual([x.moyCourse, x.parHeure, x.parJour, x.parKm], [null, null, null, null]);
});
test('évolution en pourcentage', () => {
  assert.equal(S.variation(150, 100), 50);
  assert.equal(S.variation(50, 100), -50);
  assert.equal(S.variation(100, -100), 200);
  assert.equal(S.variation(100, 0), null);
  assert.equal(S.variation(null, 100), null);
});
test('couleur : une dépense qui baisse est une bonne nouvelle', () => {
  assert.equal(S.sens('ca', 10), 'mieux');
  assert.equal(S.sens('ca', -10), 'moins');
  assert.equal(S.sens('depenses', -10), 'mieux');
  assert.equal(S.sens('depenses', 10), 'moins');
  assert.equal(S.sens('heuresMs', 10), 'neutre');
  assert.equal(S.sens('ca', 0), 'neutre');
});
test('répartition par plateforme, triée, en pourcentage', () => {
  const p = S.parPlateforme(jeu.courses);
  assert.deepEqual(p.map(x => x.id), ['uber', 'heetch', 'bolt', 'perso']);
  assert.equal(p[0].montant, 11200);
  assert.equal(p[0].nombre, 3);
  assert.equal(p[0].moyenne, Math.round(11200 / 3));
  assert.equal(Math.round(p.reduce((s, x) => s + x.part, 0)), 100);
});
test('graphique de la semaine : sept jours, lundi en premier', () => {
  const s = S.serie(jeu.courses, periode('semaine', '2027-01-01'), 4);
  assert.equal(s.length, 7);
  assert.deepEqual(s.map(x => x.valeur), [0, 0, 0, 9000, 6000, 0, 0]);
  assert.equal(s[0].etiquette, 'lun');
});
test('graphique du mois : semaines coupées aux limites du mois', () => {
  const s = S.serie(jeu.courses, periode('mois', '2026-12-01'), 4);
  assert.deepEqual(s.map(x => x.etiquette), ['1-6', '7-13', '14-20', '21-27', '28-31']);
  assert.deepEqual(s.map(x => x.valeur), [1000, 0, 0, 0, 9000]);
});
test('graphique de l’année : douze mois', () => {
  const s = S.serie(jeu.courses, periode('annee', '2026-01-01'), 4);
  assert.equal(s.length, 12);
  assert.equal(s[10].valeur, 5200);
  assert.equal(s[11].valeur, 10000);
});
test('graphique du jour : heures dans l’ordre de la journée de travail', () => {
  const s = S.serie(jeu.courses, periode('jour', '2026-11-30'), 4);
  assert.deepEqual(s.map(x => x.valeur), [2200, 0, 0, 0, 3000]);
  assert.equal(s[0].etiquette, '22h');
  assert.equal(s[4].etiquette, '2h');
});
test('dépenses par catégorie', () => {
  assert.deepEqual(S.parCategorie(jeu.depenses).map(x => [x.id, x.montant]), [['carburant', 2200], ['lavage', 500]]);
});
test('meilleur jour : moyenne par jour travaillé', () => {
  const j = S.meilleursJours([
    course(le(2026, 11, 23), 1000), course(le(2026, 11, 30), 3000),  // deux lundis
    course(le(2026, 11, 24), 1500), course(le(2026, 11, 24, 15), 1000)
  ], 4);
  assert.equal(j.length, 7);
  assert.equal(j[0].moyenne, 2000);
  assert.equal(j[1].moyenne, 2500);
  assert.equal(j[2].moyenne, 0);
});
test('meilleures heures : euros par heure réellement travaillée', () => {
  const journees = [1, 2].map(d => journee(le(2026, 11, d, 8), le(2026, 11, d, 10)));
  const courses = [course(le(2026, 11, 1, 8, 30), 3000), course(le(2026, 11, 2, 9, 30), 1000), course(le(2026, 11, 9, 8), 99999)];
  const m = S.meilleuresHeures(courses, journees, opts);
  assert.equal(m.mode, 'horaire');
  assert.deepEqual(m.heures.map(h => [h.heure, h.valeur]), [[8, 1500], [9, 500]]);
});
test('meilleures heures sans journées : total encaissé par heure', () => {
  const m = S.meilleuresHeures([course(le(2026, 11, 1, 18), 3000)], [], opts);
  assert.equal(m.mode, 'total');
  assert.deepEqual(m.heures.map(h => [h.heure, h.valeur]), [[18, 3000]]);
});
test('bénéfice estimé après charges', () => {
  const x = { ca: 10000, depenses: 4000, benefice: 6000 };
  assert.deepEqual(S.apresCharges(x, 22, 'ca'), { charges: 2200, net: 3800 });
  assert.deepEqual(S.apresCharges(x, 22, 'benefice'), { charges: 1320, net: 4680 });
  assert.deepEqual(S.apresCharges({ ca: 0, depenses: 500, benefice: -500 }, 22, 'benefice'), { charges: 0, net: -500 });
});
test('progression vers un objectif', () => {
  assert.deepEqual(S.progression(14850, 20000), { part: 0.7425, reste: 5150, atteint: false });
  assert.deepEqual(S.progression(25000, 20000), { part: 1, reste: 0, atteint: true });
  assert.deepEqual(S.progression(100, 0), { part: 0, reste: 0, atteint: false });
});
