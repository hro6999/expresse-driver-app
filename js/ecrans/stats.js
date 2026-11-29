// Le tableau de bord : jour, semaine, mois, année, comparaisons et graphiques.
import { el, icone } from '../composants/dom.js';
import { choix, navigateur, vide } from '../composants/champs.js';
import { compteur } from '../composants/effets.js';
import { barres, courbe, repartition, barresHorizontales } from '../composants/graphiques.js';
import { etat, calcul, coupe, aujourdhui } from '../donnees/magasin.js';
import * as S from '../calculs/stats.js';
import { periode, decaler, comparaison, contient, libelle, formatDate, majuscule, ajouterJours } from '../calculs/periodes.js';
import { formatEuros } from '../calculs/argent.js';
import { formatDuree } from '../calculs/journees.js';
import { PLATEFORMES, CATEGORIES } from '../calculs/constantes.js';
import { exportCSV } from '../formulaires/export.js';

let type = 'semaine', reference = null; // reference null = période en cours

const TITRES = { jour: 'Gains heure par heure', semaine: 'Gains par jour', mois: 'Gains par semaine', annee: 'Gains par mois' };

function evolution(champ, actuel, avant) {
  const pct = S.variation(actuel, avant);
  if (pct === null) return el('small.evolution.neutre', avant === null || avant === 0 ? 'Pas de comparaison' : '—');
  const arrondi = Math.round(pct);
  const couleur = S.sens(champ, arrondi);
  const signe = arrondi > 0 ? '▲' : arrondi < 0 ? '▼' : '=';
  return el(`small.evolution.${couleur}`, `${signe} ${Math.abs(arrondi).toLocaleString('fr-FR')} %`);
}

function periodeLisible(p) {
  const o = { day: 'numeric', month: 'short', ...(p.type === 'annee' ? { year: 'numeric' } : {}) };
  if (p.debut === p.fin) return `au ${formatDate(p.debut, { weekday: 'long', ...o })}`;
  return `à la période du ${formatDate(p.debut, o)} au ${formatDate(p.fin, o)}`;
}

export default {
  id: 'stats',
  rendre(redessiner) {
    const jour = aujourdhui();
    const p = periode(type, reference ?? jour);
    const avant = comparaison(p, jour);
    const options = calcul();
    const r = S.resume(etat, p, options), a = S.resume(etat, avant, options);
    const courses = S.filtrer(etat.courses, p, coupe());
    const aller = n => { const c = decaler(p, n); reference = contient(c, jour) ? null : c.debut; redessiner(true); };

    const tuile = (titre, champ, formater = formatEuros) => el('div.carte.tuile',
      el('span', titre),
      el('b', r[champ] === null ? '—' : compteur(`stats-${champ}`, r[champ], formater)),
      evolution(champ, r[champ], a[champ]));
    const nombre = v => v.toLocaleString('fr-FR');

    const plateformes = S.parPlateforme(courses);
    const meilleureMoyenne = [...plateformes].sort((x, y) => y.moyenne - x.moyenne)[0];
    const categories = S.parCategorie(S.filtrer(etat.depenses, p, coupe()));
    const serie = S.serie(etat.courses, p, coupe());
    const taux = etat.reglages.tauxCharges;
    const charges = S.apresCharges(r, taux, etat.reglages.baseCharges);

    const joursSemaine = S.meilleursJours(etat.courses, coupe()).map(j => {
      const cle = ajouterJours('2024-01-01', j.jour); // un lundi
      return {
        etiquette: formatDate(cle, { weekday: 'short' }).replace('.', ''), valeur: j.moyenne,
        titre: `${majuscule(formatDate(cle, { weekday: 'long' }))} : moyenne sur ${j.nbJours} jour${j.nbJours > 1 ? 's' : ''}`
      };
    });
    const heures = S.meilleuresHeures(etat.courses, etat.journees, options);
    const rangees = [...heures.heures].sort((x, y) => (x.heure - coupe() + 24) % 24 - (y.heure - coupe() + 24) % 24);
    const top = [...heures.heures].sort((x, y) => y.valeur - x.valeur).slice(0, 3);
    const meilleur = joursSemaine.reduce((m, j) => (j.valeur > m.valeur ? j : m), joursSemaine[0]);

    return [
      el('div.titre-action', el('h1.titre', 'Statistiques'),
        el('button.bouton.principal-doux', { type: 'button', onclick: () => exportCSV(p) }, icone('exporter'), 'CSV')),
      choix([['jour', 'Jour'], ['semaine', 'Semaine'], ['mois', 'Mois'], ['annee', 'Année']], type,
        v => { type = v; redessiner(true); }, { classe: 'segments', label: 'Période' }),
      navigateur(libelle(p), () => aller(-1), contient(p, jour) || p.debut > jour ? null : () => aller(1)),
      el('div.carte.vedette',
        el('span', 'Bénéfice net'),
        el('b', compteur('stats-benefice', r.benefice, formatEuros)),
        evolution('benefice', r.benefice, a.benefice),
        el('small.discret', `Comparé ${periodeLisible(avant)}${contient(p, jour) && p.type !== 'jour' ? ' (même durée)' : ''}`)),
      el('div.tuiles',
        tuile('Chiffre d’affaires', 'ca'),
        tuile('Dépenses', 'depenses'),
        tuile('Courses', 'nbCourses', nombre),
        tuile('Jours travaillés', 'joursTravailles', nombre),
        tuile('Heures travaillées', 'heuresMs', formatDuree),
        tuile('Kilomètres', 'km', v => `${nombre(v)} km`),
        tuile('Moyenne par course', 'moyCourse'),
        tuile('Moyenne par heure', 'parHeure'),
        tuile('Moyenne par jour', 'parJour'),
        tuile('Moyenne par km', 'parKm')),
      el('div.carte',
        el('div.ligne-titre', el('b', 'Après charges (estimation)'), el('a', { href: '#reglages' }, taux ? `${nombre(taux)} %` : 'Régler le taux')),
        taux
          ? [el('div.ligne-titre', el('span.discret', 'Cotisations estimées'), el('span', formatEuros(charges.charges))),
            el('div.ligne-titre', el('span.discret', 'Bénéfice après charges'), el('b.gros', formatEuros(charges.net)))]
          : el('p.discret', 'Indique ton pourcentage de cotisations dans les réglages.')),
      r.ca > 0 ? [
        el('div.carte', el('h3', TITRES[p.type]), barres(serie)),
        serie.length > 1 && el('div.carte', courbe(serie)),
        el('div.carte', el('h3', 'Par plateforme'),
          el('p.discret', `Rapporte le plus : ${PLATEFORMES[plateformes[0].id].nom}. Meilleure course moyenne : ${PLATEFORMES[meilleureMoyenne.id].nom}.`),
          repartition(plateformes.map(x => ({
            ...PLATEFORMES[x.id], montant: x.montant, part: x.part,
            detail: `${x.nombre} course${x.nombre > 1 ? 's' : ''}, ${formatEuros(x.moyenne)} en moyenne`
          }))))
      ] : vide('Aucune course sur cette période', 'Les graphiques apparaîtront après la première course.'),
      categories.length > 0 && el('div.carte', el('h3', 'Dépenses par catégorie'),
        barresHorizontales(categories.map(c => ({ ...CATEGORIES[c.id], montant: c.montant })))),
      etat.courses.length > 0 && [
        el('h3', 'Quand travailler ? (sur toutes tes données)'),
        el('div.carte', el('div.ligne-titre', el('b', 'Meilleur jour'), el('span.accent', meilleur.titre.split(' :')[0])),
          barres(joursSemaine, { couleur: 'var(--neon)' })),
        rangees.length > 0 && el('div.carte',
          el('div.ligne-titre', el('b', 'Meilleures heures'), el('span.accent', top.map(h => `${h.heure} h`).join(', '))),
          el('p.discret', heures.mode === 'horaire'
            ? 'Gain moyen par heure travaillée, d’après tes journées.'
            : 'Total encaissé par heure. Le vrai gain horaire s’affichera après quelques journées suivies avec « Commencer ma journée ».'),
          barres(rangees.map(h => ({ etiquette: `${h.heure}`, titre: `De ${h.heure} h à ${(h.heure + 1) % 24} h`, valeur: h.valeur })),
            { suffixe: heures.mode === 'horaire' ? ' / h' : '' }))
      ]
    ];
  }
};
