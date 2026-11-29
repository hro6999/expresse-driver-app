// Graphiques faits maison (aucune bibliothèque) : les barres grandissent et la
// courbe se dévoile uniquement avec transform et opacity.
import { el, svg } from './dom.js';
import { formatEuros } from '../calculs/argent.js';

/** Barres verticales. Toucher une barre affiche son détail. */
export function barres(serie, { couleur = null, suffixe = '', initiale = null } = {}) {
  const maximum = Math.max(...serie.map(b => b.valeur), 1);
  const detail = el('p.graphe-detail', { 'aria-live': 'polite' });
  const meilleure = serie.reduce((m, b, i) => (b.valeur > serie[m].valeur ? i : m), 0);
  const boutons = serie.map((b, i) => el('button.colonne', {
    type: 'button', 'aria-label': `${b.titre} : ${formatEuros(b.valeur)}${suffixe}`,
    onclick: () => choisir(i)
  },
    el('span.piste', el(`i${i === meilleure && b.valeur ? '.top' : ''}`, {
      style: { '--h': `${b.valeur / maximum}`, '--retard': `${i * 35}ms`, ...(couleur ? { '--c': couleur } : {}) }
    })),
    el('small', b.etiquette)));

  function choisir(i) {
    boutons.forEach((n, j) => n.classList.toggle('choisie', i === j));
    detail.replaceChildren(el('span', serie[i].titre), el('b', `${formatEuros(serie[i].valeur)}${suffixe}`));
  }
  choisir(initiale ?? meilleure);
  const dense = serie.length > 10;
  return el('div.graphe', detail,
    el(`div.colonnes${dense ? '.dense' : ''}`, { style: { '--n': `${serie.length}` } }, boutons));
}

/** Courbe des gains cumulés. */
export function courbe(serie) {
  let total = 0;
  const points = serie.map(b => (total += b.valeur));
  const L = 300, H = 90, max = Math.max(total, 1);
  const xy = points.map((v, i) => [points.length > 1 ? (i * L) / (points.length - 1) : L, H - 4 - (v / max) * (H - 12)]);
  const ligne = xy.map(([x, y], i) => `${i ? 'L' : 'M'}${x.toFixed(1)} ${y.toFixed(1)}`).join('');
  const degrade = svg('linearGradient', { id: 'degrade-courbe', x1: 0, y1: 0, x2: 0, y2: 1 },
    svg('stop', { offset: 0, class: 'haut' }), svg('stop', { offset: 1, class: 'bas' }));
  return el('div.courbe',
    el('div.ligne-titre', el('span.discret', 'Cumul sur la période'), el('b', formatEuros(total))),
    el('div.volet', el('div.volet-contenu',
      svg('svg', { viewBox: `0 0 ${L} ${H}`, preserveAspectRatio: 'none', 'aria-hidden': 'true' },
        svg('defs', {}, degrade),
        svg('path', { d: `${ligne}L${L} ${H}L${xy[0][0]} ${H}Z`, class: 'aire' }),
        svg('path', { d: ligne, class: 'trait' })))));
}

/** Barre découpée par parts, puis la légende. elements = [{nom, couleur, montant, part, detail}] */
export function repartition(elements) {
  return el('div.repartition',
    el('div.bande', { 'aria-hidden': 'true' }, elements.map((e, i) =>
      el('i', { style: { 'flex-grow': `${e.montant}`, background: e.couleur, '--retard': `${i * 90}ms` } }))),
    el('ul', elements.map(e => el('li',
      el('i.puce', { style: { background: e.couleur } }),
      el('span.nom', e.nom, e.detail && el('small', e.detail)),
      el('b', formatEuros(e.montant)),
      el('em', `${Math.round(e.part)} %`)))));
}

/** Barres horizontales (dépenses par catégorie). */
export function barresHorizontales(elements) {
  const max = Math.max(...elements.map(e => e.montant), 1);
  return el('ul.horizontales', elements.map((e, i) => el('li',
    el('div.ligne-titre', el('span', e.nom), el('b', formatEuros(e.montant))),
    el('span.piste', el('i', { style: { '--l': `${e.montant / max}`, background: e.couleur, '--retard': `${i * 60}ms` } })))));
}
