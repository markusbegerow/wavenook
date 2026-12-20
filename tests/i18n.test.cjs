const {test} = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const {messages, selectLanguage, createTranslator} = require('../extension/i18n.js');

test('the first supported Chrome preference wins, including regional variants', () => {
  assert.equal(selectLanguage(['es-MX', 'de-DE', 'en-US']), 'es');
  assert.equal(selectLanguage(['fr-CA', 'de-AT', 'en-GB']), 'de');
  assert.equal(selectLanguage(['EN-gb', 'es-ES']), 'en');
  assert.equal(selectLanguage(['fr', 'it']), 'en');
  assert.equal(selectLanguage([]), 'en');
});

test('all catalog entries and HTML markers have matching translations and placeholders', () => {
  const placeholders = message => [...message.matchAll(/\{\d+\}/g)].map(match => match[0]).sort();
  for (const [key, translations] of Object.entries(messages)) {
    assert.deepEqual(Object.keys(translations).sort(), ['de', 'en', 'es'], key);
    for (const message of Object.values(translations)) {
      assert.ok(message.trim(), key);
      assert.deepEqual(placeholders(message), placeholders(translations.en), key);
    }
  }
  for (const page of ['popup.html', 'player.html', 'backup.html']) {
    const html = fs.readFileSync(require.resolve('../extension/' + page), 'utf8');
    for (const [, key] of html.matchAll(/\bdata-i18n(?:-[a-z-]+)?="([^"]+)"/g)) {
      assert.ok(Object.hasOwn(messages, key), page + ' ' + key);
    }
  }
});

test('translations format counts and preserve literal characters in user names', () => {
  const t = createTranslator('es');
  assert.equal(t('queueSingle', 1), 'Cola · 1 pista');
  assert.equal(t('queueMultiple', 2), 'Cola · 2 pistas');
  assert.equal(t('renameItem', '<A> $& {0}'), 'Cambiar nombre: <A> $& {0}');
  assert.equal(t('toString'), '');
});

test('Chrome manifest metadata is available in English, German and Spanish', () => {
  const manifest = JSON.parse(fs.readFileSync(require.resolve('../extension/manifest.json'), 'utf8'));
  assert.equal(manifest.default_locale, 'en');
  const keys = [manifest.description, manifest.action.default_title].map(value => {
    const match = /^__MSG_([a-zA-Z0-9_]+)__$/.exec(value);
    assert.ok(match, value);
    return match[1];
  });
  const seen = new Set();
  for (const language of ['en', 'de', 'es']) {
    const catalog = JSON.parse(fs.readFileSync(require.resolve('../extension/_locales/' + language + '/messages.json'), 'utf8'));
    for (const key of keys) assert.ok(catalog[key].message.trim(), language + ': ' + key);
    assert.ok(catalog[keys[0]].message.length <= 132);
    seen.add(catalog[keys[0]].message);
  }
  assert.equal(seen.size, 3);
});
