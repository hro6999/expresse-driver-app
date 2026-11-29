// Champs de formulaire réutilisables.
import { el, icone } from './dom.js';

export const champ = (titre, controle, aide) =>
  el('label.champ', el('span', titre), controle, aide && el('small', aide));

/** Des boutons à choix unique. options = [[valeur, texte, couleur?]] */
export function choix(options, valeur, surChoix, { classe = '', label = '' } = {}) {
  const boite = el('div', { class: `choix ${classe}`, role: 'group', 'aria-label': label });
  const boutons = options.map(([v, texte, couleur]) => el('button', {
    type: 'button', 'aria-pressed': String(v === valeur),
    style: couleur ? { '--c': couleur } : {},
    onclick: () => { regler(v); surChoix(v); }
  }, couleur && el('i.puce'), texte));
  const regler = v => boutons.forEach((b, i) => b.setAttribute('aria-pressed', String(options[i][0] === v)));
  boite.append(...boutons);
  boite.regler = regler;
  return boite;
}

export const saisieMontant = (valeur = '', attributs = {}) =>
  el('input', { type: 'text', inputmode: 'decimal', autocomplete: 'off', placeholder: '0,00', value: valeur, ...attributs });

/** Date et heure au format attendu par le champ du navigateur. */
export function versChampDate(instant) {
  const d = new Date(instant), deux = n => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}T${deux(d.getHours())}:${deux(d.getMinutes())}`;
}
export function lireChampDate(texte) {
  const t = new Date(texte).getTime();
  return Number.isFinite(t) ? t : null;
}

/** Sélecteur « ‹ période › ». */
export function navigateur(libelle, precedent, suivant) {
  return el('div.navigateur',
    el('button.rond', { type: 'button', 'aria-label': 'Période précédente', onclick: precedent }, icone('gauche')),
    el('b', { 'aria-live': 'polite' }, libelle),
    el('button.rond', { type: 'button', 'aria-label': 'Période suivante', disabled: !suivant, onclick: suivant }, icone('droite')));
}

export const vide = (titre, texte) => el('div.vide', el('b', titre), el('p', texte));
