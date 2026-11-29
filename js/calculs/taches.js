// Les tâches non terminées passent automatiquement au jour suivant.

export function reporter(taches, aujourdhui) {
  return taches
    .filter(t => !t.faite && t.jour < aujourdhui)
    .map(t => ({ ...t, jour: aujourdhui, reporteeDe: t.reporteeDe ?? t.jour }));
}

/** À faire en premier ; avec une heure avant les autres. */
export function trier(taches) {
  const rang = t => `${t.faite ? 1 : 0}${t.jour}${t.heure || '99:99'}`;
  return [...taches].sort((a, b) => rang(a).localeCompare(rang(b)));
}
