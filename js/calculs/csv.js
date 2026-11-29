// Export pour la comptabilité : séparateur « ; », virgule décimale,
// et marque UTF-8 au début pour que les accents s'affichent dans Excel.
import { cleJour, contient } from './periodes.js';
import { formatNombre } from './argent.js';
import { PLATEFORMES, PAIEMENTS, CATEGORIES } from './constantes.js';

const deux = n => String(n).padStart(2, '0');
const dateFr = cle => cle.split('-').reverse().join('/');

function champ(valeur) {
  let t = String(valeur);
  // Une note commençant par = + - @ serait exécutée comme une formule par un tableur.
  if (/^[=+\-@\t\r]/.test(t)) t = `'${t}`;
  return /[;"\r\n]/.test(t) ? `"${t.replace(/"/g, '""')}"` : t;
}

export function genererCSV(donnees, p, coupe) {
  const mouvements = [
    ...donnees.courses.map(c => ({
      date: c.date, type: 'Course', nom: PLATEFORMES[c.plateforme].nom, paiement: PAIEMENTS[c.paiement],
      recette: formatNombre(c.montant), pourboire: c.pourboire ? formatNombre(c.pourboire) : '', depense: '', note: c.note
    })),
    ...donnees.depenses.map(d => ({
      date: d.date, type: 'Dépense', nom: CATEGORIES[d.categorie].nom, paiement: '',
      recette: '', pourboire: '', depense: formatNombre(d.montant), note: d.note
    }))
  ].filter(m => contient(p, cleJour(m.date, coupe))).sort((a, b) => a.date - b.date);

  const lignes = [['Journée de travail', 'Date', 'Heure', 'Type', 'Plateforme ou catégorie', 'Paiement', 'Recette', 'Pourboire', 'Dépense', 'Note']];
  for (const m of mouvements) {
    const d = new Date(m.date);
    lignes.push([
      dateFr(cleJour(m.date, coupe)),
      `${deux(d.getDate())}/${deux(d.getMonth() + 1)}/${d.getFullYear()}`,
      `${deux(d.getHours())}:${deux(d.getMinutes())}`,
      m.type, m.nom, m.paiement, m.recette, m.pourboire, m.depense, m.note
    ]);
  }
  return '﻿' + lignes.map(l => l.map(champ).join(';')).join('\r\n') + '\r\n';
}
