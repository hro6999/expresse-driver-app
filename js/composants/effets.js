// Les animations « waouh ». Elles n'animent que transform et opacity (fluides),
// et se coupent si l'iPhone est réglé sur « Réduire les animations ».
import { el, icone } from './dom.js';

export const calme = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let message = null, minuterie;
/** Petit message en bas d'écran. */
export function annoncer(texte, erreur = false) {
  message?.remove();
  clearTimeout(minuterie);
  message = el(`div.annonce${erreur ? '.erreur' : ''}`, { role: 'status' }, texte);
  document.body.append(message);
  minuterie = setTimeout(() => message.remove(), erreur ? 5000 : 2200);
}

/** Coche et montant au centre de l'écran après une saisie. */
export function valider(titre, sousTitre) {
  const carte = el('div.validation', { role: 'status' },
    el('div.validation-carte', icone('coche'), el('b', titre), el('small', sousTitre)));
  document.body.append(carte);
  navigator.vibrate?.(30);
  setTimeout(() => carte.remove(), 1300);
}

/** Halo doré et confettis quand un objectif est atteint. */
export function celebrer(texte) {
  annoncer(texte);
  if (calme()) return;
  const scene = el('div.fete', { 'aria-hidden': 'true' }, el('div.halo'));
  const couleurs = ['#e6bd5c', '#ffe7a6', '#3be8ff', '#ffffff'];
  document.body.append(scene);
  const l = innerWidth, h = innerHeight;
  for (let i = 0; i < 80; i++) {
    const c = el('i', { style: { background: couleurs[i % couleurs.length] } });
    scene.append(c);
    const x = l / 2 + (Math.random() - 0.5) * l * 1.2;
    const sommet = h * (0.05 + Math.random() * 0.4);
    c.animate([
      { transform: `translate(${l / 2}px, ${h * 0.75}px) rotate(0)`, opacity: 1 },
      { transform: `translate(${(l / 2 + x) / 2}px, ${sommet}px) rotate(${Math.random() * 360}deg)`, opacity: 1, offset: 0.35 },
      { transform: `translate(${x}px, ${h + 30}px) rotate(${Math.random() * 900}deg)`, opacity: 0 }
    ], { duration: 1600 + Math.random() * 900, easing: 'cubic-bezier(.2,.6,.5,1)', fill: 'forwards' });
  }
  setTimeout(() => scene.remove(), 2700);
}

const dernieres = new Map();
let pasAvant = 0;
/** Fait attendre les compteurs (le temps que la coche de validation passe). */
export const retarderCompteurs = ms => { pasAvant = performance.now() + ms; };

/** Un chiffre qui défile de son ancienne valeur jusqu'à la nouvelle. */
export function compteur(cle, valeur, formater, classe = '') {
  const noeud = el('span', { class: classe });
  const depart = dernieres.get(cle) ?? 0;
  if (calme() || depart === valeur) { dernieres.set(cle, valeur); noeud.textContent = formater(valeur); return noeud; }
  noeud.textContent = formater(depart);
  noeud.setAttribute('aria-label', formater(valeur));
  const t0 = Math.max(performance.now(), pasAvant);
  const pas = maintenant => {
    const p = Math.min(1, Math.max(0, (maintenant - t0) / 900));
    const actuelle = Math.round(depart + (valeur - depart) * (1 - (1 - p) ** 3));
    noeud.textContent = formater(actuelle);
    // On retient la valeur réellement affichée : si l'écran est redessiné entre-temps,
    // le nouveau compteur reprend là au lieu de sauter à la fin.
    if (noeud.isConnected) dernieres.set(cle, actuelle);
    if (p < 1 && (noeud.isConnected || maintenant - t0 < 100)) requestAnimationFrame(pas);
  };
  requestAnimationFrame(pas);
  return noeud;
}

/** Applique l'état final après un premier affichage, pour que la transition se voie. */
export function apresAffichage(fonction) {
  const attente = Math.max(0, pasAvant - performance.now());
  requestAnimationFrame(() => setTimeout(fonction, attente + 30));
}
export const oublierCompteurs = () => dernieres.clear();
