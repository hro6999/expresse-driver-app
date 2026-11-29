// La base de données du téléphone (IndexedDB). Rien ne part sur internet.
const NOM = 'expresse-driver'; // nom unique : d'autres applis partagent la même adresse
const VERSION = 1;
export const TIROIRS = ['journees', 'courses', 'depenses', 'recurrentes', 'taches', 'reglages'];

let connexion = null;

function ouvrir() {
  connexion ??= new Promise((resolve, reject) => {
    const demande = indexedDB.open(NOM, VERSION);
    demande.onupgradeneeded = () => {
      const base = demande.result;
      for (const tiroir of TIROIRS) {
        if (!base.objectStoreNames.contains(tiroir)) base.createObjectStore(tiroir, { keyPath: 'id' });
      }
    };
    demande.onsuccess = () => {
      const base = demande.result;
      // iOS peut fermer la connexion quand l'appli reste en arrière-plan.
      base.onclose = () => { connexion = null; };
      base.onversionchange = () => { base.close(); connexion = null; };
      resolve(base);
    };
    demande.onerror = () => { connexion = null; reject(demande.error); };
  });
  return connexion;
}

/** Exécute une transaction ; si la connexion était perdue, on la rouvre et on réessaie. */
async function transaction(tiroirs, mode, travail, essai = 1) {
  try {
    const base = await ouvrir();
    return await new Promise((resolve, reject) => {
      const t = base.transaction(tiroirs, mode);
      const resultat = travail(t);
      t.oncomplete = () => resolve(resultat);
      t.onerror = t.onabort = () => reject(t.error ?? new Error('Écriture annulée'));
    });
  } catch (erreur) {
    if (essai > 1) throw erreur;
    connexion = null;
    return transaction(tiroirs, mode, travail, essai + 1);
  }
}

export async function lireTout() {
  const demandes = await transaction(TIROIRS, 'readonly', t =>
    TIROIRS.map(tiroir => [tiroir, t.objectStore(tiroir).getAll()]));
  return Object.fromEntries(demandes.map(([tiroir, d]) => [tiroir, d.result]));
}

/**
 * Plusieurs écritures en une seule fois : tout réussit, ou rien ne change.
 * operations = [{ tiroir, valeur }] ou [{ tiroir, supprimer: id }]
 */
export function ecrire(operations) {
  const tiroirs = [...new Set(operations.map(o => o.tiroir))];
  return transaction(tiroirs, 'readwrite', t => {
    for (const o of operations) {
      const magasin = t.objectStore(o.tiroir);
      if (o.supprimer !== undefined) magasin.delete(o.supprimer);
      else magasin.put(o.valeur);
    }
  });
}

/** Remplace tout le contenu (restauration), en une seule transaction. */
export function remplacer(contenu) {
  return transaction(TIROIRS, 'readwrite', t => {
    for (const tiroir of TIROIRS) {
      const magasin = t.objectStore(tiroir);
      magasin.clear();
      for (const valeur of contenu[tiroir]) magasin.put(valeur);
    }
  });
}
