// Créer des éléments de page sans écrire de HTML à la main.
// Le texte saisi est toujours inséré comme du texte (jamais comme du code).

/** el('div.carte.large', { onclick }, enfant1, 'texte', …) */
export function el(selecteur, ...args) {
  const [balise, ...classes] = selecteur.split('.');
  const noeud = document.createElement(balise || 'div');
  if (classes.length) noeud.className = classes.join(' ');
  if (args[0] && typeof args[0] === 'object' && !(args[0] instanceof Node) && !Array.isArray(args[0])) {
    for (const [cle, v] of Object.entries(args.shift())) {
      if (v === null || v === undefined || v === false) continue;
      if (cle.startsWith('on')) noeud.addEventListener(cle.slice(2), v);
      else if (cle === 'style') for (const [p, val] of Object.entries(v)) noeud.style.setProperty(p, val);
      else if (cle === 'class') noeud.className += ` ${v}`;
      else if (cle === 'value' || cle === 'checked') noeud[cle] = v;
      else noeud.setAttribute(cle, v === true ? '' : v);
    }
  }
  noeud.append(...args.flat(Infinity).filter(x => x !== null && x !== undefined && x !== false));
  return noeud;
}

const SVG = 'http://www.w3.org/2000/svg';
export function svg(balise, attributs = {}, ...enfants) {
  const noeud = document.createElementNS(SVG, balise);
  for (const [k, v] of Object.entries(attributs)) noeud.setAttribute(k, v);
  noeud.append(...enfants);
  return noeud;
}

const TRACES = {
  accueil: 'M3 11l9-8 9 8M5 10v10h5v-6h4v6h5V10',
  courses: 'M5 17h14M4 17v-5l2-5h12l2 5v5M4 12h16M7 20v-3M17 20v-3',
  depenses: 'M6 3h12v18l-3-2-3 2-3-2-3 2zM9 8h6M9 12h6',
  stats: 'M4 20V11M10 20V4M16 20v-7M22 20H2',
  taches: 'M9 6h11M9 12h11M9 18h11M3 6l1 1 2-2M3 12l1 1 2-2M3 18l1 1 2-2',
  reglages: 'M4 7h10M18 7h2M4 17h2M10 17h10M14 4.5v5M6 14.5v5',
  plus: 'M12 5v14M5 12h14',
  coche: 'M20 6L9 17l-5-5',
  gauche: 'M15 5l-7 7 7 7',
  droite: 'M9 5l7 7-7 7',
  fermer: 'M6 6l12 12M18 6L6 18',
  effacer: 'M9 6h12v12H9l-6-6zM12 9.5l5 5M17 9.5l-5 5',
  recherche: 'M11 4a7 7 0 100 14 7 7 0 000-14zM20 20l-4-4',
  exporter: 'M12 16V4M7 8l5-5 5 5M5 13v7h14v-7'
};

export const icone = nom => svg('svg', { viewBox: '0 0 24 24', class: 'icone', 'aria-hidden': 'true' },
  svg('path', { d: TRACES[nom] }));

/** Le logo : le « E » doré en trois barres. */
export function logo() {
  const barres = ['52,10 320,10 308,38 40,38', '32,56 250,56 238,84 20,84', '12,102 300,102 288,130 0,130'];
  return svg('svg', { viewBox: '0 0 330 160', class: 'logo', 'aria-hidden': 'true' },
    ...barres.map(points => svg('polygon', { points })),
    svg('path', { d: 'M270 70H326M295 150H326' }));
}
