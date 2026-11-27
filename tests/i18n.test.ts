import { test, done, assert } from './_t';
import { STRINGS } from '../src/i18n/strings';
import { t, pickLang } from '../src/i18n';
import { LANGS } from '../src/i18n/langs';
import { EXTRA } from '../src/i18n/locales';

// Latin words allowed inside Russian strings.
const ALLOW = new Set(['Pinodi', 'Pro', 'iPhone', 'Upgrade', 'JPEG', 'PNG', 'HEIC', 'MP4', 'MOV', 'PDF', 'Apple', 'Google', 'iCloud', 'Word', 'ID', 'v', 'b']);

test('every key has ru and en text', () => {
  for (const [k, v] of Object.entries(STRINGS)) {
    assert.ok(v.ru && v.ru.trim(), `ru missing: ${k}`);
    assert.ok(v.en && v.en.trim(), `en missing: ${k}`);
  }
});
test('no English leaks into Russian', () => {
  for (const [k, v] of Object.entries(STRINGS)) {
    const words = v.ru.replace(/\{[a-z]+\}/gi, '').match(/[A-Za-z][A-Za-z0-9.]*/g) || [];
    for (const w of words) assert.ok(ALLOW.has(w.replace(/\.$/, '')), `Latin word "${w}" in ru:${k}`);
  }
});
test('placeholders match between languages', () => {
  for (const [k, v] of Object.entries(STRINGS)) {
    const ph = (s: string) => (s.match(/\{[a-z]+\}/gi) || []).sort().join(',');
    assert.equal(ph(v.ru), ph(v.en), `placeholders differ in ${k}`);
  }
});
test('t fills placeholders', () => {
  assert.equal(t('addedN', { n: 3 }, 'ru'), 'Добавлено задач: 3');
  assert.equal(t('openingN', { i: 1, n: 2 }, 'en'), 'Opening files: 1 of 2');
});
test('language pick', () => {
  assert.equal(pickLang('ru-RU'), 'ru');
  assert.equal(pickLang('kk'), 'ru');
  assert.equal(pickLang('de'), 'de');
  assert.equal(pickLang('pt', 'pt-PT'), 'pt');
  assert.equal(pickLang('zh', 'zh-Hans-CN'), 'zh-Hans');
  assert.equal(pickLang('zh', 'zh-Hant-TW'), 'zh-Hant');
  assert.equal(pickLang('zh', 'zh-HK'), 'zh-Hant');
  assert.equal(pickLang('ar'), 'en');
  assert.equal(pickLang('nl'), 'en');
  assert.equal(pickLang(undefined), 'en');
});
test('12 languages: English first, every string translated', () => {
  assert.equal(LANGS.length, 12);
  assert.equal(LANGS[0], 'en');
  const keys = Object.keys(STRINGS) as (keyof typeof STRINGS)[];
  const ph = (s: string) => (s.match(/\{[a-z]+\}/gi) || []).sort().join(',');
  for (const l of LANGS) {
    if (l === 'en' || l === 'ru') continue;
    const d = EXTRA[l];
    assert.ok(d, `no dictionary for ${l}`);
    for (const k of keys) {
      assert.ok(d![k] && d![k].trim(), `${l} missing ${k}`);
      assert.equal(ph(d![k]), ph(STRINGS[k].en), `${l}: placeholders differ in ${k}`);
    }
    assert.equal(d!.upgradeNow, 'Upgrade', `${l}: Upgrade must stay English`);
    assert.equal(d!.proName, 'Pinodi Pro');
    // Real translation, not English copied over.
    assert.notEqual(d!.addTask, STRINGS.addTask.en, `${l}: addTask untranslated`);
    assert.notEqual(d!.taskDone, STRINGS.taskDone.en, `${l}: taskDone untranslated`);
  }
});
test('no emoji in any language', () => {
  const emoji = /[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}\u{2B50}]/u;
  for (const l of LANGS) for (const k of Object.keys(STRINGS) as (keyof typeof STRINGS)[]) {
    assert.ok(!emoji.test(t(k, {}, l)), `${l}:${k} has an emoji`);
  }
});
test('t uses the language and falls back to English', () => {
  assert.equal(t('addTask', {}, 'de'), 'Aufgabe hinzufügen');
  assert.equal(t('addTask', {}, 'ja'), 'タスクを追加');
  assert.equal(t('addTask', {}, 'zh-Hant'), '新增任務');
  assert.equal(t('addedN', { n: 4 }, 'es'), 'Tareas añadidas: 4');
});
done('i18n');
