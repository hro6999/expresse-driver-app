// Petites fabriques pour écrire des tests lisibles.
let n = 0;
export const le = (a, m, j, h = 12, min = 0) => new Date(a, m - 1, j, h, min).getTime();
export const course = (date, montant, extra = {}) =>
  ({ id: `c${++n}`, date, plateforme: 'uber', montant, pourboire: 0, paiement: 'appli', note: '', ...extra });
export const depense = (date, montant, extra = {}) =>
  ({ id: `d${++n}`, date, categorie: 'carburant', montant, note: '', ...extra });
export const journee = (debut, fin, extra = {}) =>
  ({ id: `j${++n}`, debut, fin, pauses: [], kmDebut: null, kmFin: null, ...extra });
export const donnees = (extra = {}) =>
  ({ journees: [], courses: [], depenses: [], recurrentes: [], taches: [], ...extra });
