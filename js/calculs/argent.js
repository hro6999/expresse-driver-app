// L'argent est toujours stocké en CENTIMES (nombres entiers) :
// cela évite les erreurs d'arrondi du type 0,1 + 0,2 = 0,30000000000000004.

const EUROS = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR' });
const EUROS_RONDS = new Intl.NumberFormat('fr-FR', { style: 'currency', currency: 'EUR', maximumFractionDigits: 0 });

/** « 12,50 » → 1250. Renvoie null si ce n'est pas un montant. */
export function parseMontant(texte) {
  const t = String(texte).replace(/\s/g, '').replace(',', '.');
  if (!/^(\d{1,6}(\.\d{0,2})?|\.\d{1,2})$/.test(t)) return null;
  return Math.round(Number(t) * 100);
}

export const formatEuros = centimes => EUROS.format(centimes / 100);
export const formatEurosRonds = centimes => EUROS_RONDS.format(centimes / 100);
/** « 50 € » pour un compte rond, « 18,50 € » sinon. */
export const formaterComme = reference => (reference % 100 === 0 ? formatEurosRonds : formatEuros);

/** Pour les tableurs et les champs de saisie : 123450 → « 1234,50 ». */
export const formatNombre = centimes => (centimes / 100).toFixed(2).replace('.', ',');
