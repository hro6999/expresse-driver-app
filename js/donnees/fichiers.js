// Envoyer un fichier hors de l'application. Sur iPhone, la feuille de partage
// permet de choisir « Enregistrer dans Fichiers ». Sur ordinateur, il se télécharge.

/** Renvoie false si la personne a annulé. */
export async function partagerFichier(nom, contenu, type) {
  const tactile = matchMedia('(pointer: coarse)').matches;
  if (tactile && navigator.canShare) {
    // Certains navigateurs refusent le type exact : on retente en texte simple.
    for (const t of [type, 'text/plain']) {
      const fichier = new File([contenu], nom, { type: t });
      if (!navigator.canShare({ files: [fichier] })) continue;
      try {
        await navigator.share({ files: [fichier], title: nom });
        return true;
      } catch (erreur) {
        if (erreur.name === 'AbortError') return false;
        break;
      }
    }
  }
  const lien = document.createElement('a');
  lien.href = URL.createObjectURL(new Blob([contenu], { type }));
  lien.download = nom;
  document.body.append(lien);
  lien.click();
  lien.remove();
  setTimeout(() => URL.revokeObjectURL(lien.href), 60000);
  return true;
}
