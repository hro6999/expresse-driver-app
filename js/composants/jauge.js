// Les compteurs façon tableau de bord : un arc de 270° et une aiguille.
// L'arc est fait de petits segments qui s'allument (opacity) ; l'aiguille tourne (transform).
import { el } from './dom.js';
import { apresAffichage, calme } from './effets.js';

const angle = part => -135 + 270 * part;
// Dernière position affichée de chaque jauge (jour, semaine, mois).
const precedentes = new Map();
/** Les prochaines jauges repartiront de zéro. */
export const oublierJauge = () => precedentes.clear();

/** « mini: true » donne la petite version utilisée pour la semaine et le mois. */
export function jauge({ cle, part, contenu, libelle, mini = false }) {
  const segments = mini ? 60 : 90;
  const allumes = p => Math.floor(p * segments + 1e-9);
  const arc = Array.from({ length: segments }, (_, i) =>
    el('i.segment', { style: { '--a': `${angle((i + 0.5) / segments)}deg` } }));
  const reperes = mini ? [] : Array.from({ length: 21 }, (_, i) =>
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

  const depart = precedentes.get(cle) ?? 0;
  regler(depart, depart);
  // La position n'est retenue qu'au moment où elle s'affiche vraiment.
  apresAffichage(() => { precedentes.set(cle, part); regler(part, depart); });

  return el(`div.jauge.${mini ? 'mini' : 'jour'}`, { role: 'img', 'aria-label': libelle },
    el('div.cadran', reperes, arc, aiguille),
    el('div.jauge-centre', contenu));
}
