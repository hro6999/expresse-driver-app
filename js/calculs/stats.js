// Tous les calculs du tableau de bord. Ces fonctions ne font que calculer :
// elles reçoivent des listes et renvoient des résultats, ce qui permet de les tester.
import { cleJour, contient, jourSemaine, ajouterJours, formatDate, majuscule, periode as periodeDe } from './periodes.js';
import { dureeTravaillee, kmParcourus, intervalles } from './journees.js';

export const totalCourse = c => c.montant + c.pourboire;
const somme = (liste, f) => liste.reduce((total, x) => total + f(x), 0);
const diviser = (a, b) => (b > 0 ? Math.round(a / b) : null);

export const filtrer = (liste, p, coupe, champ = 'date') =>
  liste.filter(x => contient(p, cleJour(x[champ], coupe)));

/** Le résumé d'une période. Les montants sont en centimes. */
export function resume(donnees, p, { coupe, maintenant }) {
  const courses = filtrer(donnees.courses, p, coupe);
  const depenses = somme(filtrer(donnees.depenses, p, coupe), d => d.montant);
  const journees = filtrer(donnees.journees, p, coupe, 'debut');

  const ca = somme(courses, totalCourse);
  const joursAvecCourse = new Set(courses.map(c => cleJour(c.date, coupe)));
  const jours = new Set([...joursAvecCourse, ...journees.map(j => cleJour(j.debut, coupe))]);

  const heuresMs = somme(journees, j => dureeTravaillee(j, maintenant));
  const avecKm = journees.filter(j => kmParcourus(j) !== null);
  const km = somme(avecKm, kmParcourus);

  // Gain par heure et par km : seulement les jours où l'information existe,
  // sinon un jour sans horaires gonflerait la moyenne.
  const gainDesJours = liste => {
    const cles = new Set(liste.map(j => cleJour(j.debut, coupe)));
    return somme(courses.filter(c => cles.has(cleJour(c.date, coupe))), totalCourse);
  };

  return {
    ca,
    pourboires: somme(courses, c => c.pourboire),
    depenses,
    benefice: ca - depenses,
    nbCourses: courses.length,
    joursTravailles: jours.size,
    heuresMs,
    km,
    moyCourse: diviser(ca, courses.length),
    parHeure: heuresMs > 0 ? Math.round(gainDesJours(journees) / (heuresMs / 3600000)) : null,
    parJour: diviser(ca, jours.size),
    parKm: diviser(gainDesJours(avecKm), km)
  };
}

export function variation(actuel, precedent) {
  if (actuel === null || precedent === null || precedent === 0) return null;
  return ((actuel - precedent) / Math.abs(precedent)) * 100;
}

/** Vert, rouge ou gris ? Dépenser moins est une bonne nouvelle. */
export function sens(champ, ecart) {
  if (!ecart || ['heuresMs', 'joursTravailles', 'km'].includes(champ)) return 'neutre';
  const hausse = ecart > 0;
  return (champ === 'depenses' ? !hausse : hausse) ? 'mieux' : 'moins';
}

function grouper(liste, champ, valeur) {
  const groupes = new Map();
  for (const x of liste) {
    const g = groupes.get(x[champ]) ?? { id: x[champ], montant: 0, nombre: 0 };
    g.montant += valeur(x);
    g.nombre += 1;
    groupes.set(x[champ], g);
  }
  return [...groupes.values()].sort((a, b) => b.montant - a.montant);
}

export function parPlateforme(courses) {
  const total = somme(courses, totalCourse);
  return grouper(courses, 'plateforme', totalCourse).map(g => ({
    ...g, part: total ? (g.montant / total) * 100 : 0, moyenne: Math.round(g.montant / g.nombre)
  }));
}

export const parCategorie = depenses => grouper(depenses, 'categorie', d => d.montant);

/** Les barres du graphique des gains, selon la période choisie. */
export function serie(toutes, p, coupe) {
  const courses = filtrer(toutes, p, coupe);
  const parJour = new Map();
  for (const c of courses) {
    const cle = cleJour(c.date, coupe);
    parJour.set(cle, (parJour.get(cle) ?? 0) + totalCourse(c));
  }
  const entre = (debut, fin) => {
    let total = 0;
    for (const [cle, v] of parJour) if (cle >= debut && cle <= fin) total += v;
    return total;
  };
  const barre = (cle, etiquette, titre, valeur) => ({ cle, etiquette, titre, valeur });

  if (p.type === 'semaine') {
    return Array.from({ length: 7 }, (_, i) => {
      const cle = ajouterJours(p.debut, i);
      return barre(cle, formatDate(cle, { weekday: 'short' }).replace('.', ''),
        majuscule(formatDate(cle, { weekday: 'long', day: 'numeric', month: 'long' })), entre(cle, cle));
    });
  }
  if (p.type === 'mois') {
    const barres = [];
    for (let debut = p.debut; debut <= p.fin;) {
      const dimanche = periodeDe('semaine', debut).fin;
      const fin = dimanche < p.fin ? dimanche : p.fin;
      const a = Number(debut.slice(8)), b = Number(fin.slice(8));
      barres.push(barre(debut, a === b ? `${a}` : `${a}-${b}`,
        `Du ${a} au ${formatDate(fin, { day: 'numeric', month: 'long' })}`, entre(debut, fin)));
      debut = ajouterJours(fin, 1);
    }
    return barres;
  }
  if (p.type === 'annee') {
    const annee = p.debut.slice(0, 4);
    return Array.from({ length: 12 }, (_, i) => {
      const m = periodeDe('mois', `${annee}-${String(i + 1).padStart(2, '0')}-01`);
      return barre(m.debut, formatDate(m.debut, { month: 'narrow' }),
        majuscule(formatDate(m.debut, { month: 'long', year: 'numeric' })), entre(m.debut, m.fin));
    });
  }
  // Un seul jour : heure par heure, en partant du début de la journée de travail.
  const heures = new Map();
  for (const c of courses) {
    const rang = (new Date(c.date).getHours() - coupe + 24) % 24;
    heures.set(rang, (heures.get(rang) ?? 0) + totalCourse(c));
  }
  if (!heures.size) return [];
  const premier = Math.min(...heures.keys()), dernier = Math.max(...heures.keys());
  return Array.from({ length: dernier - premier + 1 }, (_, i) => {
    const h = (premier + i + coupe) % 24;
    return barre(`${h}`, `${h}h`, `De ${h} h à ${(h + 1) % 24} h`, heures.get(premier + i) ?? 0);
  });
}

/** Moyenne des gains pour chaque jour de la semaine (jours avec au moins une course). */
export function meilleursJours(courses, coupe) {
  const jours = Array.from({ length: 7 }, (_, jour) => ({ jour, total: 0, dates: new Set() }));
  for (const c of courses) {
    const cle = cleJour(c.date, coupe);
    const j = jours[jourSemaine(cle)];
    j.total += totalCourse(c);
    j.dates.add(cle);
  }
  return jours.map(j => ({ jour: j.jour, nbJours: j.dates.size, moyenne: diviser(j.total, j.dates.size) ?? 0 }));
}

const HEURE = 3600000;

/**
 * Euros par heure de travail pour chaque heure de l'horloge, d'après les journées
 * enregistrées (il faut au moins 2 h cumulées sur un créneau pour l'afficher).
 * Sans journées, on affiche simplement le total encaissé par heure.
 */
export function meilleuresHeures(courses, journees, { coupe, maintenant }) {
  const temps = Array(24).fill(0);
  const joursSuivis = new Set();
  for (const j of journees) {
    joursSuivis.add(cleJour(j.debut, coupe));
    for (const [debut, fin] of intervalles(j, maintenant)) {
      // Garde-fou : une journée oubliée ouverte ne doit pas fausser des semaines.
      const limite = Math.min(fin, debut + 24 * HEURE);
      for (let t = debut; t < limite;) {
        const suivant = Math.min(t - (t % HEURE) + HEURE, limite);
        temps[new Date(t).getHours()] += suivant - t;
        t = suivant;
      }
    }
  }
  const gains = (liste) => {
    const g = Array(24).fill(0);
    for (const c of liste) g[new Date(c.date).getHours()] += totalCourse(c);
    return g;
  };
  const suivis = gains(courses.filter(c => joursSuivis.has(cleJour(c.date, coupe))));
  const horaires = temps.flatMap((ms, heure) => (ms >= 2 * HEURE
    ? [{ heure, valeur: Math.round(suivis[heure] / (ms / HEURE)), minutes: ms / 60000 }] : []));
  if (horaires.some(h => h.valeur > 0)) return { mode: 'horaire', heures: horaires };
  const totaux = gains(courses).flatMap((valeur, heure) => (valeur ? [{ heure, valeur }] : []));
  return { mode: 'total', heures: totaux };
}

export function apresCharges(r, taux, base) {
  const assiette = base === 'benefice' ? Math.max(0, r.benefice) : r.ca;
  const charges = Math.round((assiette * taux) / 100);
  return { charges, net: r.benefice - charges };
}

export function progression(montant, objectif) {
  if (objectif <= 0) return { part: 0, reste: 0, atteint: false };
  return { part: Math.min(1, montant / objectif), reste: Math.max(0, objectif - montant), atteint: montant >= objectif };
}
