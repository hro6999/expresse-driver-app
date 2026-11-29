// Saisie et modification d'une course : plateforme, montant, valider.
import { el } from '../composants/dom.js';
import { ouvrirFeuille, confirmer } from '../composants/feuille.js';
import { choix, champ, saisieMontant, versChampDate, lireChampDate } from '../composants/champs.js';
import { valider, celebrer, retarderCompteurs, annoncer } from '../composants/effets.js';
import { etat, appliquer, supprimer, regler, nouvelId, coupe, aujourdhui } from '../donnees/magasin.js';
import { PLATEFORMES, PAIEMENTS } from '../calculs/constantes.js';
import { parseMontant, formatEuros, formatNombre } from '../calculs/argent.js';
import { resume, progression } from '../calculs/stats.js';
import { periode, contient, cleJour } from '../calculs/periodes.js';
import { pave, toucher } from './pave.js';

const NOMS = { jour: 'du jour', semaine: 'de la semaine', mois: 'du mois' };

/** Les objectifs en cours et s'ils sont atteints. */
function objectifs() {
  return Object.entries(etat.reglages.objectifs).map(([type, objectif]) => {
    const p = periode(type, aujourdhui());
    const { ca } = resume(etat, p, { coupe: coupe(), maintenant: Date.now() });
    return { type, cle: `${type}:${p.debut}`, atteint: progression(ca, objectif).atteint };
  });
}

/** Fête (une seule fois par période) un objectif qui vient d'être franchi. */
async function feter(avant) {
  const nouveaux = objectifs().filter((o, i) => o.atteint && !avant[i].atteint && !etat.reglages.celebrations[o.cle]);
  if (!nouveaux.length) return;
  const celebrations = { ...etat.reglages.celebrations };
  for (const o of nouveaux) celebrations[o.cle] = true;
  await regler({ celebrations });
  const plusGrand = nouveaux.at(-1);
  setTimeout(() => celebrer(`Objectif ${NOMS[plusGrand.type]} atteint !`), 1100);
}

export function formulaireCourse(course = null) {
  const r = etat.reglages;
  let plateforme = course?.plateforme ?? r.dernierePlateforme;
  let paiement = course?.paiement ?? r.paiements[plateforme];
  let montant = course ? formatNombre(course.montant).replace(/,00$/, '') : '';
  let aRemplacer = Boolean(course); // en modification, le 1er chiffre remplace l'ancien montant
  let dateModifiee = false;

  ouvrirFeuille({
    titre: course ? 'Modifier la course' : 'Nouvelle course',
    construire: (corps, fermer) => {
      const affichage = el('output.gros-montant', { 'aria-live': 'polite' });
      const bouton = el('button.bouton.principal.large', { type: 'submit' });
      const erreur = el('p.erreur', { role: 'alert' });
      const pourboire = saisieMontant(course?.pourboire ? formatNombre(course.pourboire) : '');
      const note = el('input', { type: 'text', maxlength: '200', placeholder: 'Trajet, client…', value: course?.note ?? '' });
      const date = el('input', { type: 'datetime-local', value: versChampDate(course?.date ?? Date.now()), oninput: () => { dateModifiee = true; } });

      const rafraichir = () => {
        const centimes = parseMontant(montant);
        affichage.textContent = `${montant || '0'} €`;
        affichage.classList.toggle('attente', !montant);
        bouton.disabled = !centimes;
        bouton.textContent = course ? 'Enregistrer' : centimes ? `Ajouter ${formatEuros(centimes)}` : 'Saisis le montant';
      };
      const taper = t => {
        if (aRemplacer && t !== 'effacer') montant = '';
        aRemplacer = false;
        montant = toucher(montant, t);
        rafraichir();
      };

      const choixPaiement = choix(Object.entries(PAIEMENTS), paiement, v => { paiement = v; }, { label: 'Mode de paiement' });
      const choixPlateforme = choix(Object.entries(PLATEFORMES).map(([id, p]) => [id, p.nom, p.couleur]), plateforme, v => {
        plateforme = v;
        if (!course) { paiement = r.paiements[v]; choixPaiement.regler(paiement); }
      }, { classe: 'plateformes', label: 'Plateforme' });

      const envoyer = async e => {
        e.preventDefault();
        const centimes = parseMontant(montant);
        const bonus = pourboire.value.trim() ? parseMontant(pourboire.value) : 0;
        // Sans retouche manuelle, une nouvelle course prend l'heure de la validation.
        const instant = !dateModifiee ? (course?.date ?? Date.now()) : lireChampDate(date.value);
        if (!centimes) return;
        if (bonus === null) { erreur.textContent = 'Le pourboire n’est pas un montant valide.'; return; }
        if (instant === null || instant > Date.now() + 86400000) { erreur.textContent = 'Vérifie la date : elle est vide ou dans le futur.'; return; }
        bouton.disabled = true;
        const avant = objectifs();
        const valeur = { id: course?.id ?? nouvelId(), date: instant, plateforme, paiement, montant: centimes, pourboire: bonus, note: note.value.trim() };
        try {
          if (!course) retarderCompteurs(1000);
          // En une seule écriture : l'écran ne se redessine qu'une fois.
          const preferences = { ...etat.reglages, dernierePlateforme: plateforme, paiements: { ...etat.reglages.paiements, [plateforme]: paiement } };
          await appliquer([{ tiroir: 'courses', valeur }, ...(course ? [] : [{ tiroir: 'reglages', valeur: preferences }])]);
        } catch {
          bouton.disabled = false;
          erreur.textContent = 'Enregistrement impossible. Vérifie l’espace libre du téléphone puis réessaie.';
          return;
        }
        fermer();
        if (course) annoncer('Course modifiée');
        else valider(`+ ${formatEuros(centimes + bonus)}`, `Course ${PLATEFORMES[plateforme].nom} ajoutée${contient(periode('jour', aujourdhui()), cleJour(instant, coupe())) ? '' : ' à une autre journée'}`);
        await feter(avant);
      };

      corps.append(el('form.saisie', { onsubmit: envoyer },
        choixPlateforme, affichage, choixPaiement,
        el('details.plus', el('summary', 'Pourboire, note, date'),
          champ('Pourboire (€)', pourboire), champ('Note', note), champ('Date et heure', date)),
        pave(taper), erreur, bouton,
        course && el('button.bouton.lien-danger', {
          type: 'button', onclick: async () => {
            if (!await confirmer({ titre: 'Supprimer la course ?', message: `${PLATEFORMES[course.plateforme].nom}, ${formatEuros(course.montant)}. Cette action est définitive.` })) return;
            await supprimer('courses', course.id);
            fermer();
            annoncer('Course supprimée');
          }
        }, 'Supprimer la course')));
      rafraichir();

      // Sur ordinateur, on peut aussi taper au clavier.
      corps.parentElement.addEventListener('keydown', e => {
        if (e.target.matches('input') || e.ctrlKey || e.metaKey) return;
        if (/^\d$/.test(e.key)) taper(e.key);
        else if (e.key === ',' || e.key === '.') taper(',');
        else if (e.key === 'Backspace') taper('effacer');
        else return;
        e.preventDefault();
      });
    }
  });
}
