// Export CSV (comptabilité) et sauvegarde complète.
import { el } from '../composants/dom.js';
import { ouvrirFeuille, confirmer } from '../composants/feuille.js';
import { choix, navigateur } from '../composants/champs.js';
import { annoncer } from '../composants/effets.js';
import { etat, coupe, aujourdhui, regler, restaurer } from '../donnees/magasin.js';
import { partagerFichier } from '../donnees/fichiers.js';
import { genererCSV } from '../calculs/csv.js';
import { creerSauvegarde, lireSauvegarde } from '../calculs/sauvegarde.js';
import { periode, decaler, libelle } from '../calculs/periodes.js';
import { filtrer } from '../calculs/stats.js';

export function exportCSV(depart = null) {
  let p = depart && ['mois', 'annee'].includes(depart.type) ? depart : periode('mois', aujourdhui());
  ouvrirFeuille({
    titre: 'Export comptable (CSV)', petite: true,
    construire: corps => {
      const zone = el('div.saisie');
      const dessiner = () => {
        const n = filtrer(etat.courses, p, coupe()).length + filtrer(etat.depenses, p, coupe()).length;
        zone.replaceChildren(
          choix([['mois', 'Un mois'], ['annee', 'Une année']], p.type, type => { p = periode(type, p.debut); dessiner(); }, { label: 'Durée' }),
          navigateur(libelle(p), () => { p = decaler(p, -1); dessiner(); },
            p.fin >= aujourdhui() ? null : () => { p = decaler(p, 1); dessiner(); }),
          el('p.discret', n ? `${n} ligne${n > 1 ? 's' : ''} à exporter.` : 'Rien à exporter sur cette période.'),
          el('button.bouton.principal.large', {
            type: 'button', disabled: !n, onclick: async () => {
              const nom = `expresse-driver-${p.debut.slice(0, p.type === 'mois' ? 7 : 4)}.csv`;
              if (await partagerFichier(nom, genererCSV(etat, p, coupe()), 'text/csv')) annoncer('Fichier CSV créé');
            }
          }, 'Exporter'));
      };
      dessiner();
      corps.append(zone);
    }
  });
}

export async function sauvegarder() {
  const maintenant = Date.now();
  const contenu = creerSauvegarde({ ...etat, reglages: { ...etat.reglages, derniereSauvegarde: maintenant } }, maintenant);
  try {
    if (!await partagerFichier(`expresse-driver-sauvegarde-${aujourdhui()}.json`, contenu, 'application/json')) return;
  } catch {
    annoncer('La sauvegarde a échoué. Réessaie.', true);
    return;
  }
  await regler({ derniereSauvegarde: maintenant });
  annoncer('Sauvegarde créée');
}

export async function restaurerDepuis(fichier) {
  let contenu;
  try {
    contenu = lireSauvegarde(await fichier.text());
  } catch (erreur) {
    annoncer(erreur.message, true);
    return;
  }
  const oui = await confirmer({
    titre: 'Remplacer toutes les données ?',
    message: `La sauvegarde contient ${contenu.courses.length} courses, ${contenu.depenses.length} dépenses et ${contenu.journees.length} journées. `
      + `Elle remplacera ce qui est sur ce téléphone (${etat.courses.length} courses, ${etat.depenses.length} dépenses).`,
    bouton: 'Restaurer'
  });
  if (!oui) return;
  try {
    await restaurer(contenu);
    annoncer('Données restaurées');
  } catch {
    annoncer('Restauration impossible. Tes données actuelles sont conservées.', true);
  }
}
