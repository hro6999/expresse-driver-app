import test from 'node:test';
import assert from 'node:assert/strict';
import { genererCSV } from '../js/calculs/csv.js';
import { creerSauvegarde, lireSauvegarde, rappelNecessaire } from '../js/calculs/sauvegarde.js';
import { periode } from '../js/calculs/periodes.js';
import { REGLAGES_DEFAUT } from '../js/calculs/constantes.js';
import { le, course, depense, journee, donnees } from './outils.js';

const jeu = donnees({
  courses: [course(le(2027, 1, 1, 2, 5), 1250, { pourboire: 100, note: 'Gare ; "Part-Dieu"' }), course(le(2027, 1, 1, 9), 9999)],
  depenses: [depense(le(2026, 12, 2), 4000, { note: '=SOMME(A1)' })],
  journees: [journee(le(2026, 12, 31, 20), le(2027, 1, 1, 3))],
  recurrentes: [{ id: 'm', categorie: 'assurance', montant: 1, note: '', jour: 1, genereJusqua: '2026-12', fin: null, active: true }],
  taches: [{ id: 't', jour: '2026-12-02', type: 'rdv', heure: '10:00', texte: 'Garage', faite: false }]
});

test('CSV lisible par un tableur français', () => {
  const csv = genererCSV(jeu, periode('mois', '2026-12-01'), 4);
  assert.ok(csv.startsWith('﻿'), 'marque UTF-8');
  const lignes = csv.slice(1).trimEnd().split('\r\n');
  assert.equal(lignes[0], 'Journée de travail;Date;Heure;Type;Plateforme ou catégorie;Paiement;Recette;Pourboire;Dépense;Note');
  assert.equal(lignes.length, 3);
  assert.equal(lignes[1], "02/12/2026;02/12/2026;12:00;Dépense;Carburant / recharge;;;;40,00;'=SOMME(A1)");
  assert.equal(lignes[2], '31/12/2026;01/01/2027;02:05;Course;Uber;Appli;12,50;1,00;;"Gare ; ""Part-Dieu"""');
});
test('sauvegarde puis restauration : tout revient à l’identique', () => {
  const reglages = { ...REGLAGES_DEFAUT, tauxCharges: 21.2, objectifs: { jour: 20000, semaine: 1, mois: 2 } };
  const texte = creerSauvegarde({ ...jeu, reglages }, le(2027, 1, 2));
  const lu = lireSauvegarde(texte);
  for (const cle of ['journees', 'courses', 'depenses', 'recurrentes', 'taches']) assert.deepEqual(lu[cle], jeu[cle], cle);
  assert.deepEqual(lu.reglages, reglages);
});
test('fichier refusé avec un message clair', () => {
  assert.throws(() => lireSauvegarde('bonjour'), /pas une sauvegarde/);
  assert.throws(() => lireSauvegarde('{"a":1}'), /pas une sauvegarde/);
  const abime = JSON.parse(creerSauvegarde({ ...jeu, reglages: REGLAGES_DEFAUT }, 0));
  abime.donnees.courses[0].montant = 'beaucoup';
  assert.throws(() => lireSauvegarde(JSON.stringify(abime)), /abîmé/);
  abime.donnees.courses = null;
  assert.throws(() => lireSauvegarde(JSON.stringify(abime)), /abîmé/);
  const futur = JSON.parse(creerSauvegarde({ ...jeu, reglages: REGLAGES_DEFAUT }, 0));
  futur.version = 99;
  assert.throws(() => lireSauvegarde(JSON.stringify(futur)), /plus récente/);
});
test('rappel de sauvegarde chaque semaine, seulement s’il y a des données', () => {
  const maintenant = le(2027, 1, 20);
  const r = { ...REGLAGES_DEFAUT, premiereUtilisation: le(2027, 1, 1) };
  assert.equal(rappelNecessaire(r, jeu, maintenant), true);
  assert.equal(rappelNecessaire(r, donnees(), maintenant), false);
  assert.equal(rappelNecessaire({ ...r, derniereSauvegarde: le(2027, 1, 15) }, jeu, maintenant), false);
  assert.equal(rappelNecessaire({ ...r, derniereSauvegarde: le(2027, 1, 13, 11) }, jeu, maintenant), true);
  assert.equal(rappelNecessaire({ ...r, premiereUtilisation: le(2027, 1, 18) }, jeu, maintenant), false);
});
