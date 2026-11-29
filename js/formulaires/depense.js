// Dépenses ponctuelles et récurrentes.
import { el } from '../composants/dom.js';
import { ouvrirFeuille, confirmer } from '../composants/feuille.js';
import { choix, champ, saisieMontant, versChampDate, lireChampDate } from '../composants/champs.js';
import { annoncer, valider } from '../composants/effets.js';
import { enregistrer, supprimer, nouvelId, tachesQuotidiennes } from '../donnees/magasin.js';
import { CATEGORIES } from '../calculs/constantes.js';
import { parseMontant, formatEuros, formatNombre } from '../calculs/argent.js';
import { nouveauModele, moisSuivant } from '../calculs/recurrentes.js';
import { cleDate } from '../calculs/periodes.js';

const categories = (valeur, surChoix) =>
  choix(Object.entries(CATEGORIES).map(([id, c]) => [id, c.nom, c.couleur]), valeur, surChoix, { classe: 'categories', label: 'Catégorie' });

export function formulaireDepense(depense = null) {
  let categorie = depense?.categorie ?? 'carburant';
  ouvrirFeuille({
    titre: depense ? 'Modifier la dépense' : 'Nouvelle dépense',
    construire: (corps, fermer) => {
      const montant = saisieMontant(depense ? formatNombre(depense.montant) : '', { class: 'grand' });
      const date = el('input', { type: 'datetime-local', value: versChampDate(depense?.date ?? Date.now()) });
      const note = el('input', { type: 'text', maxlength: '200', value: depense?.note ?? '' });
      const repeter = el('input', { type: 'checkbox' });
      const erreur = el('p.erreur', { role: 'alert' });
      const bouton = el('button.bouton.principal.large', { type: 'submit' }, depense ? 'Enregistrer' : 'Ajouter la dépense');

      const envoyer = async e => {
        e.preventDefault();
        const centimes = parseMontant(montant.value);
        const instant = lireChampDate(date.value);
        if (!centimes) { erreur.textContent = 'Saisis un montant, par exemple 45,90.'; montant.focus(); return; }
        if (instant === null) { erreur.textContent = 'Choisis une date.'; return; }
        bouton.disabled = true;
        const texte = note.value.trim();
        try {
          if (repeter.checked) {
            await enregistrer('recurrentes', nouveauModele({ id: nouvelId(), categorie, montant: centimes, note: texte, dateCle: cleDate(new Date(instant)) }));
            await tachesQuotidiennes();
          } else {
            await enregistrer('depenses', { ...depense, id: depense?.id ?? nouvelId(), date: instant, categorie, montant: centimes, note: texte });
          }
        } catch {
          bouton.disabled = false;
          erreur.textContent = 'Enregistrement impossible. Réessaie.';
          return;
        }
        fermer();
        if (depense) annoncer('Dépense modifiée');
        else valider(formatEuros(centimes), repeter.checked ? 'Dépense mensuelle créée' : 'Dépense ajoutée');
      };

      corps.append(el('form.saisie', { onsubmit: envoyer },
        champ('Montant (€)', montant),
        categories(categorie, v => { categorie = v; }),
        champ('Date', date),
        champ('Note', note),
        !depense && el('label.interrupteur', repeter,
          el('span', 'Répéter chaque mois', el('small', 'Ajoutée automatiquement à la même date.'))),
        depense?.modeleId && el('p.discret', 'Dépense mensuelle : ici tu modifies seulement ce mois. Le modèle se change dans « Chaque mois ».'),
        erreur, bouton,
        depense && el('button.bouton.lien-danger', {
          type: 'button', onclick: async () => {
            if (!await confirmer({ titre: 'Supprimer la dépense ?', message: `${CATEGORIES[depense.categorie].nom}, ${formatEuros(depense.montant)}. Cette action est définitive.` })) return;
            await supprimer('depenses', depense.id);
            fermer();
            annoncer('Dépense supprimée');
          }
        }, 'Supprimer la dépense')));
      if (!depense) setTimeout(() => montant.focus(), 80);
    }
  });
}

/** Modifier un modèle « chaque mois ». Les dépenses déjà ajoutées ne changent pas. */
export function formulaireModele(modele) {
  let categorie = modele.categorie;
  ouvrirFeuille({
    titre: 'Dépense mensuelle',
    construire: (corps, fermer) => {
      const montant = saisieMontant(formatNombre(modele.montant), { class: 'grand' });
      const jour = el('input', { type: 'number', inputmode: 'numeric', min: '1', max: '31', value: `${modele.jour}` });
      const note = el('input', { type: 'text', maxlength: '200', value: modele.note });
      const active = el('input', { type: 'checkbox', checked: modele.active });
      const erreur = el('p.erreur', { role: 'alert' });
      corps.append(el('form.saisie', {
        onsubmit: async e => {
          e.preventDefault();
          const centimes = parseMontant(montant.value), j = Number(jour.value);
          if (!centimes || !Number.isInteger(j) || j < 1 || j > 31) { erreur.textContent = 'Vérifie le montant et le jour (de 1 à 31).'; return; }
          // En réactivant un modèle arrêté, on ne rattrape pas la période d'arrêt.
          const dernier = moisSuivant(cleDate(new Date()).slice(0, 7), -1);
          const genereJusqua = !modele.active && active.checked && modele.genereJusqua < dernier ? dernier : modele.genereJusqua;
          await enregistrer('recurrentes', { ...modele, categorie, montant: centimes, jour: j, note: note.value.trim(), active: active.checked, genereJusqua });
          await tachesQuotidiennes();
          fermer();
          annoncer('Dépense mensuelle modifiée');
        }
      },
        champ('Montant (€)', montant),
        categories(categorie, v => { categorie = v; }),
        champ('Jour du mois', jour, 'Le 31 devient le dernier jour des mois plus courts.'),
        champ('Note', note),
        el('label.interrupteur', active, el('span', 'Active', el('small', 'Décoche pour arrêter les prochains ajouts.'))),
        el('p.discret', 'Les dépenses déjà ajoutées ne changent pas.'),
        erreur,
        el('button.bouton.principal.large', { type: 'submit' }, 'Enregistrer'),
        el('button.bouton.lien-danger', {
          type: 'button', onclick: async () => {
            if (!await confirmer({ titre: 'Supprimer ce modèle ?', message: 'Les prochains mois ne seront plus ajoutés. Les dépenses passées sont conservées.' })) return;
            await supprimer('recurrentes', modele.id);
            fermer();
          }
        }, 'Supprimer le modèle')));
    }
  });
}
