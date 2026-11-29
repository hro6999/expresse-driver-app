// Dépenses du mois, et dépenses qui reviennent chaque mois.
import { el, icone } from '../composants/dom.js';
import { navigateur, vide } from '../composants/champs.js';
import { compteur } from '../composants/effets.js';
import { barresHorizontales } from '../composants/graphiques.js';
import { ligneDepense } from '../composants/lignes.js';
import { etat, coupe, aujourdhui } from '../donnees/magasin.js';
import { periode, decaler, libelle, formatDate } from '../calculs/periodes.js';
import { filtrer, parCategorie } from '../calculs/stats.js';
import { prochaineEcheance } from '../calculs/recurrentes.js';
import { CATEGORIES } from '../calculs/constantes.js';
import { formatEuros } from '../calculs/argent.js';
import { formulaireDepense, formulaireModele } from '../formulaires/depense.js';

let mois = null;

export default {
  id: 'depenses',
  rendre(redessiner) {
    const p = mois ?? periode('mois', aujourdhui());
    const liste = filtrer(etat.depenses, p, coupe()).sort((a, b) => b.date - a.date);
    const total = liste.reduce((s, d) => s + d.montant, 0);
    const aller = n => { const cible = decaler(p, n); mois = cible.debut > aujourdhui() || cible.fin >= aujourdhui() ? null : cible; redessiner(true); };
    const modeles = [...etat.recurrentes].sort((a, b) => Number(b.active) - Number(a.active) || b.montant - a.montant);

    return [
      el('div.titre-action', el('h1.titre', 'Dépenses'),
        el('button.bouton.principal-doux', { type: 'button', onclick: () => formulaireDepense() }, icone('plus'), 'Dépense')),
      navigateur(libelle(p), () => aller(-1), p.fin >= aujourdhui() ? null : () => aller(1)),
      el('div.carte.vedette', el('span', 'Total du mois'), el('b', compteur('depenses-total', total, formatEuros))),
      liste.length > 0 && el('div.carte', barresHorizontales(parCategorie(liste).map(c => ({ ...CATEGORIES[c.id], montant: c.montant })))),
      liste.length ? el('div.liste', liste.map(ligneDepense)) : vide('Aucune dépense', 'Rien d’enregistré sur ce mois.'),
      el('h3', 'Chaque mois'),
      modeles.length ? el('div.liste', modeles.map(m => {
        const prochaine = prochaineEcheance(m);
        return el(`button.ligne${m.active ? '' : '.terne'}`, { type: 'button', style: { '--c': CATEGORIES[m.categorie].couleur }, onclick: () => formulaireModele(m) },
          el('i.marque'),
          el('span.texte', el('b', CATEGORIES[m.categorie].nom),
            el('small', [prochaine ? `Prochain ajout le ${formatDate(prochaine, { day: 'numeric', month: 'long' })}` : 'Arrêtée', m.note].filter(Boolean).join(' · '))),
          el('span.montant', el('b', formatEuros(m.montant))));
      })) : el('p.discret', 'Assurance, location… Coche « Répéter chaque mois » en ajoutant une dépense.')
    ];
  }
};
