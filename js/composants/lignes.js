// Les lignes de liste (course, dépense), identiques partout dans l'application.
import { el } from './dom.js';
import { PLATEFORMES, PAIEMENTS, CATEGORIES } from '../calculs/constantes.js';
import { formatEuros } from '../calculs/argent.js';
import { totalCourse } from '../calculs/stats.js';
import { formulaireCourse } from '../formulaires/course.js';
import { formulaireDepense } from '../formulaires/depense.js';

export const heure = instant => new Date(instant).toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });

export function ligneCourse(c) {
  const p = PLATEFORMES[c.plateforme];
  return el('button.ligne', { type: 'button', style: { '--c': p.couleur }, onclick: () => formulaireCourse(c) },
    el('i.marque'),
    el('span.texte', el('b', p.nom),
      el('small', [heure(c.date), PAIEMENTS[c.paiement], c.note].filter(Boolean).join(' · '))),
    el('span.montant', el('b', formatEuros(totalCourse(c))),
      c.pourboire > 0 && el('small', `dont ${formatEuros(c.pourboire)} de pourboire`)));
}

export function ligneDepense(d) {
  const c = CATEGORIES[d.categorie];
  const date = new Date(d.date).toLocaleDateString('fr-FR', { day: 'numeric', month: 'short' });
  return el('button.ligne', { type: 'button', style: { '--c': c.couleur }, onclick: () => formulaireDepense(d) },
    el('i.marque'),
    el('span.texte', el('b', c.nom),
      el('small', [date, d.modeleId && 'chaque mois', d.note].filter(Boolean).join(' · '))),
    el('span.montant', el('b', formatEuros(d.montant))));
}
