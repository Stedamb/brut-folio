import type { ContentCollection } from '@repo/shared/cache-tags';

export const locales = ['it', 'en'] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = 'it';
export const isLocale = (value: string): value is Locale => (locales as readonly string[]).includes(value);

type SectionLabelKey = 'photos' | 'videos' | 'websites' | 'posts' | 'letture';

export interface Strings {
  nav: { info: string; lab: string; menu: string; switchLanguage: string };
  sections: Record<SectionLabelKey, string>;
  titles: { home: string; info: string; lab: string; notFound: string };
  /** The one-line empty state of every section list. */
  empty: string;
  /** The flat uppercase label of an item, per kind. */
  kinds: Record<ContentCollection, string>;
  /** Post languages, named in this locale for the accessible label of the language tag. */
  languages: Record<'it' | 'en', string>;
  video: { play: (title: string) => string; watchOn: (provider: string) => string; place: string };
  website: { kind: Record<'client' | 'personal' | 'side', string>; visit: string; repository: string; stack: string; challenge: string; approach: string; outcome: string };
  letture: { by: string; readOriginal: string };
  lab: { intro: string; open: string; empty: string };
  home: { allPhotos: string; getInTouch: string; contacts: string };
  project: { discoverMore: string; close: string };
  contact: { email: string; phone: string; writeToMe: string; call: string; instagram: string };
  form: { send: string; sending: string; sent: string; required: string; tooFast: string; expired: string; rateLimited: string; failed: string };
  notFound: { message: string; back: string };
  footer: { copyright: string; design: string };
  loader: string;
  /** The homepage motion switch, the play button of a paused cover and the name of a video in a photo series. */
  motion: { pause: string; play: string; playCover: string; pauseCover: string; clip: (title: string, position: number) => string };
  videoUnsupported: string;
  portrait: (name: string) => string;
}

export const dictionary: Record<Locale, Strings> = {
  it: {
    nav: { info: 'Info', lab: 'Lab', menu: 'Menu', switchLanguage: 'English' },
    sections: { photos: 'Foto', videos: 'Video', websites: 'Siti', posts: 'Blog', letture: 'Letture' },
    titles: { home: 'Home', info: 'Contatti', lab: 'Lab', notFound: 'Pagina non trovata' },
    empty: 'Ancora niente qui.',
    kinds: { projects: 'Foto', 'video-entries': 'Video', websites: 'Sito', posts: 'Post', letture: 'Lettura' },
    languages: { it: 'Italiano', en: 'Inglese' },
    video: { play: (title) => `Riproduci ${title}`, watchOn: (provider) => `Guarda su ${provider}`, place: 'Luogo' },
    website: {
      kind: { client: 'Cliente', personal: 'Personale', side: 'Side project' },
      visit: 'Visita il sito',
      repository: 'Codice',
      stack: 'Tecnologie',
      challenge: 'La sfida',
      approach: 'Come ho lavorato',
      outcome: 'Il risultato',
    },
    letture: { by: 'di', readOriginal: "Leggi l'originale" },
    lab: { intro: 'Esperimenti: idee provate, a volte finite in homepage, a volte rimaste qui.', open: 'Apri', empty: 'Nessun esperimento in corso, per ora.' },
    home: { allPhotos: 'Guarda tutte le foto', getInTouch: 'Contattami', contacts: 'Contatti' },
    project: { discoverMore: 'Scopri di più', close: 'Chiudi' },
    contact: { email: 'E-mail', phone: 'Telefono', writeToMe: 'Scrivimi', call: 'Chiama', instagram: 'Instagram' },
    form: {
      send: 'Invia',
      sending: 'Invio in corso…',
      sent: 'Grazie, il messaggio è stato inviato.',
      required: 'Controlla questo campo.',
      tooFast: 'Troppo veloce: attendi qualche secondo e riprova.',
      expired: 'La pagina è scaduta: ricaricala e riprova.',
      rateLimited: 'Hai inviato troppi messaggi: riprova più tardi.',
      failed: 'Non è stato possibile inviare il messaggio: riprova più tardi.',
    },
    notFound: { message: 'Questa pagina non esiste.', back: 'Torna alla home' },
    footer: { copyright: 'Copyright', design: 'Site design by SD' },
    loader: 'LOADING',
    motion: { pause: 'Ferma il movimento', play: 'Avvia il movimento', playCover: 'Riproduci', pauseCover: 'Pausa', clip: (title, position) => `Video ${position} della serie ${title}` },
    videoUnsupported: 'Il tuo browser non supporta i video.',
    portrait: (name) => `Ritratto di ${name}`,
  },
  en: {
    nav: { info: 'Info', lab: 'Lab', menu: 'Menu', switchLanguage: 'Italiano' },
    sections: { photos: 'Photos', videos: 'Videos', websites: 'Websites', posts: 'Blog', letture: 'Reading' },
    titles: { home: 'Home', info: 'Contact', lab: 'Lab', notFound: 'Page not found' },
    empty: 'Nothing here yet.',
    kinds: { projects: 'Photos', 'video-entries': 'Video', websites: 'Website', posts: 'Post', letture: 'Reading' },
    languages: { it: 'Italian', en: 'English' },
    video: { play: (title) => `Play ${title}`, watchOn: (provider) => `Watch on ${provider}`, place: 'Place' },
    website: {
      kind: { client: 'Client', personal: 'Personal', side: 'Side project' },
      visit: 'Visit the site',
      repository: 'Code',
      stack: 'Stack',
      challenge: 'The challenge',
      approach: 'The approach',
      outcome: 'The outcome',
    },
    letture: { by: 'by', readOriginal: 'Read the original' },
    lab: { intro: 'Experiments: ideas tried out, some of which ended up on the homepage, some of which stayed here.', open: 'Open', empty: 'No experiments running, for now.' },
    home: { allPhotos: 'See all photos', getInTouch: 'Get in touch', contacts: 'Contact' },
    project: { discoverMore: 'Discover more', close: 'Close' },
    contact: { email: 'E-mail', phone: 'Phone', writeToMe: 'Write to me', call: 'Call', instagram: 'Instagram' },
    form: {
      send: 'Send',
      sending: 'Sending…',
      sent: 'Thanks, your message has been sent.',
      required: 'Please check this field.',
      tooFast: 'Too fast: wait a few seconds and try again.',
      expired: 'This page has expired: reload it and try again.',
      rateLimited: 'You have sent too many messages: try again later.',
      failed: "Your message couldn't be sent: try again later.",
    },
    notFound: { message: 'This page does not exist.', back: 'Back to home' },
    footer: { copyright: 'Copyright', design: 'Site design by SD' },
    loader: 'LOADING',
    motion: { pause: 'Pause motion', play: 'Play motion', playCover: 'Play', pauseCover: 'Pause', clip: (title, position) => `Video ${position} from the series ${title}` },
    videoUnsupported: "Your browser doesn't support videos.",
    portrait: (name) => `Portrait of ${name}`,
  },
};

export const t = (locale: Locale): Strings => dictionary[locale];

export const localeFromPath = (pathname: string): Locale =>
  pathname === '/en' || pathname.startsWith('/en/') ? 'en' : 'it';

/** Prefixes a site path for the locale: Italian lives at the root, English under /en. */
export const localePath = (locale: Locale, path: string): string => {
  if (locale === defaultLocale) return path;
  return path === '/' ? '/en' : `/en${path}`;
};

/** The section kinds, keyed like the CMS collections, with their address segment in each language. */
export const sectionSegments: Record<ContentCollection, Record<Locale, string>> = {
  projects: { it: 'foto', en: 'photos' },
  'video-entries': { it: 'video', en: 'videos' },
  websites: { it: 'siti', en: 'websites' },
  posts: { it: 'blog', en: 'blog' },
  letture: { it: 'letture', en: 'reading' },
};

/** Where a section (or one entry of it) lives in the given language. */
export const sectionPath = (kind: ContentCollection, locale: Locale, slug?: string): string =>
  localePath(locale, `/${sectionSegments[kind][locale]}${slug ? `/${slug}` : ''}`);

/** The same page in the other language, so the switch keeps the current entry. */
export const switchLocalePath = (pathname: string, current: Locale): string => {
  const rest = current === 'en' ? pathname.replace(/^\/en(?=\/|$)/, '') || '/' : pathname;
  const normalised = rest.length > 1 ? rest.replace(/\/$/, '') : rest;
  const target: Locale = current === 'en' ? 'it' : 'en';
  // Translate the first segment through the section table; /info, /lab and unknown paths pass through.
  const [, first = '', ...others] = normalised.split('/');
  const entry = Object.values(sectionSegments).find((segments) => segments[current] === first);
  const translated = entry ? ['', entry[target], ...others].join('/') : normalised;
  return localePath(target, translated);
};

// Calendar dates are stored as midnight UTC, so format in UTC or a western timezone would show the day before.
const dateFormats = Object.fromEntries(
  locales.map((locale) => [locale, new Intl.DateTimeFormat(locale, { year: 'numeric', month: 'short', day: 'numeric', timeZone: 'UTC' })]),
) as Record<Locale, Intl.DateTimeFormat>;

/** An item's date for display, for example "11 dic 2026" or "Dec 11, 2026". Empty for a missing or invalid date. */
export const formatDate = (iso: string | null | undefined, locale: Locale): string => {
  const date = iso ? new Date(iso) : undefined;
  return date && !Number.isNaN(date.getTime()) ? dateFormats[locale].format(date) : '';
};
