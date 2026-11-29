// Historique complet, jour par jour, avec recherche et filtre par plateforme.
import { el, icone } from '../composants/dom.js';
import { choix, vide } from '../composants/champs.js';
import { ligneCourse } from '../composants/lignes.js';
import { etat, coupe } from '../donnees/magasin.js';
import { PLATEFORMES, PAIEMENTS } from '../calculs/constantes.js';
import { cleJour, formatDate, majuscule } from '../calculs/periodes.js';
import { formatEuros, formatNombre } from '../calculs/argent.js';
import { totalCourse } from '../calculs/stats.js';
import { bilanDuJour } from '../formulaires/bilan.js';

const PAR_BLOC = 60; // nombre de lignes affichées à la fois
let recherche = '', filtre = 'toutes', limite = PAR_BLOC;

const simple = t => t.toLowerCase().normalize('NFD').replace(/\p{Diacritic}/gu, '');

const dateLongue = new Map();
function texteDate(cle) {
  if (!dateLongue.has(cle)) {
    dateLongue.set(cle, `${formatDate(cle, { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })} ${cle.split('-').reverse().join('/')}`);
  }
  return dateLongue.get(cle);
}

/** Les jours à afficher, du plus récent au plus ancien. */
function jours() {
  const mots = simple(recherche).split(/\s+/).filter(Boolean);
  const filtrage = filtre !== 'toutes' || mots.length > 0;
  const groupes = new Map();
  const groupe = cle => {
    if (!groupes.has(cle)) groupes.set(cle, { cle, courses: [], total: 0 });
    return groupes.get(cle);
  };
  for (const c of etat.courses) {
    if (filtre !== 'toutes' && c.plateforme !== filtre) continue;
    const cle = cleJour(c.date, coupe());
    if (mots.length) {
      const texte = simple(`${PLATEFORMES[c.plateforme].nom} ${PAIEMENTS[c.paiement]} ${c.note} ${formatNombre(totalCourse(c))} ${formatNombre(c.montant)} ${texteDate(cle)}`);
      if (!mots.every(m => texte.includes(m))) continue;
    }
    const g = groupe(cle);
    g.courses.push(c);
    g.total += totalCourse(c);
  }
  // Sans filtre, on montre aussi les jours qui n'ont que des horaires ou des dépenses.
  if (!filtrage) {
    for (const j of etat.journees) groupe(cleJour(j.debut, coupe()));
    for (const d of etat.depenses) groupe(cleJour(d.date, coupe()));
  }
  return [...groupes.values()].sort((a, b) => b.cle.localeCompare(a.cle));
}

export default {
  id: 'courses',
  rendre() {
    const resultats = el('div.liste');
    let observateur = null;

    const dessiner = () => {
      const tous = jours();
      const blocs = [];
      let affichees = 0, coupee = false;
      for (const g of tous) {
        if (affichees >= limite) { coupee = true; break; }
        const courses = g.courses.sort((a, b) => b.date - a.date);
        blocs.push(el('section.jour',
          el('button.jour-tete', { type: 'button', onclick: () => bilanDuJour(g.cle) },
            el('span', majuscule(formatDate(g.cle, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })),
              el('small', courses.length ? `${courses.length} course${courses.length > 1 ? 's' : ''}` : 'Voir le résumé')),
            el('b', formatEuros(g.total)), icone('droite')),
          courses.map(ligneCourse)));
        affichees += courses.length + 1;
      }
      observateur?.disconnect();
      const suite = coupee && el('button.bouton', { type: 'button', onclick: () => { limite += PAR_BLOC; dessiner(); } }, 'Afficher plus');
      const n = tous.reduce((s, g) => s + g.courses.length, 0);
      const total = tous.reduce((s, g) => s + g.total, 0);
      resultats.replaceChildren(...[
        (recherche || filtre !== 'toutes') && el('p.discret', `${n} course${n > 1 ? 's' : ''}, ${formatEuros(total)}`),
        ...blocs,
        suite,
        !tous.length && (recherche || filtre !== 'toutes'
          ? vide('Aucun résultat', 'Essaie un autre mot ou une autre plateforme.')
          : vide('Aucune course', 'Touche « Nouvelle course » pour enregistrer la première.'))
      ].filter(Boolean));
      if (suite) {
        observateur = new IntersectionObserver(e => { if (e[0].isIntersecting) suite.click(); }, { rootMargin: '300px' });
        observateur.observe(suite);
      }
    };

    let attente;
    const champ = el('input', {
      type: 'search', placeholder: 'Rechercher : note, montant, date…', 'aria-label': 'Rechercher', value: recherche,
      oninput: e => { clearTimeout(attente); attente = setTimeout(() => { recherche = e.target.value; limite = PAR_BLOC; dessiner(); }, 180); }
    });
    dessiner();
    return [
      el('h1.titre', 'Courses'),
      el('div.recherche', icone('recherche'), champ),
      choix([['toutes', 'Toutes'], ...Object.entries(PLATEFORMES).map(([id, p]) => [id, p.nom, p.couleur])], filtre,
        v => { filtre = v; limite = PAR_BLOC; dessiner(); }, { classe: 'filtres', label: 'Plateforme' }),
      resultats
    ];
  }
};
