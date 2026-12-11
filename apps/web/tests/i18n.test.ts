import { describe, expect, it } from 'vitest';
import { dictionary, formatDate, localePath, sectionPath, switchLocalePath, localeFromPath } from '../src/lib/i18n';

describe('language switch', () => {
  it('translates the section segment for every section, in both directions', () => {
    const pairs: [string, string][] = [
      ['/foto/x', '/en/photos/x'],
      ['/video/x', '/en/videos/x'],
      ['/siti/x', '/en/websites/x'],
      ['/blog/x', '/en/blog/x'],
      ['/letture', '/en/reading'],
    ];
    for (const [it, en] of pairs) {
      expect(switchLocalePath(it, 'it')).toBe(en);
      expect(switchLocalePath(en, 'en')).toBe(it);
    }
  });

  it('keeps /info and /lab behaving as before', () => {
    expect(switchLocalePath('/info', 'it')).toBe('/en/info');
    expect(switchLocalePath('/en/info', 'en')).toBe('/info');
    expect(switchLocalePath('/lab', 'it')).toBe('/en/lab');
    expect(switchLocalePath('/en/lab/', 'en')).toBe('/lab');
  });

  it('handles the home page in both languages', () => {
    expect(switchLocalePath('/', 'it')).toBe('/en');
    expect(switchLocalePath('/en', 'en')).toBe('/');
    expect(switchLocalePath('/en/', 'en')).toBe('/');
  });

  it('does not mistake a path that merely starts with "en" for English', () => {
    expect(localeFromPath('/entries')).toBe('it');
    expect(localeFromPath('/en/info')).toBe('en');
  });
});

describe('localePath', () => {
  it('leaves Italian at the root and prefixes English', () => {
    expect(localePath('it', '/portfolio')).toBe('/portfolio');
    expect(localePath('en', '/portfolio')).toBe('/en/portfolio');
    expect(localePath('en', '/')).toBe('/en');
  });
});

describe('sectionPath', () => {
  it('builds list and detail paths per locale', () => {
    expect(sectionPath('projects', 'it')).toBe('/foto');
    expect(sectionPath('projects', 'it', 'supernova')).toBe('/foto/supernova');
    expect(sectionPath('projects', 'en', 'supernova')).toBe('/en/photos/supernova');
    expect(sectionPath('video-entries', 'en')).toBe('/en/videos');
    expect(sectionPath('websites', 'it', 'a')).toBe('/siti/a');
    expect(sectionPath('posts', 'en')).toBe('/en/blog');
    expect(sectionPath('letture', 'en')).toBe('/en/reading');
  });
});

describe('dictionary', () => {
  const leaves = (value: unknown, prefix = ''): string[] =>
    typeof value === 'object' && value
      ? Object.entries(value).flatMap(([key, child]) => leaves(child, `${prefix}${key}.`))
      : [prefix];

  it('has the same entries in both languages', () => {
    expect(leaves(dictionary.en)).toEqual(leaves(dictionary.it));
  });

  it('labels the five sections in both languages', () => {
    expect(dictionary.it.sections).toMatchObject({ photos: 'Foto', videos: 'Video', websites: 'Siti', posts: 'Blog', letture: 'Letture' });
    expect(dictionary.en.sections).toMatchObject({ photos: 'Photos', videos: 'Videos', websites: 'Websites', posts: 'Blog', letture: 'Reading' });
  });

  it('keeps the Italian wording of the original site', () => {
    expect(dictionary.it.contact.writeToMe).toBe('Scrivimi');
    expect(dictionary.it.contact.call).toBe('Chiama');
    expect(dictionary.it.portrait('Ada')).toBe('Ritratto di Ada');
  });

  it('translates the labels that differ', () => {
    expect(dictionary.en.contact.writeToMe).not.toBe(dictionary.it.contact.writeToMe);
    expect(dictionary.en.portrait('Ada')).toBe('Portrait of Ada');
  });
});

describe('formatDate', () => {
  it('formats a calendar date in the page language without drifting a day', () => {
    expect(formatDate('2026-12-01T00:00:00.000Z', 'en')).toBe('Dec 1, 2026');
    expect(formatDate('2026-12-01T00:00:00.000Z', 'it')).toBe('1 dic 2026');
  });

  it('is empty for a missing or invalid date', () => {
    expect(formatDate(undefined, 'it')).toBe('');
    expect(formatDate('not a date', 'en')).toBe('');
  });
});
