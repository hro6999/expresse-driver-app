// Une journée de travail : { id, debut, fin, pauses: [{debut, fin}], kmDebut, kmFin }
// Les instants sont des nombres (millisecondes). `fin: null` = toujours en cours.

export const commencer = (id, instant, kmDebut) =>
  ({ id, debut: instant, fin: null, pauses: [], kmDebut, kmFin: null });

export const enPause = j => j.fin === null && j.pauses.some(p => p.fin === null);

export function mettreEnPause(j, instant) {
  if (j.fin !== null || enPause(j)) return j;
  return { ...j, pauses: [...j.pauses, { debut: instant, fin: null }] };
}

const fermerPauses = (pauses, instant) => pauses.map(p => (p.fin === null ? { ...p, fin: instant } : p));

export const reprendre = (j, instant) => ({ ...j, pauses: fermerPauses(j.pauses, instant) });

export const terminer = (j, instant, kmFin) =>
  ({ ...j, fin: instant, kmFin, pauses: fermerPauses(j.pauses, instant) });

/** Les tranches réellement travaillées (sans les pauses) : [[début, fin], …] */
export function intervalles(j, maintenant) {
  const fin = j.fin ?? maintenant;
  const tranches = [];
  let curseur = j.debut;
  for (const p of [...j.pauses].sort((a, b) => a.debut - b.debut)) {
    const debutPause = Math.min(Math.max(p.debut, curseur), fin);
    if (debutPause > curseur) tranches.push([curseur, debutPause]);
    curseur = Math.max(curseur, Math.min(p.fin ?? fin, fin));
  }
  if (fin > curseur) tranches.push([curseur, fin]);
  return tranches;
}

export const dureeTravaillee = (j, maintenant) =>
  intervalles(j, maintenant).reduce((total, [a, b]) => total + (b - a), 0);

export function kmParcourus(j) {
  if (j.kmDebut === null || j.kmFin === null || j.kmFin < j.kmDebut) return null;
  return j.kmFin - j.kmDebut;
}

/** Vérifie une correction faite à la main. Renvoie un message d'erreur ou null. */
export function verifierJournee(j) {
  if (!Number.isFinite(j.debut)) return 'Indique l’heure de début.';
  if (j.fin !== null && j.fin <= j.debut) return 'L’heure de fin doit être après l’heure de début.';
  if (j.kmDebut !== null && j.kmFin !== null && j.kmFin < j.kmDebut) return 'Le kilométrage de fin est plus petit que celui du début.';
  return null;
}

/** 25 200 000 ms → « 7 h 00 » */
export function formatDuree(ms) {
  const minutes = Math.floor(ms / 60000);
  return `${Math.floor(minutes / 60)} h ${String(minutes % 60).padStart(2, '0')}`;
}
