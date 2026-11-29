// Dépenses récurrentes (assurance, location…).
// Un « modèle » retient le dernier mois déjà ajouté (genereJusqua) : ainsi une
// dépense supprimée à la main ne revient pas, et rien n'est ajouté deux fois.
import { cleDate, dateDeCle } from './periodes.js';

export function moisSuivant(mois, n = 1) {
  const d = dateDeCle(`${mois}-01`);
  d.setMonth(d.getMonth() + n);
  return cleDate(d).slice(0, 7);
}

/** Le jour prévu dans un mois donné (le 31 devient le 28 en février, etc.). */
function echeance(mois, jour) {
  const [a, m] = mois.split('-').map(Number);
  return `${mois}-${String(Math.min(jour, new Date(a, m, 0).getDate())).padStart(2, '0')}`;
}

export function nouveauModele({ id, categorie, montant, note, dateCle }) {
  return {
    id, categorie, montant, note,
    jour: Number(dateCle.slice(8)),
    genereJusqua: moisSuivant(dateCle.slice(0, 7), -1),
    fin: null,
    active: true
  };
}

export function prochaineEcheance(modele) {
  if (!modele.active) return null;
  const mois = moisSuivant(modele.genereJusqua);
  return modele.fin && mois > modele.fin ? null : echeance(mois, modele.jour);
}

/** Les dépenses à ajouter jusqu'à aujourd'hui, et les modèles mis à jour. */
export function genererRecurrentes(modeles, aujourdhui) {
  const depenses = [], changes = [];
  for (const modele of modeles) {
    let m = modele;
    for (let date = prochaineEcheance(m); date && date <= aujourdhui; date = prochaineEcheance(m)) {
      const mois = date.slice(0, 7);
      depenses.push({
        id: `${m.id}-${mois}`, modeleId: m.id, date: dateDeCle(date).getTime(),
        categorie: m.categorie, montant: m.montant, note: m.note
      });
      m = { ...m, genereJusqua: mois };
    }
    if (m !== modele) changes.push(m);
  }
  return { depenses, modeles: changes };
}

