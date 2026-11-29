// Sauvegarde complète en JSON, et vérification stricte avant de restaurer :
// un fichier abîmé ne doit jamais remplacer de bonnes données.
import { PLATEFORMES, PAIEMENTS, CATEGORIES, TYPES_TACHE, REGLAGES_DEFAUT } from './constantes.js';

const VERSION = 1;
export const LISTES = ['journees', 'courses', 'depenses', 'recurrentes', 'taches'];

export function creerSauvegarde(donnees, maintenant) {
  const contenu = Object.fromEntries([...LISTES, 'reglages'].map(cle => [cle, donnees[cle]]));
  return JSON.stringify({ application: 'expresse-driver', version: VERSION, date: new Date(maintenant).toISOString(), donnees: contenu });
}

const texte = v => typeof v === 'string';
const identifiant = v => texte(v) && v.length > 0;
const entier = v => Number.isInteger(v) && v >= 0;
const instant = v => Number.isFinite(v);
const facultatif = test => v => v === null || test(v);
const parmi = liste => v => texte(v) && Object.hasOwn(liste, v);
const jour = v => texte(v) && /^\d{4}-\d{2}-\d{2}$/.test(v);
const mois = v => texte(v) && /^\d{4}-\d{2}$/.test(v);

const REGLES = {
  journees: {
    id: identifiant, debut: instant, fin: facultatif(instant), kmDebut: facultatif(entier), kmFin: facultatif(entier),
    pauses: v => Array.isArray(v) && v.every(p => p && instant(p.debut) && facultatif(instant)(p.fin))
  },
  courses: { id: identifiant, date: instant, plateforme: parmi(PLATEFORMES), montant: entier, pourboire: entier, paiement: parmi(PAIEMENTS), note: texte },
  depenses: { id: identifiant, date: instant, categorie: parmi(CATEGORIES), montant: entier, note: texte },
  recurrentes: {
    id: identifiant, categorie: parmi(CATEGORIES), montant: entier, note: texte,
    jour: v => entier(v) && v >= 1 && v <= 31, genereJusqua: mois, fin: facultatif(mois), active: v => typeof v === 'boolean'
  },
  taches: { id: identifiant, jour, type: parmi(TYPES_TACHE), heure: texte, texte, faite: v => typeof v === 'boolean' }
};

/** Complète des réglages partiels avec les valeurs par défaut, en ignorant l'incohérent. */
export function completerReglages(r = {}) {
  const nombre = (v, defaut, max = Infinity) => (Number.isFinite(v) && v >= 0 && v <= max ? v : defaut);
  const d = REGLAGES_DEFAUT;
  // Mises à jour faites une seule fois sur des réglages enregistrés auparavant.
  const version = r.versionReglages ?? 1;
  const remplaces = {};
  // Version 2 : 150 € par jour (ancien défaut) devient 250 €. Un autre montant est conservé.
  if (version < 2 && r.objectifs?.jour === 15000) remplaces.jour = d.objectifs.jour;
  // Version 3 : le chauffeur fixe 1 250 € par semaine et 5 400 € par mois.
  if (version < 3) Object.assign(remplaces, { semaine: d.objectifs.semaine, mois: d.objectifs.mois });
  const objectifs = { ...r.objectifs, ...remplaces };
  // Un objectif remplacé pourra de nouveau être fêté.
  const celebrations = Object.entries(r.celebrations && typeof r.celebrations === 'object' ? r.celebrations : {})
    .filter(([cle]) => !Object.hasOwn(remplaces, cle.split(':')[0]));
  return {
    versionReglages: d.versionReglages,
    objectifs: Object.fromEntries(Object.entries(d.objectifs).map(([k, v]) => [k, nombre(objectifs?.[k], v)])),
    tauxCharges: nombre(r.tauxCharges, d.tauxCharges, 100),
    baseCharges: r.baseCharges === 'benefice' ? 'benefice' : 'ca',
    heureDebutJournee: Math.floor(nombre(r.heureDebutJournee, d.heureDebutJournee, 12)),
    premiereUtilisation: Number.isFinite(r.premiereUtilisation) ? r.premiereUtilisation : null,
    derniereSauvegarde: Number.isFinite(r.derniereSauvegarde) ? r.derniereSauvegarde : null,
    dernierePlateforme: parmi(PLATEFORMES)(r.dernierePlateforme) ? r.dernierePlateforme : d.dernierePlateforme,
    paiements: Object.fromEntries(Object.entries(d.paiements).map(([k, v]) => [k, parmi(PAIEMENTS)(r.paiements?.[k]) ? r.paiements[k] : v])),
    celebrations: Object.fromEntries(celebrations)
  };
}

export function lireSauvegarde(contenu) {
  let fichier;
  try { fichier = JSON.parse(contenu); } catch { fichier = null; }
  if (fichier?.application !== 'expresse-driver' || !fichier.donnees) {
    throw new Error('Ce fichier n’est pas une sauvegarde Expresse Driver.');
  }
  if (fichier.version > VERSION) throw new Error('Cette sauvegarde vient d’une version plus récente. Mets d’abord l’application à jour.');
  const resultat = {};
  for (const cle of LISTES) {
    const liste = fichier.donnees[cle];
    const valide = Array.isArray(liste) && liste.every(x =>
      x && Object.entries(REGLES[cle]).every(([champ, test]) => test(x[champ])));
    if (!valide || new Set(liste.map(x => x.id)).size !== liste.length) {
      throw new Error(`Le fichier est abîmé (partie « ${cle} »). Rien n’a été modifié.`);
    }
    resultat[cle] = liste;
  }
  resultat.reglages = completerReglages(fichier.donnees.reglages);
  return resultat;
}

const SEMAINE = 7 * 86400000;

export function rappelNecessaire(reglages, donnees, maintenant) {
  if (!LISTES.some(cle => donnees[cle].length)) return false;
  const reference = reglages.derniereSauvegarde ?? reglages.premiereUtilisation;
  return reference !== null && maintenant - reference >= SEMAINE;
}
