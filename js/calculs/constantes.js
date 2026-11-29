// Les listes fixes de l'application. Pour ajouter une catégorie, c'est ici.
export const PLATEFORMES = {
  uber:   { nom: 'Uber',         couleur: '#e9ecef' },
  bolt:   { nom: 'Bolt',         couleur: '#34d186' },
  heetch: { nom: 'Heetch',       couleur: '#ff5c93' },
  perso:  { nom: 'Client perso', couleur: '#e6bd5c' }
};

export const PAIEMENTS = { appli: 'Appli', especes: 'Espèces', carte: 'Carte' };

export const CATEGORIES = {
  carburant: { nom: 'Carburant / recharge', couleur: '#3be8ff' },
  lavage:    { nom: 'Lavage',               couleur: '#6ea8ff' },
  peage:     { nom: 'Péage',                couleur: '#b48cff' },
  parking:   { nom: 'Parking',              couleur: '#ff8fd0' },
  entretien: { nom: 'Entretien',            couleur: '#ff9f5a' },
  assurance: { nom: 'Assurance',            couleur: '#ffd166' },
  location:  { nom: 'Location du véhicule', couleur: '#8ee27a' },
  telephone: { nom: 'Téléphone',            couleur: '#5fe0c2' },
  autre:     { nom: 'Autre',                couleur: '#a9b4c4' }
};

export const TYPES_TACHE = { tache: 'Tâche', rdv: 'Rendez-vous', relance: 'Relance' };

// Montants en centimes.
export const REGLAGES_DEFAUT = {
  versionReglages: 3,       // sert à mettre à jour les anciens réglages une seule fois
  objectifs: { jour: 25000, semaine: 125000, mois: 540000 },
  tauxCharges: 0,           // en %, à régler selon ta situation
  baseCharges: 'ca',        // 'ca' (chiffre d'affaires) ou 'benefice'
  heureDebutJournee: 4,     // avant cette heure, on compte pour la veille
  premiereUtilisation: null,
  derniereSauvegarde: null,
  dernierePlateforme: 'uber',
  paiements: { uber: 'appli', bolt: 'appli', heetch: 'appli', perso: 'especes' },
  celebrations: {}          // objectifs déjà fêtés, pour ne les fêter qu'une fois
};
