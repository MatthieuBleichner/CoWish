export const fr = {
  metadata: {
    title: 'CoWish — Décidez ensemble',
    description:
      'CoWish réunit les options préférées de chacun pour vous aider à choisir plus facilement.'
  },
  navigation: {
    home: 'Accueil CoWish',
    wishlists: 'Mes listes',
    howItWorks: 'Comment ça marche',
    language: 'Langue',
    english: 'Anglais',
    french: 'Français'
  },
  products: {
    metadataTitle: 'Produits — CoWish',
    backHome: 'Retour à l’accueil',
    backLists: 'Retour à mes listes',
    title: 'Liste',
    loading: 'Chargement des produits…',
    emptyTitle: 'Aucun produit pour le moment',
    emptyDescription: 'Les produits importés apparaîtront ici avec leurs dernières informations.',
    errorTitle: 'Impossible de charger les produits',
    errorDescription: 'Authentifiez-vous, puis réessayez.',
    retry: 'Réessayer',
    refresh: {
      action: 'Actualiser les produits',
      refreshing: 'Actualisation…',
      lastRefresh: 'Dernière actualisation le {{date}}',
      never: 'Aucune actualisation pour le moment',
      error: 'Certains produits n’ont pas pu être actualisés. Les autres sont à jour.'
    },
    import: {
      label: 'URL du produit',
      placeholder: 'https://boutique.example/produit',
      hint: 'Collez un lien pour importer son nom, son prix, sa disponibilité et son image.',
      submit: 'Ajouter le produit',
      submitting: 'Ajout…',
      error: 'Impossible d’importer ce produit. Vérifiez l’URL et réessayez.',
      blockedTitle: 'Impossible de charger cette URL',
      blockedDescription:
        'Ce site bloque probablement les requêtes automatisées de CoWish ou ne rend pas ses informations produit accessibles. Nous faisons le maximum pour que CoWish fonctionne sur tous les sites, mais certains ne sont pas encore compatibles pour le moment.',
      invalidTitle: 'URL non valide',
      invalidDescription: 'Vérifiez que le lien commence par https://, puis réessayez.',
      genericTitle: 'Impossible d’ajouter ce produit',
      genericDescription: 'Une erreur est survenue. Vérifiez votre connexion, puis réessayez.',
      close: 'Fermer'
    },
    added: 'Ajouté',
    priceUnavailable: 'Prix indisponible',
    priceDrop: 'Prix en baisse',
    priceIncrease: 'Prix en hausse',
    viewSource: 'Voir le produit original',
    votes: {
      label: 'Votes sur le produit',
      up: 'Pouce vers le haut',
      down: 'Pouce vers le bas'
    },
    comments: {
      label: 'Ajouter un commentaire',
      submit: 'Publier',
      count_zero: '{{count}} commentaire'
    },
    auth: {
      title: 'Participer à la discussion',
      description:
        'Saisissez votre prénom pour voter ou commenter. Aucun mot de passe n’est requis.',
      firstName: 'Votre prénom',
      cancel: 'Annuler',
      continue: 'Continuer',
      submitting: 'Connexion…',
      error: 'Impossible de vous authentifier. Veuillez réessayer.'
    },
    availability: {
      in_stock: 'En stock',
      out_of_stock: 'Rupture de stock',
      unknown: 'Disponibilité inconnue'
    }
  },
  wishlists: {
    metadataTitle: 'Mes listes — CoWish',
    backHome: 'Retour à l’accueil',
    title: 'Mes listes',
    loading: 'Chargement de vos listes…',
    emptyTitle: 'Aucune liste pour le moment',
    emptyDescription: 'Vos listes apparaîtront ici dès que vous en aurez créé une.',
    errorTitle: 'Impossible de charger vos listes',
    errorDescription: 'Vérifiez que l’API CoWish fonctionne, puis réessayez.',
    itemCount_one: '{{count}} option',
    itemCount_other: '{{count}} options',
    updatedAt: 'Mise à jour le {{date}}'
  },
  hero: {
    eyebrow: 'Les choix partagés, en plus simple',
    titleStart: 'Trouvez le choix',
    titleMiddle: 'que tout le monde',
    titleEmphasis: 'adore.',
    introduction:
      'Rassemblez vos options préférées, comparez ce qui compte et décidez en groupe—sans perdre vos idées dans la conversation.',
    action: 'Créer une liste',
    createList: 'Créer une liste',
    createListTitle: 'Créer une nouvelle liste',
    listNameLabel: 'Nom de la liste',
    listNamePlaceholder: 'ex. Hébergement pour les vacances',
    creatingList: 'Création…',
    createListError: 'Impossible de créer la liste. Veuillez réessayer.',
    cancel: 'Annuler',
    illustrationLabel: 'Trois personnes choisissent leur option préférée',
    alexPick: 'Le choix d’Alex',
    cozyCabin: 'Chalet douillet',
    samPick: 'Le choix de Sam',
    beachHouse: 'Maison de plage',
    groupFavorite: 'Coup de cœur du groupe',
    forestHideaway: 'Refuge en forêt',
    activity: '3 votes · 4 commentaires'
  },
  howItWorks: {
    eyebrow: 'Comment ça marche',
    title: 'Un seul endroit pour toute la décision.',
    steps: {
      gather: {
        title: 'Rassemblez vos idées',
        description: 'Enregistrez toutes les options envisagées par votre groupe au même endroit.'
      },
      compare: {
        title: 'Comparez ensemble',
        description: 'Gardez les prix, les détails utiles et les avis de chacun côte à côte.'
      },
      choose: {
        title: 'Choisissez sereinement',
        description: 'Transformez des avis dispersés en une décision comprise de tous.'
      }
    }
  },
  footer: {
    tagline: 'De meilleurs choix, faits ensemble.'
  }
} as const;
