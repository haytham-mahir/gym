// Checks the helpers that keep other people's data from injecting HTML or CSS.
import fs from 'fs';
import vm from 'vm';
import assert from 'assert/strict';
const html = fs.readFileSync(new URL('../index.html', import.meta.url), 'utf8');
const grab = name => { const i = html.indexOf('function ' + name + '('); let d = 0, j = html.indexOf('{', i); for (; j < html.length; j++) { if (html[j] === '{') d++; else if (html[j] === '}' && --d === 0) break; } return html.slice(i, j + 1); };
const ctx = {}; vm.createContext(ctx);
vm.runInContext(grab('esc') + '\n' + grab('safeAv'), ctx);
let n = 0; const ok = (name, fn) => { fn(); n++; console.log('ok -', name); };
ok('real profile pictures pass', () => {
  assert.ok(ctx.safeAv('data:image/webp;base64,UklGRiQAAABXRUJQ'));
  assert.ok(ctx.safeAv('data:image/jpeg;base64,/9j/4AAQSkZJRg=='));
});
ok('crafted pictures are dropped', () => {
  for (const bad of ["x') ;background:url(https://evil.example/t.gif", 'https://evil.example/a.png', 'javascript:alert(1)',
    "data:image/png;base64,AAA');color:red", 'data:image/svg+xml;base64,PHN2Zz4=', '', null, undefined])
    assert.equal(ctx.safeAv(bad), '');
});
ok('text is escaped for HTML and attributes', () => {
  assert.equal(ctx.esc(`<img src=x onerror="a('b')">&`), '&lt;img src=x onerror=&quot;a(&#39;b&#39;)&quot;&gt;&amp;');
});
console.log(`\n${n} tests passed`);
