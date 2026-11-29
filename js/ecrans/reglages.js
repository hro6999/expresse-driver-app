// Réglages : objectifs, cotisations, horaires, export et sauvegarde.
import { el, icone } from '../composants/dom.js';
import { champ, choix, saisieMontant } from '../composants/champs.js';
import { annoncer } from '../composants/effets.js';
import { etat, regler, tachesQuotidiennes } from '../donnees/magasin.js';
import { parseMontant, formatNombre } from '../calculs/argent.js';
import { exportCSV, sauvegarder, restaurerDepuis } from '../formulaires/export.js';

export const VERSION = '1.1';

async function enregistrerReglage(changements) {
  await regler(changements);
  annoncer('Enregistré');
}

export default {
  id: 'reglages',
  rendre() {
    const r = etat.reglages;
    const objectif = (type, titre) => champ(titre, saisieMontant(r.objectifs[type] ? formatNombre(r.objectifs[type]) : '', {
      id: `objectif-${type}`,
      onchange: e => {
        const v = e.target.value.trim() ? parseMontant(e.target.value) : 0;
        if (v === null) { annoncer('Écris un montant, par exemple 150.', true); e.target.value = formatNombre(r.objectifs[type]); return; }
        // Un objectif modifié pourra de nouveau être fêté.
        const celebrations = Object.fromEntries(Object.entries(etat.reglages.celebrations).filter(([k]) => !k.startsWith(`${type}:`)));
        enregistrerReglage({ objectifs: { ...etat.reglages.objectifs, [type]: v }, celebrations });
      }
    }));
    const taux = el('input', {
      id: 'taux', type: 'text', inputmode: 'decimal', value: r.tauxCharges ? `${r.tauxCharges}`.replace('.', ',') : '', placeholder: '0',
      onchange: e => {
        const v = Number(e.target.value.replace(',', '.').trim() || 0);
        if (!Number.isFinite(v) || v < 0 || v > 100) { annoncer('Indique un pourcentage entre 0 et 100.', true); return; }
        enregistrerReglage({ tauxCharges: v });
      }
    });
    const debut = el('select', {
      id: 'heure-debut',
      onchange: async e => { await enregistrerReglage({ heureDebutJournee: Number(e.target.value), celebrations: {} }); await tachesQuotidiennes(); }
    }, Array.from({ length: 13 }, (_, h) => el('option', { value: `${h}` }, h === 0 ? 'Minuit' : `${h} h du matin`)));
    debut.value = `${r.heureDebutJournee}`;
    const fichier = el('input', {
      type: 'file', accept: '.json,application/json,text/plain', hidden: true,
      onchange: e => { const f = e.target.files[0]; e.target.value = ''; if (f) restaurerDepuis(f); }
    });
    const stockage = el('small.discret');
    navigator.storage?.persisted?.().then(ok => {
      stockage.textContent = ok ? 'Stockage protégé par le téléphone.' : 'Le téléphone ne garantit pas le stockage : sauvegarde régulièrement.';
    });

    return [
      el('div.titre-action', el('h1.titre', 'Réglages'), el('a.rond', { href: '#accueil', 'aria-label': 'Fermer les réglages' }, icone('fermer'))),
      el('div.carte.saisie', el('h3', 'Objectifs de gains (€)'),
        objectif('jour', 'Par jour'), objectif('semaine', 'Par semaine'), objectif('mois', 'Par mois'),
        el('small.discret', 'Laisse vide pour ne pas fixer d’objectif.')),
      el('div.carte.saisie', el('h3', 'Cotisations'),
        champ('Pourcentage (%)', taux, 'Vérifie ton taux sur ton compte URSSAF ou avec un comptable.'),
        el('span.discret', 'Calculé sur'),
        choix([['ca', 'Chiffre d’affaires'], ['benefice', 'Bénéfice']], r.baseCharges, v => enregistrerReglage({ baseCharges: v }), { classe: 'segments', label: 'Base de calcul' })),
      el('div.carte.saisie', el('h3', 'Travail de nuit'),
        champ('Ma journée commence à', debut, 'Une course faite avant cette heure compte pour la veille.')),
      el('div.carte.saisie', el('h3', 'Mes données'),
        el('p.discret', `${etat.courses.length.toLocaleString('fr-FR')} courses, ${etat.depenses.length} dépenses, ${etat.journees.length} journées sur ce téléphone.`),
        el('button.bouton.principal.large', { type: 'button', onclick: sauvegarder }, 'Sauvegarder maintenant'),
        el('small.discret', r.derniereSauvegarde ? `Dernière sauvegarde : ${new Date(r.derniereSauvegarde).toLocaleString('fr-FR', { dateStyle: 'long', timeStyle: 'short' })}` : 'Aucune sauvegarde pour l’instant.'),
        el('button.bouton', { type: 'button', onclick: () => fichier.click() }, 'Restaurer une sauvegarde'), fichier,
        el('button.bouton', { type: 'button', onclick: () => exportCSV() }, 'Exporter pour la comptabilité (CSV)'),
        stockage),
      el('div.carte', el('h3', 'Installer sur l’iPhone'),
        el('ol.aide', el('li', 'Ouvre cette page dans Safari.'), el('li', 'Touche le bouton Partager.'), el('li', 'Choisis « Sur l’écran d’accueil ».'), el('li', 'Ouvre ensuite toujours l’appli par son icône.'))),
      el('p.discret.centre', `Expresse Driver ${VERSION}`)
    ];
  }
};
