import test from 'node:test';
import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
const read = path => readFile(new URL(path, import.meta.url), 'utf8');
test('Horizon logo uses a self-contained held-thread mark', async () => {
  for (const path of ['../assets/img/icon.svg','../assets/img/logo-mark.svg']) {
    const svg=await read(path);
    assert.match(svg, /<title id="title">Everhold<\/title>/);
    assert.match(svg, /interlocking open paths/);
    assert.match(svg, /stroke="#183b37"/);
    assert.match(svg, /stroke="#17665b"/);
    assert.doesNotMatch(svg.replace('http://www.w3.org/2000/svg',''), /https?:\/\//);
  }
});
test('persistent navigation, honest completion language and offline revision', async () => {
  const [html,css,js,sw,manifest]=await Promise.all(['../index.html','../assets/css/styles.css','../assets/js/app.js','../service-worker.js','../manifest.webmanifest'].map(read));
  assert.match(html, /aria-current="location"/);
  assert.match(html, /tasks completed/);
  assert.match(html, /independent security review pending/i);
  assert.doesNotMatch(css, /\.topnav\s*\{\s*display:none/);
  assert.match(css, /--black:#f5f5ef/);
  assert.match(css, /--accent:#17665b/);
  assert.match(css, /prefers-reduced-motion:reduce/);
  assert.match(css, /@media print/);
  assert.match(js, /updateNavigationLocation/);
  assert.match(sw, /everhold-v26/);
  assert.equal(JSON.parse(manifest).theme_color,'#f5f5ef');
});

test('Horizon light identity and bilingual guide are wired into the application', async()=>{
 const [html,css,js]=await Promise.all(['../index.html','../assets/css/styles.css','../assets/js/app.js'].map(read));
 assert.match(html, /<body class="light">/);assert.match(css,/color-scheme:light/);assert.match(css,/color-scheme:dark/);
 assert.match(html,/id="guide"/);assert.match(html,/href="#guide"/);assert.match(html,/data-i18n="guide7Text"/);
 assert.match(js,/classList.toggle\('light'/);assert.match(css,/\.nav-icon/);assert.match(css,/repeat\(4,minmax\(0,1fr\)\)/);
});

test('Spectrum workspace colors and dimensional wordmark are included',async()=>{const css=await read('../assets/css/styles.css');const html=await read('../index.html');for(const route of ['dashboard','guide','prepare','protect','practice','emergency','data'])assert.ok(css.includes('.topnav a[href="#'+route+'"]'));assert.match(css,/\.brand strong,\.footer-brand strong\{[^}]*text-shadow:/);assert.match(html,/icon\.svg\?v=099/);});
