// La liste du jour : tâches, rendez-vous, relances.
import { el, icone } from '../composants/dom.js';
import { vide } from '../composants/champs.js';
import { annoncer } from '../composants/effets.js';
import { etat, enregistrer, aujourdhui } from '../donnees/magasin.js';
import { trier } from '../calculs/taches.js';
import { TYPES_TACHE } from '../calculs/constantes.js';
import { formatDate, majuscule } from '../calculs/periodes.js';
import { formulaireTache } from '../formulaires/tache.js';

let toutVoir = false;
const jourCourt = cle => majuscule(formatDate(cle, { weekday: 'short', day: 'numeric', month: 'short' }));

export function ligneTache(t) {
  const detail = [
    t.jour !== aujourdhui() && jourCourt(t.jour), t.heure, TYPES_TACHE[t.type],
    t.reporteeDe && !t.faite && `reportée depuis le ${formatDate(t.reporteeDe, { day: 'numeric', month: 'short' })}`
  ].filter(Boolean).join(' · ');
  return el(`div.tache${t.faite ? '.faite' : ''}`,
    el('button.case', {
      type: 'button', role: 'checkbox', 'aria-checked': String(t.faite), 'aria-label': `${t.faite ? 'Remettre à faire' : 'Marquer comme faite'} : ${t.texte}`,
      onclick: async e => {
        e.currentTarget.classList.toggle('cochee', !t.faite);
        // Une tâche rouverte revient aujourd'hui au plus tôt.
        const jour = !t.faite ? t.jour : t.jour < aujourdhui() ? aujourdhui() : t.jour;
        setTimeout(() => enregistrer('taches', { ...t, jour, faite: !t.faite, faiteLe: t.faite ? null : aujourdhui() }), 260);
        if (!t.faite) annoncer('C’est fait');
      }, class: t.faite ? 'cochee' : ''
    }, icone('coche')),
    el('button.texte', { type: 'button', onclick: () => formulaireTache(t) }, el('b', t.texte), el('small', detail)));
}

export default {
  id: 'taches',
  rendre(redessiner) {
    const jour = aujourdhui();
    const duJour = trier(etat.taches.filter(t => t.jour === jour && !t.faite));
    const aVenir = trier(etat.taches.filter(t => t.jour > jour && !t.faite));
    const faites = etat.taches.filter(t => t.faite).sort((a, b) => (b.faiteLe ?? b.jour).localeCompare(a.faiteLe ?? a.jour));
    const faitesDuJour = faites.filter(t => (t.faiteLe ?? t.jour) === jour);
    const visibles = toutVoir ? faites.slice(0, 200) : faitesDuJour;
    const bloc = (titre, liste) => liste.length > 0 && [el('h3', titre), el('div.carte', liste.map(ligneTache))];

    return [
      el('div.titre-action', el('h1.titre', 'Tâches'),
        el('button.bouton.principal-doux', { type: 'button', onclick: () => formulaireTache() }, icone('plus'), 'Ajouter')),
      duJour.length ? bloc('Aujourd’hui', duJour) : vide('Rien à faire aujourd’hui', 'Ajoute une tâche, un rendez-vous ou une relance.'),
      bloc('À venir', aVenir),
      bloc(toutVoir ? 'Terminées' : 'Faites aujourd’hui', visibles),
      faites.length > faitesDuJour.length && el('button.bouton', { type: 'button', onclick: () => { toutVoir = !toutVoir; redessiner(); } },
        toutVoir ? 'Masquer l’historique' : 'Voir les tâches terminées')
    ];
  }
};
