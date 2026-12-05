import type { Locale } from './i18n';

/** An experiment in the Lab: a standalone page, with a still to preview it. */
export interface Experiment {
  href: string;
  image: string;
  title: Record<Locale, string>;
  description: Record<Locale, string>;
  date: string;
}

// Newest first. Empty for now: the Lab page says so.
export const experiments: Experiment[] = [];
