// Le compteur façon tableau de bord : un arc de 270° et une aiguille.
// L'arc est fait de petits segments qui s'allument (opacity) ; l'aiguille tourne (transform).
import { el } from './dom.js';
import { apresAffichage, calme } from './effets.js';

const SEGMENTS = 90;
const angle = part => -135 + 270 * part;
let precedente = 0;
/** La prochaine jauge repartira de zéro. */
export const oublierJauge = () => { precedente = 0; };

export function jauge(part, contenu, libelleAccessible) {
  const allumes = p => Math.round(p * SEGMENTS);
  const arc = Array.from({ length: SEGMENTS }, (_, i) =>
    el('i.segment', { style: { '--a': `${angle((i + 0.5) / SEGMENTS)}deg` } }));
  const reperes = Array.from({ length: 21 }, (_, i) =>
    el(`i.repere${i % 5 ? '' : '.fort'}`, { style: { '--a': `${angle(i / 20)}deg` } }));
  const aiguille = el('i.aiguille');

  const regler = (p, depuis) => {
    arc.forEach((s, i) => {
      const retard = Math.abs(i - allumes(depuis)) * (900 / Math.max(1, Math.abs(allumes(p) - allumes(depuis))));
      s.style.transitionDelay = calme() ? '0ms' : `${Math.min(retard, 900)}ms`;
      s.classList.toggle('allume', i < allumes(p));
    });
    aiguille.style.transform = `rotate(${angle(p)}deg)`;
  };

  const depart = precedente;
  regler(depart, depart);
  // La position n'est retenue qu'au moment où elle s'affiche vraiment.
  apresAffichage(() => { precedente = part; regler(part, depart); });

  return el('div.jauge', { role: 'img', 'aria-label': libelleAccessible },
    el('div.cadran', reperes, arc, aiguille),
    el('div.jauge-centre', contenu));
}

/** La barre « jauge d'essence » en 20 cases (semaine, mois). */
export function cases(part) {
  const liste = Array.from({ length: 20 }, (_, i) => el('i', { style: { 'transition-delay': `${i * 30}ms` } }));
  apresAffichage(() => liste.forEach((c, i) => c.classList.toggle('allume', i < Math.floor(part * 20 + 1e-9))));
  return el('div.cases', { 'aria-hidden': 'true' }, liste);
}
