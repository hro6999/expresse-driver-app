// Ce que le compteur de l'accueil affiche : « 50 € sur 250 €, 20 %, encore 200 € ».
import { formaterComme } from './argent.js';

export const textePourcentage = valeur => `${valeur} %`;

/** `final` = la valeur d'arrivée : elle décide si on affiche les centimes. */
export const texteReste = final => valeur => `encore ${formaterComme(final)(valeur)}`;

/** Montants en centimes. Renvoie null si aucun objectif n'est réglé. */
export function resumeObjectif(montant, objectif) {
  if (objectif <= 0) return null;
  const atteint = montant >= objectif;
  const reste = Math.max(0, objectif - montant);
  // Arrondi vers le bas : « 100 % » n'apparaît qu'une fois l'objectif vraiment atteint.
  const pourcentage = Math.floor((montant * 100) / objectif);
  return {
    atteint, reste, pourcentage,
    textes: {
      montant: formaterComme(montant)(montant),
      sur: `sur ${formaterComme(objectif)(objectif)}`,
      pourcentage: textePourcentage(pourcentage),
      reste: atteint ? 'Objectif atteint' : texteReste(reste)(reste)
    }
  };
}
