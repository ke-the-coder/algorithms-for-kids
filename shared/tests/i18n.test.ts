import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

/** A stand-in for localStorage, so the tests can see what was saved. */
function fakeStorage(start: Record<string, string> = {}) {
  const data = new Map(Object.entries(start));
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  };
}

async function freshI18n(stored: Record<string, string>, languages: string[] = ['en-GB']) {
  vi.resetModules();
  const storage = fakeStorage(stored);
  vi.stubGlobal('localStorage', storage);
  vi.stubGlobal('navigator', { languages, language: languages[0] });
  const module = await import('../i18n');
  return { ...module, storage };
}

describe('the language setting', () => {
  beforeEach(() => vi.unstubAllGlobals());
  afterEach(() => vi.unstubAllGlobals());

  it('follows the browser on a first visit', async () => {
    expect((await freshI18n({}, ['zh-CN', 'en'])).getLang()).toBe('zh');
    expect((await freshI18n({}, ['fr-FR', 'en-US'])).getLang()).toBe('en');
    expect((await freshI18n({}, ['fr-FR'])).getLang()).toBe('en');
  });

  it('is shared by every game, under one name', async () => {
    const { setLang, storage } = await freshI18n({});
    setLang('zh');
    expect(storage.data.get('algorithms-for-kids.lang')).toBe('zh');
  });

  it('keeps a choice River Crossing saved under its old name, and moves it', async () => {
    const { getLang, storage } = await freshI18n({ 'river-crossing.lang': 'zh' }, ['en']);
    expect(getLang()).toBe('zh');
    expect(storage.data.get('algorithms-for-kids.lang')).toBe('zh');
  });

  it('prefers the shared choice over the old one', async () => {
    const { getLang } = await freshI18n({ 'algorithms-for-kids.lang': 'en', 'river-crossing.lang': 'zh' });
    expect(getLang()).toBe('en');
  });

  it('tells listeners when it changes, and only then', async () => {
    const { setLang, onLangChange } = await freshI18n({ 'algorithms-for-kids.lang': 'en' });
    let heard = 0;
    onLangChange(() => (heard += 1));
    setLang('en');
    setLang('zh');
    expect(heard).toBe(1);
  });
});

describe('strings', () => {
  it('fill placeholders and leave unknown ones alone', async () => {
    const { fill } = await freshI18n({});
    expect(fill('{n} left for {who}', { n: 3, who: 'Beep' })).toBe('3 left for Beep');
    expect(fill('{n} and {m}', { n: 1 })).toBe('1 and {m}');
  });

  it('drop wrap marks when a plain string is wanted', async () => {
    const { createStrings, setLang } = await freshI18n({ 'algorithms-for-kids.lang': 'en' });
    const strings = createStrings({ en: { hi: 'Hello {name}' }, zh: { hi: '你好，|{name}' } });
    expect(strings.say('hi', { name: 'Beep' })).toBe('Hello Beep');
    setLang('zh');
    expect(strings.say('hi', { name: '哔哔' })).toBe('你好，哔哔');
    expect(strings.raw('hi', { name: '哔哔' })).toBe('你好，|哔哔');
  });
});
