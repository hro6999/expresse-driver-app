// L'écran d'accueil : journée, compteur du jour, objectifs, plateformes, tâches.
import { el, icone, logo } from '../composants/dom.js';
import { jauge } from '../composants/jauge.js';
import { compteur } from '../composants/effets.js';
import { repartition } from '../composants/graphiques.js';
import { etat, calcul, coupe, aujourdhui } from '../donnees/magasin.js';
import { resume, progression, variation, parPlateforme, filtrer, apresCharges } from '../calculs/stats.js';
import { periode, comparaison, formatDate, majuscule } from '../calculs/periodes.js';
import { formatEuros, formaterComme } from '../calculs/argent.js';
import { resumeObjectif, textePourcentage, texteReste } from '../calculs/objectifs.js';
import { dureeTravaillee, enPause, formatDuree } from '../calculs/journees.js';
import { rappelNecessaire } from '../calculs/sauvegarde.js';
import { PLATEFORMES } from '../calculs/constantes.js';
import { trier } from '../calculs/taches.js';
import { demarrer, finir, pause, reprise, journeeEnCours, formulaireJournee } from '../formulaires/journee.js';
import { bilanDuJour } from '../formulaires/bilan.js';
import { sauvegarder } from '../formulaires/export.js';
import { ligneTache } from './taches.js';
import { heure } from '../composants/lignes.js';

function carteJournee(jour) {
  const j = journeeEnCours();
  const bouton = (texte, action, classe = '') => el('button.bouton', { type: 'button', class: classe, onclick: action }, texte);
  if (!j) {
    const faite = filtrer(etat.journees, periode('jour', jour), coupe(), 'debut').length > 0;
    return faite
      ? el('div.carte.journee', el('i.voyant.eteint'),
        el('button.texte', { type: 'button', onclick: () => bilanDuJour(jour) }, el('small', 'Journée terminée'), el('b', 'Voir le résumé')),
        bouton('Repartir', demarrer))
      : el('button.bouton.principal-doux.large', { type: 'button', onclick: demarrer }, 'Commencer ma journée');
  }
  const longue = Date.now() - j.debut > 16 * 3600000;
  const duree = () => formatDuree(dureeTravaillee(j, Date.now()));
  return el('div.carte.journee',
    el(`i.voyant${enPause(j) ? '.pause' : ''}`),
    el('button.texte', { type: 'button', 'aria-label': 'Modifier les horaires', onclick: () => formulaireJournee(j) },
      el('small', longue ? 'Oublié de terminer ? Touche ici' : enPause(j) ? 'En pause' : `Depuis ${heure(j.debut)}`),
      el('b', { 'data-chrono': true }, duree())),
    enPause(j) ? bouton('Reprendre', () => reprise(j), 'actif') : bouton('Pause', () => pause(j)),
    bouton('Terminer', () => finir(j)));
}

export default {
  id: 'accueil',
  rendre() {
    const jour = aujourdhui();
    const pJour = periode('jour', jour);
    const options = calcul();
    const r = resume(etat, pJour, options);
    const hier = resume(etat, comparaison(pJour, jour), options);
    const ecart = variation(r.ca, hier.ca);
    const objectifs = etat.reglages.objectifs;
    const objJour = resumeObjectif(r.ca, objectifs.jour);
    const part = progression(r.ca, objectifs.jour).part;

    /** La petite jauge de la semaine ou du mois. */
    const petiteJauge = (type, titre) => {
      const ca = resume(etat, periode(type, jour), options).ca;
      const o = resumeObjectif(ca, objectifs[type]);
      return el(`div.objectif${o?.atteint ? '.atteint' : ''}`, { 'data-objectif': type },
        el('b', titre),
        jauge({
          cle: type, mini: true, part: progression(ca, objectifs[type]).part,
          libelle: o ? `${titre} : ${o.textes.montant} ${o.textes.sur}, ${o.textes.pourcentage}, ${o.textes.reste}`
            : `${titre} : ${formatEuros(ca)}`,
          contenu: [
            o && compteur(`accueil-${type}-pct`, o.pourcentage, textePourcentage, 'pourcent-mini'),
            compteur(`accueil-${type}-ca`, ca, formaterComme(ca), 'montant-mini')
          ]
        }),
        o ? [
          el('small', o.textes.sur),
          o.atteint ? el('span.reste', o.textes.reste)
            : compteur(`accueil-${type}-reste`, o.reste, texteReste(o.reste), 'reste')
        ] : el('a', { href: '#reglages' }, 'Fixer un objectif'));
    };
    const stat = (titre, cle, valeur, formater) => el('div.carte.tuile', el('span', titre),
      el('b', valeur === null ? '—' : compteur(`accueil-${cle}`, valeur, formater)));

    const plateformes = parPlateforme(filtrer(etat.courses, pJour, coupe()));
    const taches = trier(etat.taches.filter(t => t.jour === jour && !t.faite));
    const charges = etat.reglages.tauxCharges > 0
      ? apresCharges(r, etat.reglages.tauxCharges, etat.reglages.baseCharges) : null;

    return [
      el('header.marque-tete', logo(),
        el('div', el('h1', el('b', 'EXPRESSE'), ' ', el('em', 'DRIVER')),
          el('small', majuscule(formatDate(jour, { weekday: 'long', day: 'numeric', month: 'long' })))),
        el('a.rond', { href: '#reglages', 'aria-label': 'Réglages' }, icone('reglages'))),
      rappelNecessaire(etat.reglages, etat, Date.now()) && el('div.carte.rappel',
        el('div', el('b', 'Pense à ta sauvegarde'), el('small', 'La dernière date de plus d’une semaine.')),
        el('button.bouton.principal-doux', { type: 'button', onclick: sauvegarder }, 'Sauvegarder')),
      carteJournee(jour),
      el(`div.hero${objJour?.atteint ? '.atteint' : ''}`,
        jauge({
          cle: 'jour', part,
          libelle: objJour
            ? `Gains du jour : ${objJour.textes.montant} ${objJour.textes.sur}, ${objJour.textes.pourcentage}, ${objJour.textes.reste}`
            : `Gains du jour : ${formatEuros(r.ca)}`,
          contenu: [
            el('small', 'Gagné aujourd’hui'),
            compteur('accueil-ca', r.ca, formaterComme(r.ca), r.ca >= 100000 ? 'montant long' : 'montant'),
            objJour ? [
              el('small', objJour.textes.sur),
              compteur('accueil-pct', objJour.pourcentage, textePourcentage, 'pourcent'),
              objJour.atteint
                ? el('span.reste', objJour.textes.reste)
                : compteur('accueil-reste', objJour.reste, texteReste(objJour.reste), 'reste')
            ] : el('a', { href: '#reglages' }, 'Fixer un objectif')
          ]
        }),
        ecart !== null && el(`small.evolution.${ecart >= 0 ? 'mieux' : 'moins'}`,
          `${ecart >= 0 ? '▲' : '▼'} ${Math.abs(Math.round(ecart))} % sur hier`)),
      el('div.carte.objectifs', petiteJauge('semaine', 'Semaine'), petiteJauge('mois', 'Mois')),
      el('div.tuiles',
        stat('Courses', 'courses', r.nbCourses, v => `${v}`),
        stat('Gain par heure', 'heure', r.parHeure, formatEuros),
        stat('Dépenses', 'depenses', r.depenses, formatEuros),
        stat('Bénéfice net', 'net', r.benefice, formatEuros)),
      charges && el('div.carte.ligne-titre', el('span.discret', 'Après cotisations estimées'), el('b', formatEuros(charges.net))),
      plateformes.length > 0 && el('div.carte',
        el('div.ligne-titre', el('b', 'Par plateforme'), el('span.accent', `${PLATEFORMES[plateformes[0].id].nom} en tête`)),
        repartition(plateformes.map(p => ({ ...PLATEFORMES[p.id], montant: p.montant, part: p.part })))),
      taches.length > 0 && el('div.carte',
        el('div.ligne-titre', el('b', 'À faire aujourd’hui'), el('a', { href: '#taches' }, `Tout voir (${taches.length})`)),
        taches.slice(0, 3).map(ligneTache))
    ];
  },
  /** Appelé régulièrement : met à jour le chrono sans redessiner l'écran. */
  tic(conteneur) {
    const j = journeeEnCours();
    const chrono = conteneur.querySelector('[data-chrono]');
    if (j && chrono) chrono.textContent = formatDuree(dureeTravaillee(j, Date.now()));
  }
};
