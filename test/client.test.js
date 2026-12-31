'use strict';

const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');

/**
 * The page's pure logic, lifted out of public/app.js the way reviewer tests
 * its client code: the page has no module system, and these functions touch
 * nothing but their arguments -- and MarginsLinks, which is given to them.
 */

const APP_JS = fs.readFileSync(path.join(__dirname, '..', 'public', 'app.js'), 'utf-8');
const context = vm.createContext({ MarginsLinks: require('../lib/links') });

for (const name of ['encodePath', 'hrefFor', 'rawUrl', 'parseRoute', 'initialFile', 'fuzzyScore', 'rankFiles', 'shortcutFor', 'uniqueSlug', 'clampPanelWidth', 'splitFrontMatter', 'highlightMatch', 'parseCalloutMarker', 'removeCalloutMarker']) {
  const match = APP_JS.match(new RegExp(`function ${name}\\([^)]*\\) \\{[\\s\\S]*?\\n\\}`));
  if (!match) throw new Error(`Could not find ${name} in app.js`);
  vm.runInContext(match[0], context);
}
const fn = name => vm.runInContext(name, context);
// Values made in the vm carry its own prototypes; compare them as plain data.
const plain = value => JSON.parse(JSON.stringify(value));

test('an address names a file and a heading, with spaces and all', () => {
  const hrefFor = fn('hrefFor');
  const parseRoute = fn('parseRoute');
  const href = hrefFor('my notes/a b.md', 'the setup');
  assert.equal(href, '#/my%20notes/a%20b.md#the%20setup');
  assert.deepEqual(plain(parseRoute(href)), { path: 'my notes/a b.md', fragment: 'the setup' });
  assert.deepEqual(plain(parseRoute('#/docs')), { path: 'docs', fragment: null });
  assert.deepEqual(plain(parseRoute('#/')), { path: '', fragment: null }, 'the root');
  assert.deepEqual(plain(parseRoute('')), { path: null, fragment: null }, 'no address at all');
});

test('a folder reopens its last file only while that file is still listed', () => {
  const initialFile = fn('initialFile');
  const route = fn('parseRoute')('');
  const paths = ['README.md', 'my notes/章节 #1.md'];
  assert.equal(initialFile(route, paths[1], paths, 'README.md'), paths[1]);
  assert.equal(initialFile(route, paths[1], paths, null), paths[1]);
  assert.equal(initialFile(route, null, paths, 'README.md'), 'README.md');
  assert.equal(initialFile(route, 'deleted.md', paths, 'README.md'), 'README.md');
  assert.equal(initialFile(route, 'deleted.md', paths, null), null);
});

test('explicit addresses never redirect to the remembered file or the README', () => {
  const initialFile = fn('initialFile');
  for (const hash of ['#/other.md#heading', '#/missing.md', '#/notes', '#/']) {
    assert.equal(initialFile(fn('parseRoute')(hash), 'last.md', ['last.md'], 'README.md'), null);
  }
});

test('a path segment with a # or ? in its name survives the round trip', () => {
  const route = fn('parseRoute')(fn('hrefFor')('C# notes/what?.md'));
  assert.equal(route.path, 'C# notes/what?.md');
});

test('images are fetched from /raw with every segment encoded', () => {
  assert.equal(fn('rawUrl')('assets/a b#1.png'), 'raw/assets/a%20b%231.png');
});

test('front matter is split off the body, and a --- further down is left alone', () => {
  const splitFrontMatter = fn('splitFrontMatter');
  const split = plain(splitFrontMatter('---\ntitle: Weekly review\ntags: [work, review]\n---\n\n# Weekly review\n'));
  assert.equal(split.frontMatter, 'title: Weekly review\ntags: [work, review]\n', 'the block is kept, not dropped');
  assert.equal(split.body, '\n# Weekly review\n', 'the heading is the body');
  assert.deepEqual(plain(splitFrontMatter('---\n---\n\nBody\n')), { frontMatter: '', body: '\nBody\n' }, 'an empty block is still front matter');
  assert.deepEqual(plain(splitFrontMatter('Intro\n\n---\n\nAfter break\n')), { frontMatter: null, body: 'Intro\n\n---\n\nAfter break\n' }, 'a thematic break lower down is not front matter');
  assert.deepEqual(plain(splitFrontMatter('# Just a heading\n')), { frontMatter: null, body: '# Just a heading\n' }, 'a file with no front matter is unchanged');
  assert.deepEqual(plain(splitFrontMatter('---\ntitle: x\nBody\n')), { frontMatter: null, body: '---\ntitle: x\nBody\n' }, 'no closing line means no front matter');
  // YAML document end `...` is a valid closer (Jekyll / Pandoc)
  const pandoc = plain(splitFrontMatter('---\ntitle: Pandoc style\n...\n\n# Body\n'));
  assert.equal(pandoc.frontMatter, 'title: Pandoc style\n', 'closing with ... is front matter');
  assert.equal(pandoc.body, '\n# Body\n');
  // CRLF line endings (issue rule)
  const crlf = plain(splitFrontMatter('---\r\ntitle: CRLF note\r\n---\r\n\r\n# Heading\r\n'));
  assert.equal(crlf.frontMatter, 'title: CRLF note\r\n', 'CRLF front matter is recognised');
  assert.equal(crlf.body, '\r\n# Heading\r\n');
});

test('callout markers accept GitHub and Obsidian forms without catching ordinary bracket quotes', () => {
  const parse = fn('parseCalloutMarker');
  assert.deepEqual(plain(parse('[!NOTE]\nUseful information')), { type: 'note', title: 'Note', fold: null });
  assert.deepEqual(plain(parse('[!note] Custom title\nUseful information')), { type: 'note', title: 'Custom title', fold: null });
  assert.deepEqual(plain(parse('[!note]-\nFolded')), { type: 'note', title: 'Note', fold: '-' });
  assert.equal(parse('[ordinary] quote'), null);
});

test('removing a callout marker preserves body text and inline link nodes', () => {
  const marker = { nodeType: 3, textContent: '[!NOTE]\nRead ' };
  const link = { nodeType: 1, tagName: 'A', textContent: 'the guide' };
  const paragraph = mockParagraph([marker, link]);

  fn('removeCalloutMarker')(paragraph);

  assert.equal(marker.textContent, 'Read ');
  assert.deepEqual(paragraph.childNodes, [marker, link]);
  assert.equal(link.tagName, 'A');
  assert.equal(link.textContent, 'the guide');
});

test('removing a callout marker preserves markup inside a custom title', () => {
  const marker = { nodeType: 3, textContent: '[!tip]- Folded ' };
  const strong = { nodeType: 1, tagName: 'STRONG', textContent: 'title' };
  const tail = { nodeType: 3, textContent: ' here\nBody.' };
  const paragraph = mockParagraph([marker, strong, tail]);

  fn('removeCalloutMarker')(paragraph);

  assert.deepEqual(paragraph.childNodes, [tail]);
  assert.equal(tail.textContent, 'Body.');
});

function mockParagraph(children) {
  return {
    childNodes: children.slice(),
    removeChild(node) {
      this.childNodes.splice(this.childNodes.indexOf(node), 1);
    }
  };
}

test('highlight markers match only non-space bounded content', () => {
  const highlightMatch = fn('highlightMatch');
  assert.equal(highlightMatch('==a==')[1], 'a');
  assert.equal(highlightMatch('==**a**==')[1], '**a**');
  assert.equal(highlightMatch('a == b == c'), null);
  assert.equal(highlightMatch('== a=='), null);
  assert.equal(highlightMatch('==a =='), null);
  assert.equal(highlightMatch('==a='), null);
});

test('open-a-file matches letters in order, and prefers what people mean', () => {
  const rankFiles = fn('rankFiles');
  const paths = ['archive/old/setup.md', 'guide/setup.md', 'notes/guest-list.md', 'README.md'];

  assert.equal(fn('fuzzyScore')('xyz', 'README.md'), null, 'every letter must appear');
  assert.deepEqual(plain(rankFiles('gset', paths)), ['guide/setup.md'], 'only a path containing g…s…e…t matches');
  assert.equal(rankFiles('setup', paths)[0], 'guide/setup.md', 'the shorter path wins a tie');
  assert.equal(rankFiles('readme', paths)[0], 'README.md', 'case does not matter');
  assert.equal(rankFiles('', paths).length, paths.length);
});

test('keys are shortcuts only when nothing is being typed', () => {
  const shortcutFor = fn('shortcutFor');
  assert.equal(shortcutFor('e', {}, 'DIV'), 'edit');
  assert.equal(shortcutFor('?', {}, 'DIV'), 'help');
  assert.equal(shortcutFor('[', {}, 'BODY'), 'back');
  for (const tag of ['INPUT', 'TEXTAREA', 'SELECT']) {
    assert.equal(shortcutFor('e', {}, tag), null, `typing e in a ${tag}`);
  }
});

test('the modifier shortcuts work everywhere, including the editor', () => {
  const shortcutFor = fn('shortcutFor');
  assert.equal(shortcutFor('s', { ctrl: true }, 'TEXTAREA'), 'save');
  assert.equal(shortcutFor('s', { meta: true }, 'TEXTAREA'), 'save');
  assert.equal(shortcutFor('p', { ctrl: true }, 'INPUT'), 'quickOpen');
  assert.equal(shortcutFor('F', { meta: true, shift: true }, 'DIV'), 'search');
  assert.equal(shortcutFor('Escape', {}, 'TEXTAREA'), 'escape');
  assert.equal(shortcutFor('p', { ctrl: true, alt: true }, 'DIV'), null, 'not with alt as well');
  assert.equal(shortcutFor('e', { ctrl: true }, 'DIV'), null, 'ctrl+e belongs to the browser');
});

test('headings get anchors that stay unique within a document', () => {
  const uniqueSlug = fn('uniqueSlug');
  const used = new Set();
  assert.equal(uniqueSlug('Notes', used), 'notes');
  assert.equal(uniqueSlug('Notes', used), 'notes-1');
  assert.equal(uniqueSlug('Notes', used), 'notes-2');
  assert.equal(uniqueSlug('!!!', used), 'section', 'a heading of only punctuation still gets one');
});

test('a dragged panel width stays inside what the window can hold', () => {
  const clamp = fn('clampPanelWidth');
  assert.equal(clamp(300, 180, 600), 300);
  assert.equal(clamp(100, 180, 600), 180, 'never narrower than the minimum');
  assert.equal(clamp(900, 180, 600), 600, 'never wider than the window allows');
  assert.equal(clamp(250.6, 180, 600), 251, 'whole pixels');
  assert.equal(clamp('320', 180, 600), 320, 'a width read back from storage is a string');
  // A window narrower than the minimum: the minimum wins, not a negative max.
  assert.equal(clamp(300, 180, 100), 180);
  // A damaged saved value is ignored rather than turned into 0px.
  assert.equal(clamp('wide', 180, 600), null);
  assert.equal(clamp(null, 180, 600), null);
  assert.equal(clamp('', 180, 600), null);
});
