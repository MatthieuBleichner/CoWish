export const en = {
  metadata: {
    title: 'CoWish — Decide together',
    description: "CoWish brings everyone's favorite options together, so choosing feels easier."
  },
  navigation: {
    home: 'CoWish home',
    wishlists: 'My lists',
    howItWorks: 'How it works',
    language: 'Language',
    english: 'English',
    french: 'French'
  },
  products: {
    metadataTitle: 'Products — CoWish',
    backHome: 'Back to home',
    backLists: 'Back to my lists',
    title: 'List',
    loading: 'Loading products…',
    emptyTitle: 'No products yet',
    emptyDescription: 'Imported products will appear here with their latest metadata.',
    errorTitle: 'Products could not be loaded',
    errorDescription: 'Authenticate, then try again.',
    retry: 'Try again',
    refresh: {
      action: 'Refresh products',
      refreshing: 'Refreshing…',
      lastRefresh: 'Last refreshed on {{date}}',
      never: 'Not refreshed yet',
      error: 'Some products could not be refreshed. The others are up to date.'
    },
    import: {
      label: 'Product URL',
      placeholder: 'https://shop.example/product',
      hint: 'Paste a link to import its name, price, availability, and image.',
      submit: 'Add product',
      submitting: 'Adding…',
      error: 'This product could not be imported. Check the URL and try again.',
      blockedTitle: 'This URL could not be loaded',
      blockedDescription:
        'This site probably blocks automated requests from CoWish or does not make its product information accessible. Try another URL or add the product manually.',
      invalidTitle: 'Invalid URL',
      invalidDescription: 'Check that the link starts with https://, then try again.',
      genericTitle: 'The product could not be added',
      genericDescription: 'Something went wrong. Check your connection, then try again.',
      close: 'Close'
    },
    added: 'Added',
    priceUnavailable: 'Price unavailable',
    priceDrop: 'Price dropped',
    priceIncrease: 'Price increased',
    viewSource: 'View original product',
    votes: {
      label: 'Product votes',
      up: 'Thumbs up',
      down: 'Thumbs down'
    },
    comments: {
      label: 'Add a comment',
      submit: 'Post',
      count_zero: '{{count}} comments'
    },
    auth: {
      title: 'Join the conversation',
      description: 'Enter your first name to vote or comment. No password is required.',
      firstName: 'Your first name',
      cancel: 'Cancel',
      continue: 'Continue',
      submitting: 'Connecting…',
      error: 'We could not authenticate you. Please try again.'
    },
    availability: {
      in_stock: 'In stock',
      out_of_stock: 'Out of stock',
      unknown: 'Availability unknown'
    }
  },
  wishlists: {
    metadataTitle: 'My lists — CoWish',
    backHome: 'Back to home',
    title: 'My lists',
    loading: 'Loading your lists…',
    emptyTitle: 'No lists yet',
    emptyDescription: 'Your lists will appear here as soon as you create one.',
    errorTitle: 'Your lists could not be loaded',
    errorDescription: 'Check that the CoWish API is running, then try again.',
    itemCount_one: '{{count}} option',
    itemCount_other: '{{count}} options',
    updatedAt: 'Updated on {{date}}'
  },
  hero: {
    eyebrow: 'Shared choices, made simpler',
    titleStart: 'Find the choice',
    titleMiddle: 'everyone',
    titleEmphasis: 'loves.',
    introduction:
      'Bring your favorite options together, compare what matters, and make decisions as a group—without losing ideas in the chat.',
    action: 'Create a list',
    createList: 'Create a list',
    createListTitle: 'Create a new list',
    listNameLabel: 'List name',
    listNamePlaceholder: 'e.g. Summer accommodation',
    creatingList: 'Creating…',
    createListError: 'The list could not be created. Please try again.',
    cancel: 'Cancel',
    illustrationLabel: 'Three people choosing their shared favorite',
    alexPick: 'Alex’s pick',
    cozyCabin: 'Cozy cabin',
    samPick: 'Sam’s pick',
    beachHouse: 'Beach house',
    groupFavorite: 'Group favorite',
    forestHideaway: 'Forest hideaway',
    activity: '3 votes · 4 comments'
  },
  howItWorks: {
    eyebrow: 'How it works',
    title: 'One place for the whole decision.',
    steps: {
      gather: {
        title: 'Gather ideas',
        description: 'Save all the options your group is considering in one shared place.'
      },
      compare: {
        title: 'Compare together',
        description: 'Keep prices, useful details, and everyone’s thoughts side by side.'
      },
      choose: {
        title: 'Choose with confidence',
        description: 'Turn scattered opinions into a decision everyone understands.'
      }
    }
  },
  footer: {
    tagline: 'Better choices, made together.'
  }
} as const;
