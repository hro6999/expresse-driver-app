// Point de départ de l'application : onglets, affichage des écrans, hors connexion.
import { el, icone } from './composants/dom.js';
import { annoncer, oublierCompteurs } from './composants/effets.js';
import { oublierJauge } from './composants/jauge.js';
import { charger, abonner, aujourdhui, tachesQuotidiennes } from './donnees/magasin.js';
import { formulaireCourse } from './formulaires/course.js';
import accueil from './ecrans/accueil.js';
import courses from './ecrans/courses.js';
import depenses from './ecrans/depenses.js';
import stats from './ecrans/stats.js';
import taches from './ecrans/taches.js';
import reglages from './ecrans/reglages.js';

const ECRANS = [accueil, courses, depenses, stats, taches, reglages];
const NOMS = { accueil: 'Accueil', courses: 'Courses', depenses: 'Dépenses', stats: 'Stats', taches: 'Tâches' };

const zone = el('main', { id: 'ecran' });
const liens = Object.entries(NOMS).map(([id, nom]) => el('a', { href: `#${id}` }, icone(id), nom));
const app = document.getElementById('app');
let actif = accueil, jourAffiche = null, enAttente = false, prevu = false;

const demande = () => ECRANS.find(e => `#${e.id}` === location.hash) ?? accueil;

/** mode : 'entree' (changement d'onglet), 'fondu' (changement de période) ou rien. */
function dessiner(mode = '') {
  enAttente = false;
  jourAffiche = aujourdhui();
  const position = zone.scrollTop;
  const contenu = actif.rendre(transition => dessiner(transition ? 'fondu' : ''));
  zone.replaceChildren(el(`div.page${mode ? `.${mode}` : ''}`, contenu));
  zone.scrollTop = mode === 'entree' ? 0 : position;
}

/** Redessine après un changement de données, sans voler le clavier en pleine saisie. */
function rafraichir() {
  if (prevu) return;
  prevu = true;
  setTimeout(() => {
    prevu = false;
    const f = document.activeElement;
    if (zone.contains(f) && f.matches('select, input:not([type=checkbox]):not([type=file])')) enAttente = true;
    else dessiner();
  });
}

function naviguer() {
  const suivant = demande();
  const sens = ECRANS.indexOf(suivant) - ECRANS.indexOf(actif);
  actif = suivant;
  zone.style.setProperty('--dx', `${Math.sign(sens) * 22}px`);
  liens.forEach(a => {
    if (a.getAttribute('href') === `#${actif.id}`) a.setAttribute('aria-current', 'page');
    else a.removeAttribute('aria-current');
  });
  // En arrivant sur un onglet, les compteurs défilent à nouveau.
  oublierCompteurs();
  oublierJauge();
  dessiner('entree');
}

async function verifierJour() {
  if (aujourdhui() !== jourAffiche) {
    await tachesQuotidiennes();
    rafraichir();
  } else actif.tic?.(zone);
}

function horsConnexion() {
  if (!('serviceWorker' in navigator)) return;
  let miseAJourDemandee = false;
  const proposer = enregistrement => {
    if (!enregistrement.waiting || !navigator.serviceWorker.controller || document.querySelector('.maj')) return;
    app.prepend(el('div.carte.rappel.maj',
      el('div', el('b', 'Nouvelle version prête')),
      el('button.bouton.principal', {
        type: 'button', onclick: () => { miseAJourDemandee = true; enregistrement.waiting?.postMessage('activer'); }
      }, 'Mettre à jour')));
  };
  navigator.serviceWorker.addEventListener('controllerchange', () => { if (miseAJourDemandee) location.reload(); });
  navigator.serviceWorker.register('./sw.js').then(enregistrement => {
    proposer(enregistrement);
    enregistrement.addEventListener('updatefound', () => {
      const nouveau = enregistrement.installing;
      nouveau.addEventListener('statechange', () => { if (nouveau.state === 'installed') proposer(enregistrement); });
    });
    // Répare la copie hors connexion si elle a été effacée.
    navigator.serviceWorker.ready.then(r => r.active?.postMessage('completer'));
    document.addEventListener('visibilitychange', () => { if (!document.hidden) enregistrement.update().catch(() => {}); });
  }).catch(() => { /* sans service worker, l'appli fonctionne quand même en ligne */ });
}

async function demarrer() {
  try {
    await charger();
  } catch (erreur) {
    console.error(erreur);
    app.replaceChildren(el('div.page', el('div.vide', el('b', 'Impossible d’ouvrir tes données'),
      el('p', 'Ferme complètement l’application puis rouvre-la. En navigation privée, l’enregistrement ne fonctionne pas.'))));
    horsConnexion();
    return;
  }
  const bas = el('div.bas',
    el('button.nouvelle', { type: 'button', onclick: () => formulaireCourse() }, icone('plus'), 'Nouvelle course'),
    el('nav.onglets', { 'aria-label': 'Navigation' }, liens));
  app.replaceChildren(zone, bas);
  abonner(rafraichir);
  zone.addEventListener('focusout', () => setTimeout(() => { if (enAttente) rafraichir(); }, 60));
  addEventListener('hashchange', naviguer);
  naviguer();
  setInterval(verifierJour, 5000);
  document.addEventListener('visibilitychange', () => { if (!document.hidden) verifierJour(); });
  navigator.storage?.persist?.().catch(() => {});
  horsConnexion();
}

addEventListener('unhandledrejection', e => {
  console.error(e.reason);
  annoncer('Une erreur est survenue. Ta dernière action n’a peut-être pas été enregistrée.', true);
});
// Active l'effet « bouton enfoncé » au toucher sur iPhone.
addEventListener('touchstart', () => {}, { passive: true });
document.getElementById('ouverture')?.addEventListener('animationend', e => { if (e.animationName === 'partir') e.currentTarget.remove(); });

demarrer();
