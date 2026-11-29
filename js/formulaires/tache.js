// Tâches, rendez-vous et relances.
import { el } from '../composants/dom.js';
import { ouvrirFeuille, confirmer } from '../composants/feuille.js';
import { choix, champ } from '../composants/champs.js';
import { annoncer } from '../composants/effets.js';
import { enregistrer, supprimer, nouvelId, aujourdhui } from '../donnees/magasin.js';
import { TYPES_TACHE } from '../calculs/constantes.js';

export function formulaireTache(tache = null) {
  let type = tache?.type ?? 'tache';
  ouvrirFeuille({
    titre: tache ? 'Modifier' : 'Ajouter à la liste',
    construire: (corps, fermer) => {
      const texte = el('input', { type: 'text', maxlength: '200', placeholder: 'Ex. rappeler M. Martin', value: tache?.texte ?? '' });
      const jour = el('input', { type: 'date', value: tache?.jour ?? aujourdhui() });
      const heure = el('input', { type: 'time', value: tache?.heure ?? '' });
      const erreur = el('p.erreur', { role: 'alert' });
      corps.append(el('form.saisie', {
        onsubmit: async e => {
          e.preventDefault();
          if (!texte.value.trim()) { erreur.textContent = 'Écris ce qu’il faut faire.'; texte.focus(); return; }
          if (type === 'rdv' && !heure.value) { erreur.textContent = 'Indique l’heure du rendez-vous.'; heure.focus(); return; }
          if (!jour.value) { erreur.textContent = 'Choisis une date.'; return; }
          if (!tache?.faite && jour.value < aujourdhui()) { erreur.textContent = 'Choisis aujourd’hui ou une date à venir.'; return; }
          await enregistrer('taches', { ...tache, id: tache?.id ?? nouvelId(), type, texte: texte.value.trim(), jour: jour.value, heure: heure.value, faite: tache?.faite ?? false });
          fermer();
          annoncer(tache ? 'Modifié' : 'Ajouté à la liste');
        }
      },
        choix(Object.entries(TYPES_TACHE), type, v => { type = v; }, { label: 'Type' }),
        champ('Quoi ?', texte),
        el('div.paire', champ('Date', jour), champ('Heure', heure)),
        erreur,
        el('button.bouton.principal.large', { type: 'submit' }, tache ? 'Enregistrer' : 'Ajouter'),
        tache && el('button.bouton.lien-danger', {
          type: 'button', onclick: async () => {
            if (!await confirmer({ titre: 'Supprimer ?', message: tache.texte })) return;
            await supprimer('taches', tache.id);
            fermer();
          }
        }, 'Supprimer')));
      if (!tache) setTimeout(() => texte.focus(), 80);
    }
  });
}
