// Le « magasin » garde toutes les données en mémoire (affichage instantané)
// et écrit chaque changement dans la base. Les écrans s'abonnent pour se redessiner.
import * as db from './db.js';
import { completerReglages, LISTES } from '../calculs/sauvegarde.js';
import { genererRecurrentes } from '../calculs/recurrentes.js';
import { reporter } from '../calculs/taches.js';
import { cleJour } from '../calculs/periodes.js';

export const etat = { journees: [], courses: [], depenses: [], recurrentes: [], taches: [], reglages: completerReglages() };

const abonnes = new Set();
export function abonner(fonction) {
  abonnes.add(fonction);
  return () => abonnes.delete(fonction);
}
const prevenir = () => { for (const f of [...abonnes]) f(); };

export const nouvelId = () =>
  crypto.randomUUID?.() ?? `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
export const coupe = () => etat.reglages.heureDebutJournee;
export const aujourdhui = () => cleJour(Date.now(), coupe());
export const calcul = () => ({ coupe: coupe(), maintenant: Date.now() });

const ligneReglages = reglages => ({ ...reglages, id: 'reglages' });

function installer(contenu) {
  for (const cle of LISTES) etat[cle] = contenu[cle];
  etat.reglages = completerReglages(contenu.reglages);
}

export async function charger() {
  const lu = await db.lireTout();
  installer({ ...lu, reglages: lu.reglages[0] });
  if (!etat.reglages.premiereUtilisation) await regler({ premiereUtilisation: Date.now() });
  // Réglages d'une ancienne version : on enregistre leur mise à jour.
  else if (lu.reglages[0]?.versionReglages !== etat.reglages.versionReglages) await regler({});
  await tachesQuotidiennes();
}

/** Applique des écritures dans la base, puis en mémoire. */
export async function appliquer(operations) {
  if (!operations.length) return;
  await db.ecrire(operations.map(o => (o.tiroir === 'reglages' ? { tiroir: o.tiroir, valeur: ligneReglages(o.valeur) } : o)));
  for (const o of operations) {
    if (o.tiroir === 'reglages') { etat.reglages = o.valeur; continue; }
    const reste = etat[o.tiroir].filter(x => x.id !== (o.supprimer ?? o.valeur.id));
    etat[o.tiroir] = o.supprimer === undefined ? [...reste, o.valeur] : reste;
  }
  prevenir();
}

export const enregistrer = (tiroir, valeur) => appliquer([{ tiroir, valeur }]);
export const supprimer = (tiroir, id) => appliquer([{ tiroir, supprimer: id }]);
export const regler = changements => appliquer([{ tiroir: 'reglages', valeur: { ...etat.reglages, ...changements } }]);

/** À l'ouverture et à chaque nouveau jour : dépenses récurrentes et report des tâches. */
export async function tachesQuotidiennes() {
  const jour = aujourdhui();
  const { depenses, modeles } = genererRecurrentes(etat.recurrentes, jour);
  const connues = new Set(etat.depenses.map(d => d.id));
  await appliquer([
    ...depenses.filter(d => !connues.has(d.id)).map(valeur => ({ tiroir: 'depenses', valeur })),
    ...modeles.map(valeur => ({ tiroir: 'recurrentes', valeur })),
    ...reporter(etat.taches, jour).map(valeur => ({ tiroir: 'taches', valeur }))
  ]);
}

export async function restaurer(contenu) {
  await db.remplacer({ ...contenu, reglages: [ligneReglages(contenu.reglages)] });
  installer(contenu);
  prevenir();
  await tachesQuotidiennes();
}
