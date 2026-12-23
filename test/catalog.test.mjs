import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('../', import.meta.url));

function fixture(t) {
  const cwd = mkdtempSync(join(tmpdir(), 'htw-catalog-'));
  t.after(() => rmSync(cwd, { recursive: true, force: true }));
  // Keep the fixture stable once the real 004 and later releases ship.
  for (const dir of ['public', 'products/_template', 'products/001', 'products/002', 'products/003']) {
    cpSync(join(root, dir), join(cwd, dir), { recursive: true });
  }
  const folder = join(cwd, 'products/004');
  mkdirSync(folder);
  for (const image of ['banner', 'mobile', 'flat', 'back', 'detail']) {
    copyFileSync(join(cwd, 'products/003', image + '.webp'), join(folder, image + '.webp'));
  }
  const json = join(folder, 'product.json');
  writeFileSync(json, JSON.stringify({ name: 'Fourth', claim: '第 4 件。' }));

  function run() {
    const result = spawnSync(process.execPath, [join(root, 'scripts/build.mjs')], { cwd, encoding: 'utf8' });
    if (result.error) throw result.error;
    return result;
  }
  function build() {
    const result = run();
    assert.equal(result.status, 0, result.stderr);
    const html = readFileSync(join(cwd, 'dist/index.html'), 'utf8');
    const data = html.match(/<script id="catalog" type="application\/json">([\s\S]*?)<\/script>/);
    assert.ok(data, 'Missing embedded product catalog');
    return { html, products: JSON.parse(data[1]) };
  }
  return { cwd, folder, json, build, run };
}

test('one product folder adds both homepage links and a detail record, then removes cleanly', t => {
  const { build, cwd, folder } = fixture(t);
  const { html, products } = build();
  assert.deepEqual(products.map(p => p.number), ['004', '003', '002', '001']);
  assert.deepEqual(products.map(p => p.slug), ['004', 'implicit', 'afterimage', 'hackthewhat']);
  assert.equal(products[0].next, 'implicit');
  assert.equal(products[0].story, '第 4 件。');
  assert.equal(products[0].images.front, '/images/htw-front.webp');
  assert.equal(products[0].images.banner, '/products/004/banner.webp');
  const links = Array.from(html.matchAll(/href="#(004|implicit|afterimage|hackthewhat)"/g), m => m[1]);
  const order = products.map(p => p.slug);
  assert.deepEqual(links, [...order, ...order]);
  const frames = html.match(/<article\b[\s\S]*?<\/article>/g);
  assert.equal(frames.filter(frame => frame.includes('data-experiment')).length, 1);
  assert.match(frames[2], /data-experiment/);
  const output = join(cwd, 'dist/products/004');
  assert.ok(existsSync(join(output, 'banner.webp')));
  assert.ok(!existsSync(join(output, 'product.json')));
  rmSync(folder, { recursive: true });
  const rebuilt = build();
  assert.deepEqual(rebuilt.products.map(p => p.number), ['003', '002', '001']);
  assert.doesNotMatch(rebuilt.html, /href="#004"/);
  assert.ok(!existsSync(output));
});

test('custom front and product text survive HTML and embedded JSON safely', t => {
  const { build, folder, json } = fixture(t);
  copyFileSync(join(folder, 'back.webp'), join(folder, 'front.webp'));
  const name = 'A&B "</script><img src=x>"';
  writeFileSync(json, JSON.stringify({ name, claim: '试试 <b>这个</b>。' }));
  const { html, products } = build();
  assert.equal(products[0].images.front, '/products/004/front.webp');
  assert.equal(products[0].images.chest, undefined);
  assert.equal(products[0].name, name);
  assert.match(html, /A&amp;B/);
  assert.match(html, /&lt;b&gt;这个&lt;\/b&gt;/);
  assert.doesNotMatch(html, /<\/script><img src=x>|<b>这个<\/b>/);
});

test('newest number wins across gaps, optional photos work and draft folders stay private', t => {
  const { build, cwd, folder } = fixture(t);
  const tenth = join(cwd, 'products/010');
  cpSync(folder, tenth, { recursive: true });
  writeFileSync(join(tenth, 'product.json'), JSON.stringify({ name: 'Ten', claim: '第十件。' }));
  copyFileSync(join(cwd, 'public/htw.png'), join(tenth, 'fit.png'));
  cpSync(tenth, join(cwd, 'products/_011'), { recursive: true });
  const { products, html } = build();
  assert.deepEqual(products.map(p => p.number), ['010', '004', '003', '002', '001']);
  assert.equal(products[0].next, '004');
  assert.equal(products[0].images.fit, '/products/010/fit.png');
  assert.ok(existsSync(join(cwd, 'dist/products/010/fit.png')));
  assert.doesNotMatch(html, /_011/);
  assert.ok(!existsSync(join(cwd, 'dist/products/_011')));
});

for (const [label, error, change] of [
  ['missing image', /flat\.webp/, ({ folder }) => rmSync(join(folder, 'flat.webp'))],
  ['empty image', /back\.webp/, ({ folder }) => writeFileSync(join(folder, 'back.webp'), '')],
  ['duplicate image', /banner/, ({ folder }) => copyFileSync(join(root, 'public/htw.png'), join(folder, 'banner.png'))],
  ['invalid JSON', /004\/product\.json/, ({ json }) => writeFileSync(json, '{')],
  ['missing claim', /claim/, ({ json }) => writeFileSync(json, JSON.stringify({ name: 'Fourth' }))],
  ['duplicate slug', /implicit/, ({ json }) => writeFileSync(json, JSON.stringify({ slug: 'implicit', name: 'Fourth', claim: 'x' }))],
]) {
  test('build rejects ' + label, t => {
    const files = fixture(t);
    change(files);
    const result = files.run();
    assert.notEqual(result.status, 0);
    assert.match(result.stderr, error);
  });
}
