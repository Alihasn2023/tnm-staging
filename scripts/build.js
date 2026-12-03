// يبني نسخة مستقلة: ملف HTML واحد فيه الخطوط والأنماط والسكربتات، بدون أي طلب خارجي.
// الناتج في dist/ وجاهز لـ GitHub Pages، وdist/tnm-staging.html هو الملف الذي يُرسل للأطباء مباشرة.
'use strict';
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const r = (p) => fs.readFileSync(path.join(root, p), 'utf8');
const { version } = JSON.parse(r('package.json'));
const out = path.join(root, 'dist');

const fonts = r('fonts/fonts.css').replace(/url\(([^)]+\.woff2)\)/g, (_, f) =>
  `url(data:font/woff2;base64,${fs.readFileSync(path.join(root, 'fonts', f)).toString('base64')})`);

// استبدال آمن: الدالة تمنع تفسير $ داخل المحتوى
const put = (html, tag, body) => html.replace(tag, () => body);
let html = r('src/index.html');
html = put(html, '<link rel="stylesheet" href="../fonts/fonts.css">', `<style>\n${fonts}</style>`);
html = put(html, '<link rel="stylesheet" href="style.css">', `<style>\n${r('src/style.css')}</style>`);
html = put(html, '<script src="staging.js"></script>', `<script>\n${r('src/staging.js')}</script>`);
html = put(html, '<script src="app.js"></script>', `<script>\n${r('src/app.js')}</script>`);
html = html.replace(/__VERSION__/g, version);
if (/https?:\/\/(?!www\.w3\.org)/.test(html.replace(/<li>.*?<\/li>/g, ''))) throw new Error('external URL found in build');

fs.rmSync(out, { recursive: true, force: true });
fs.mkdirSync(out);
fs.writeFileSync(path.join(out, 'index.html'), html);
fs.writeFileSync(path.join(out, 'tnm-staging.html'), html);
for (const f of fs.readdirSync(path.join(root, 'public'))) {
  let data = fs.readFileSync(path.join(root, 'public', f));
  if (f === 'sw.js') data = data.toString().replace(/__VERSION__/g, version);
  fs.writeFileSync(path.join(out, f), data);
}
console.log(`built v${version} → dist/ (${Math.round(html.length / 1024)} KB)`);
