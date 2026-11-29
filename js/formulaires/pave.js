// Le gros pavé numérique : plus rapide que le clavier de l'iPhone.
import { el, icone } from '../composants/dom.js';

/** Calcule le texte après une touche (virgule unique, deux décimales au plus). */
export function toucher(texte, touche) {
  if (touche === 'effacer') return texte.slice(0, -1);
  if (touche === ',') return texte.includes(',') ? texte : `${texte || '0'},`;
  const suite = texte === '0' ? touche : texte + touche;
  return /^\d{0,5}(,\d{0,2})?$/.test(suite) ? suite : texte;
}

export function pave(surTouche) {
  const touches = ['1', '2', '3', '4', '5', '6', '7', '8', '9', ',', '0', 'effacer'];
  return el('div.pave', touches.map(t => el('button', {
    type: 'button', 'aria-label': t === 'effacer' ? 'Effacer' : t === ',' ? 'Virgule' : t,
    onclick: () => surTouche(t)
  }, t === 'effacer' ? icone('effacer') : t)));
}
