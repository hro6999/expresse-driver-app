// Le résumé d'une journée (affiché en fin de journée et depuis l'historique).
import { el } from '../composants/dom.js';
import { ouvrirFeuille } from '../composants/feuille.js';
import { vide } from '../composants/champs.js';
import { ligneCourse, ligneDepense, heure } from '../composants/lignes.js';
import { etat, calcul, coupe } from '../donnees/magasin.js';
import { resume, filtrer } from '../calculs/stats.js';
import { periode, libelle } from '../calculs/periodes.js';
import { formatEuros } from '../calculs/argent.js';
import { formatDuree, dureeTravaillee, kmParcourus } from '../calculs/journees.js';
import { formulaireJournee } from './journee.js';

export const tuile = (titre, valeur, classe = '') => el('div.carte.tuile', { class: classe }, el('span', titre), el('b', valeur));
const ou = (v, f = formatEuros) => (v === null ? '—' : f(v));

export function bilanDuJour(jour, titre = null) {
  const p = periode('jour', jour);
  ouvrirFeuille({
    titre: titre ?? libelle(p), vivante: true,
    construire: corps => {
      const r = resume(etat, p, calcul());
      const journees = filtrer(etat.journees, p, coupe(), 'debut').sort((a, b) => a.debut - b.debut);
      const courses = filtrer(etat.courses, p, coupe()).sort((a, b) => b.date - a.date);
      const depenses = filtrer(etat.depenses, p, coupe()).sort((a, b) => b.date - a.date);
      corps.append(el('div.saisie',
        titre && el('p.discret', libelle(p)),
        el('div.carte.vedette', el('span', 'Bénéfice net'), el('b', formatEuros(r.benefice))),
        el('div.tuiles',
          tuile('Heures travaillées', r.heuresMs ? formatDuree(r.heuresMs) : '—'),
          tuile('Courses', `${r.nbCourses}`),
          tuile('Gains', formatEuros(r.ca)),
          tuile('Dépenses', formatEuros(r.depenses)),
          tuile('Gain par heure', ou(r.parHeure)),
          tuile('Gain par km', ou(r.parKm)),
          r.km > 0 && tuile('Kilomètres', `${r.km.toLocaleString('fr-FR')} km`),
          r.pourboires > 0 && tuile('Pourboires', formatEuros(r.pourboires))),
        el('h3', 'Horaires'),
        journees.map(j => el('button.ligne', { type: 'button', onclick: () => formulaireJournee(j) },
          el('i.marque'),
          el('span.texte', el('b', `${heure(j.debut)} → ${j.fin ? heure(j.fin) : 'en cours'}`),
            el('small', kmParcourus(j) === null ? 'Toucher pour modifier' : `${kmParcourus(j)} km`)),
          el('span.montant', el('b', formatDuree(dureeTravaillee(j, Date.now())))))),
        el('button.bouton', { type: 'button', onclick: () => formulaireJournee(null, jour) }, 'Ajouter des horaires'),
        el('h3', 'Courses'),
        courses.length ? courses.map(ligneCourse) : vide('Aucune course', 'Rien d’enregistré ce jour-là.'),
        depenses.length > 0 && [el('h3', 'Dépenses'), depenses.map(ligneDepense)]));
    }
  });
}
