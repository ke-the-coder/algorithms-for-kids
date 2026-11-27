/**
 * Languages: which one is showing, remembering the choice, filling in
 * placeholders and wrapping lines. Each game brings its own strings and
 * passes them to `createStrings`.
 *
 * `{name}` is a placeholder. In Chinese strings a `|` marks a place where the
 * line may wrap, so a phrase is never split in the middle; it is never shown.
 */

export type Lang = 'en' | 'zh';
export type Vars = Record<string, string | number>;

/** Shared by every game, so a child who picks 中文 once gets it everywhere. */
const STORAGE_KEY = 'algorithms-for-kids.lang';
/** Where River Crossing kept the choice before the games shared one setting. Read once, then moved. */
const OLD_KEYS = ['river-crossing.lang'];

function asLang(value: string | null): Lang | null {
  return value === 'en' || value === 'zh' ? value : null;
}

function readStored(): Lang | null {
  try {
    const stored = asLang(localStorage.getItem(STORAGE_KEY));
    if (stored) return stored;
    for (const key of OLD_KEYS) {
      const old = asLang(localStorage.getItem(key));
      if (old) {
        localStorage.setItem(STORAGE_KEY, old);
        return old;
      }
    }
  } catch {
    // Private windows may refuse storage.
  }
  return null;
}

export function browserLang(languages: readonly string[] = defaultLanguages()): Lang {
  for (const tag of languages) {
    const lower = (tag ?? '').toLowerCase();
    if (lower.startsWith('zh')) return 'zh';
    if (lower.startsWith('en')) return 'en';
  }
  return 'en';
}

function defaultLanguages(): readonly string[] {
  if (typeof navigator === 'undefined') return [];
  return navigator.languages ?? [navigator.language];
}

let current: Lang | null = null;
const listeners = new Set<() => void>();

export function getLang(): Lang {
  if (current === null) current = readStored() ?? browserLang();
  return current;
}

export function setLang(lang: Lang): void {
  if (lang === getLang()) return;
  current = lang;
  try {
    localStorage.setItem(STORAGE_KEY, lang);
  } catch {
    // Private windows may refuse storage; the choice then lasts for this visit.
  }
  for (const listener of listeners) listener();
}

export function onLangChange(listener: () => void): void {
  listeners.add(listener);
}

/** Fills `{name}` placeholders. Unknown names are left as they are. */
export function fill(template: string, vars?: Vars): string {
  if (!vars) return template;
  return template.replace(/\{(\w+)\}/g, (whole, name: string) => (name in vars ? String(vars[name]) : whole));
}

/** Drops the wrap marks, for screen readers, attributes and anywhere a plain string is needed. */
export function plain(text: string): string {
  return text.split('|').join('');
}

/**
 * Puts a string with wrap marks on screen. Each run between marks becomes an
 * unbreakable chunk, so Chinese text wraps between phrases rather than inside them.
 */
export function writePhrases(element: Element, text: string): void {
  const chunks = text.split('|');
  if (chunks.length === 1) {
    element.textContent = chunks[0];
    return;
  }
  element.textContent = '';
  for (const chunk of chunks) {
    const span = document.createElement('span');
    span.className = 'phrase';
    span.textContent = chunk;
    element.append(span);
  }
}

/**
 * A game's strings. English is complete; a Chinese string that is missing
 * falls back to English rather than showing a key.
 */
export function createStrings<Key extends string>(tables: { en: Record<Key, string>; zh: Record<Key, string> }) {
  /** The raw string, wrap marks included. */
  const raw = (key: Key, vars?: Vars): string => fill(tables[getLang()][key] ?? tables.en[key] ?? key, vars);
  return {
    raw,
    /** A plain string for labels read by screen readers and for attributes. */
    say: (key: Key, vars?: Vars): string => plain(raw(key, vars)),
    /** Puts a string on screen, wrapping only between phrases. */
    setText: (element: Element, key: Key, vars?: Vars): void => writePhrases(element, raw(key, vars)),
    has: (key: string): key is Key => key in tables.en,
  };
}
