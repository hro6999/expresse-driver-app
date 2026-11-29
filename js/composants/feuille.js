// Les panneaux qui montent du bas de l'écran, et la demande de confirmation.
import { el, icone } from './dom.js';
import { abonner } from '../donnees/magasin.js';

const ouvertes = [];

/**
 * construire(corps, fermer) remplit le panneau. Avec « vivante: true »,
 * il se redessine quand les données changent.
 */
export function ouvrirFeuille({ titre, construire, vivante = false, petite = false, aLaFermeture }) {
  const retourFocus = document.activeElement;
  const corps = el('div.feuille-corps');
  const titreEl = el('h2', titre);
  const panneau = el(`section.feuille${petite ? '.petite' : ''}`, { role: 'dialog', 'aria-modal': 'true', 'aria-label': titre, tabindex: '-1' },
    el('header.feuille-tete', titreEl,
      el('button.rond', { type: 'button', 'aria-label': 'Fermer', onclick: () => fermer() }, icone('fermer'))),
    corps);
  const fond = el('div.voile', { onclick: e => { if (e.target === fond) fermer(); } }, panneau);
  let desabonner = null, fermee = false;

  function fermer() {
    if (fermee) return;
    fermee = true;
    desabonner?.();
    ouvertes.splice(ouvertes.indexOf(feuille), 1);
    fond.classList.remove('visible');
    setTimeout(() => fond.remove(), 280);
    if (!ouvertes.length) document.getElementById('app').inert = false;
    retourFocus?.focus?.({ preventScroll: true });
    aLaFermeture?.();
  }
  const dessiner = () => {
    const defilement = corps.scrollTop;
    corps.replaceChildren();
    construire(corps, fermer, titreEl);
    corps.scrollTop = defilement;
  };
  const feuille = { fermer, panneau };

  dessiner();
  if (vivante) desabonner = abonner(() => { if (!fermee) dessiner(); });
  document.body.append(fond);
  document.getElementById('app').inert = true;
  ouvertes.push(feuille);
  fond.offsetWidth; // force le navigateur à partir de la position cachée
  fond.classList.add('visible');
  panneau.focus({ preventScroll: true });
  return feuille;
}

export const feuilleOuverte = () => ouvertes.at(-1) ?? null;

addEventListener('keydown', e => { if (e.key === 'Escape') feuilleOuverte()?.fermer(); });

// Quand le clavier de l'iPhone apparaît, on remonte les panneaux au-dessus.
const vue = window.visualViewport;
vue?.addEventListener('resize', () => {
  const clavier = Math.max(0, window.innerHeight - vue.height - vue.offsetTop);
  document.documentElement.style.setProperty('--clavier', `${clavier}px`);
});

/** Renvoie une promesse : true si la personne confirme. */
export function confirmer({ titre, message, bouton = 'Supprimer', danger = true }) {
  return new Promise(resolve => {
    let reponse = false;
    ouvrirFeuille({
      titre, petite: true, aLaFermeture: () => resolve(reponse),
      construire: (corps, fermer) => corps.append(
        el('p.discret', message),
        el('div.paire',
          el('button.bouton', { type: 'button', onclick: fermer }, 'Annuler'),
          el(`button.bouton.${danger ? 'danger' : 'principal'}`, { type: 'button', onclick: () => { reponse = true; fermer(); } }, bouton)))
    });
  });
}
