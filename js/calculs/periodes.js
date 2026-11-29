// Les dates. Un jour est représenté par une « clé » : le texte « 2026-11-29 ».
// Les clés se comparent comme du texte, ce qui rend les filtres très simples.
// On travaille toujours à l'heure locale (jamais en UTC).

const deux = n => String(n).padStart(2, '0');

export const cleDate = d => `${d.getFullYear()}-${deux(d.getMonth() + 1)}-${deux(d.getDate())}`;

/** Clé → objet Date placé à midi (à l'abri des changements d'heure). */
export function dateDeCle(cle) {
  const [a, m, j] = cle.split('-').map(Number);
  return new Date(a, m - 1, j, 12);
}

// Mémoire des résultats : avec des milliers de courses, on évite de recalculer.
const dejaCalcules = new Map();

/** Jour de travail d'un instant : avant `coupe` heures, c'est encore la veille. */
export function cleJour(instant, coupe) {
  const repere = instant * 32 + coupe;
  let cle = dejaCalcules.get(repere);
  if (cle === undefined) {
    const d = new Date(instant);
    if (d.getHours() < coupe) d.setDate(d.getDate() - 1);
    cle = cleDate(d);
    dejaCalcules.set(repere, cle);
  }
  return cle;
}

export function ajouterJours(cle, n) {
  const d = dateDeCle(cle);
  d.setDate(d.getDate() + n);
  return cleDate(d);
}

export const ecartJours = (a, b) => Math.round((dateDeCle(b) - dateDeCle(a)) / 86400000);

/** Position dans la semaine : lundi = 0 … dimanche = 6. */
export const jourSemaine = cle => (dateDeCle(cle).getDay() + 6) % 7;

const dernierJour = (annee, mois) => new Date(annee, mois, 0).getDate(); // mois de 1 à 12

/** La période (jour, semaine, mois ou année) qui contient la date `ref`. */
export function periode(type, ref) {
  const [a, m] = ref.split('-').map(Number);
  if (type === 'jour') return { type, debut: ref, fin: ref };
  if (type === 'semaine') {
    const debut = ajouterJours(ref, -jourSemaine(ref));
    return { type, debut, fin: ajouterJours(debut, 6) };
  }
  if (type === 'mois') return { type, debut: `${a}-${deux(m)}-01`, fin: `${a}-${deux(m)}-${deux(dernierJour(a, m))}` };
  return { type: 'annee', debut: `${a}-01-01`, fin: `${a}-12-31` };
}

/** La période située n crans plus loin (n négatif = dans le passé). */
export function decaler(p, n) {
  if (p.type === 'jour') return periode('jour', ajouterJours(p.debut, n));
  if (p.type === 'semaine') return periode('semaine', ajouterJours(p.debut, 7 * n));
  const d = dateDeCle(p.debut);
  d.setDate(1);
  if (p.type === 'mois') d.setMonth(d.getMonth() + n);
  else d.setFullYear(d.getFullYear() + n);
  return periode(p.type, cleDate(d));
}

export const contient = (p, cle) => cle >= p.debut && cle <= p.fin;

/**
 * La période précédente, pour comparer. Si la période est en cours,
 * on compare à durée égale (ex. lundi→mercredi contre lundi→mercredi).
 */
export function comparaison(p, aujourdhui) {
  const avant = decaler(p, -1);
  if (p.type === 'jour' || !contient(p, aujourdhui) || aujourdhui === p.fin) return avant;
  let fin;
  if (p.type === 'semaine') {
    fin = ajouterJours(avant.debut, ecartJours(p.debut, aujourdhui));
  } else {
    const [, m, j] = aujourdhui.split('-').map(Number);
    const annee = Number(avant.debut.slice(0, 4));
    const mois = p.type === 'mois' ? Number(avant.debut.slice(5, 7)) : m;
    fin = `${annee}-${deux(mois)}-${deux(Math.min(j, dernierJour(annee, mois)))}`;
  }
  return { ...avant, fin };
}

export const formatDate = (cle, options) => dateDeCle(cle).toLocaleDateString('fr-FR', options);
export const majuscule = t => t.charAt(0).toUpperCase() + t.slice(1);

export function libelle(p) {
  if (p.type === 'jour') return majuscule(formatDate(p.debut, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' }));
  if (p.type === 'mois') return majuscule(formatDate(p.debut, { month: 'long', year: 'numeric' }));
  if (p.type === 'annee') return p.debut.slice(0, 4);
  if (p.debut.slice(0, 7) === p.fin.slice(0, 7)) {
    return `${Number(p.debut.slice(8))} – ${formatDate(p.fin, { day: 'numeric', month: 'long', year: 'numeric' })}`;
  }
  const court = { day: 'numeric', month: 'short', year: 'numeric' };
  const debut = p.debut.slice(0, 4) === p.fin.slice(0, 4)
    ? formatDate(p.debut, { day: 'numeric', month: 'short' }) : formatDate(p.debut, court);
  return `${debut} – ${formatDate(p.fin, court)}`;
}
