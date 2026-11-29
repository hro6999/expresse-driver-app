// Commencer, terminer et corriger une journée de travail.
import { el } from '../composants/dom.js';
import { ouvrirFeuille, confirmer } from '../composants/feuille.js';
import { champ, versChampDate, lireChampDate } from '../composants/champs.js';
import { annoncer } from '../composants/effets.js';
import { etat, enregistrer, supprimer, nouvelId, coupe } from '../donnees/magasin.js';
import { commencer, terminer, mettreEnPause, reprendre, verifierJournee, intervalles, formatDuree } from '../calculs/journees.js';
import { cleJour } from '../calculs/periodes.js';
import { heure } from '../composants/lignes.js';
import { bilanDuJour } from './bilan.js';

export const journeeEnCours = () => etat.journees.filter(j => j.fin === null).sort((a, b) => b.debut - a.debut)[0] ?? null;

const saisieKm = (valeur = null) =>
  el('input', { type: 'text', inputmode: 'numeric', placeholder: 'Facultatif', value: valeur ?? '' });
/** '' → null ; nombre entier → nombre ; sinon undefined (erreur). */
function lireKm(champKm) {
  const t = champKm.value.replace(/\s/g, '');
  if (!t) return null;
  return /^\d{1,7}$/.test(t) ? Number(t) : undefined;
}

export const pause = j => enregistrer('journees', mettreEnPause(j, Date.now()));
export const reprise = j => enregistrer('journees', reprendre(j, Date.now()));

export function demarrer() {
  const dernierKm = [...etat.journees].sort((a, b) => b.debut - a.debut)[0]?.kmFin;
  ouvrirFeuille({
    titre: 'Commencer ma journée', petite: true,
    construire: (corps, fermer) => {
      const km = saisieKm();
      const erreur = el('p.erreur', { role: 'alert' });
      corps.append(el('form.saisie', {
        onsubmit: async e => {
          e.preventDefault();
          const valeur = lireKm(km);
          if (valeur === undefined) { erreur.textContent = 'Le kilométrage doit être un nombre entier.'; return; }
          if (journeeEnCours()) { fermer(); return; }
          await enregistrer('journees', commencer(nouvelId(), Date.now(), valeur));
          fermer();
          annoncer('Journée commencée. Bonne route !');
        }
      },
        champ('Kilométrage au compteur', km, dernierKm ? `Dernier relevé : ${dernierKm.toLocaleString('fr-FR')} km` : null),
        erreur,
        el('button.bouton.principal.large', { type: 'submit' }, 'Commencer maintenant')));
    }
  });
}

export function finir(journee) {
  ouvrirFeuille({
    titre: 'Terminer ma journée', petite: true,
    construire: (corps, fermer) => {
      const km = saisieKm();
      const erreur = el('p.erreur', { role: 'alert' });
      corps.append(el('form.saisie', {
        onsubmit: async e => {
          e.preventDefault();
          const valeur = lireKm(km);
          if (valeur === undefined) { erreur.textContent = 'Le kilométrage doit être un nombre entier.'; return; }
          const fin = terminer(journee, Math.max(Date.now(), journee.debut + 1000), valeur);
          const probleme = verifierJournee(fin);
          if (probleme) { erreur.textContent = probleme; return; }
          await enregistrer('journees', fin);
          fermer();
          bilanDuJour(cleJour(journee.debut, coupe()), 'Journée terminée');
        }
      },
        champ('Kilométrage au compteur', km, journee.kmDebut !== null ? `Au départ : ${journee.kmDebut.toLocaleString('fr-FR')} km` : null),
        erreur,
        el('button.bouton.principal.large', { type: 'submit' }, 'Terminer et voir le résumé')));
    }
  });
}

/** Correction manuelle d'une journée, ou ajout d'une journée oubliée (jour = clé). */
export function formulaireJournee(journee = null, jour = null) {
  let pauses = journee?.pauses ?? [];
  ouvrirFeuille({
    titre: journee ? 'Modifier les horaires' : 'Ajouter des horaires',
    construire: (corps, fermer) => {
      const defaut = h => new Date(`${jour}T${h}`).getTime();
      const debut = el('input', { type: 'datetime-local', value: versChampDate(journee?.debut ?? defaut('08:00')) });
      const fin = el('input', { type: 'datetime-local', value: journee ? (journee.fin ? versChampDate(journee.fin) : '') : versChampDate(defaut('18:00')) });
      const kmDebut = saisieKm(journee?.kmDebut), kmFin = saisieKm(journee?.kmFin);
      const erreur = el('p.erreur', { role: 'alert' });
      const listePauses = el('ul.pauses');
      const dessinerPauses = () => listePauses.replaceChildren(...pauses.map((p, i) => el('li',
        el('span', `Pause de ${heure(p.debut)} à ${p.fin ? heure(p.fin) : '…'}`),
        el('button.bouton.mini', { type: 'button', onclick: () => { pauses = pauses.filter((_, k) => k !== i); dessinerPauses(); } }, 'Retirer'))));
      dessinerPauses();
      const pauseDebut = el('input', { type: 'datetime-local' }), pauseFin = el('input', { type: 'datetime-local' });

      corps.append(el('form.saisie', {
        onsubmit: async e => {
          e.preventDefault();
          const a = lireKm(kmDebut), b = lireKm(kmFin);
          if (a === undefined || b === undefined) { erreur.textContent = 'Le kilométrage doit être un nombre entier.'; return; }
          const valeur = {
            id: journee?.id ?? nouvelId(), pauses, kmDebut: a, kmFin: b,
            debut: lireChampDate(debut.value), fin: fin.value ? lireChampDate(fin.value) : null
          };
          if (pauseDebut.value || pauseFin.value) {
            const p = { debut: lireChampDate(pauseDebut.value), fin: lireChampDate(pauseFin.value) };
            if (p.debut === null || p.fin === null || p.fin <= p.debut) { erreur.textContent = 'La pause ajoutée doit avoir un début puis une fin.'; return; }
            valeur.pauses = [...pauses, p];
          }
          const probleme = verifierJournee(valeur);
          if (probleme) { erreur.textContent = probleme; return; }
          if (valeur.fin === null && etat.journees.some(j => j.fin === null && j.id !== valeur.id)) { erreur.textContent = 'Une autre journée est déjà en cours : indique l’heure de fin.'; return; }
          if (valeur.fin === null && valeur.debut > Date.now()) { erreur.textContent = 'Le début d’une journée en cours ne peut pas être dans le futur.'; return; }
          // Une journée terminée ne garde aucune pause ouverte.
          if (valeur.fin !== null) valeur.pauses = terminer(valeur, valeur.fin, valeur.kmFin).pauses;
          await enregistrer('journees', valeur);
          fermer();
          annoncer('Horaires enregistrés');
        }
      },
        champ('Début', debut),
        champ('Fin', fin, 'Vide = journée encore en cours.'),
        journee && el('p.discret', `Temps travaillé : ${formatDuree(intervalles(journee, Date.now()).reduce((t, [x, y]) => t + y - x, 0))}`),
        listePauses,
        el('details.plus', el('summary', 'Ajouter une pause'), champ('Début de la pause', pauseDebut), champ('Fin de la pause', pauseFin)),
        el('div.paire', champ('Km au départ', kmDebut), champ('Km à l’arrivée', kmFin)),
        erreur,
        el('button.bouton.principal.large', { type: 'submit' }, 'Enregistrer'),
        journee && el('button.bouton.lien-danger', {
          type: 'button', onclick: async () => {
            if (!await confirmer({ titre: 'Supprimer ces horaires ?', message: 'Les courses et les dépenses sont conservées.' })) return;
            await supprimer('journees', journee.id);
            fermer();
          }
        }, 'Supprimer ces horaires')));
    }
  });
}
