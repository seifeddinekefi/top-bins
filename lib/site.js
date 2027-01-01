'use strict';
/* Serves ./public so it loads quickly on slow connections:
   - every file is read once, compressed once (brotli or gzip) and kept in memory
   - index.html is filled in with its text on the server, in English and Arabic, so people can read
     it before any script has arrived
   - the styles are inside the page, and the other files are linked as name?v=<content hash>, so a browser downloads each version only once
   - /sw.js keeps the last version on the phone, for repeat visits and for playing with no signal
   Restart the server to pick up changes made to files in ./public. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const zlib = require('zlib');
const crypto = require('crypto');
const { promisify } = require('util');
const { GUIDES, guidePage, privacyPage, lostPage, languageLinks, pathOf, HOME } = require('./guides.js');

const brotli = promisify(zlib.brotliCompress), gzip = promisify(zlib.gzip);
const MIME = {
  '.html': 'text/html; charset=utf-8', '.css': 'text/css; charset=utf-8', '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8', '.webmanifest': 'application/manifest+json', '.svg': 'image/svg+xml',
  '.txt': 'text/plain; charset=utf-8', '.xml': 'application/xml; charset=utf-8', '.png': 'image/png', '.ico': 'image/x-icon', '.webp': 'image/webp', '.woff2': 'font/woff2'
};
const TEXT = new Set(['.html', '.css', '.js', '.json', '.webmanifest', '.svg', '.txt', '.xml']);
const hashOf = data => crypto.createHash('sha256').update(data).digest('hex').slice(0, 10);

function readTree(dir, base, out){
  fs.readdirSync(dir, { withFileTypes: true }).forEach(d => {
    const url = base + '/' + d.name;
    if (d.isDirectory()) readTree(path.join(dir, d.name), url, out);
    else out.set(url, fs.readFileSync(path.join(dir, d.name)));
  });
  return out;
}

/* The interface texts, straight from the browser's own dictionary file. */
function loadStrings(source){
  const window = {};
  vm.runInNewContext(String(source), { window, console });
  return window.TB_I18N.STR;
}

const attr = s => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;');
function fillPage(html, STR, lang){
  const say = key => (STR[key] ? STR[key][lang === 'ar' ? 1 : 0] : '');
  return html
    .replace('<html lang="en" dir="ltr">', `<html lang="${lang}" dir="${lang === 'ar' ? 'rtl' : 'ltr'}">`)
    .replace(/(<(\w+)[^>]*\sdata-i18n="([^"]+)"[^>]*>)[^<]*(<\/\2>)/g, (m, open, tag, key, close) => open + say(key) + close)
    .replace(/<[^>]*\sdata-i18n-ph="([^"]+)"[^>]*>/g, (m, key) => m.replace(/>$/, ` placeholder="${attr(say(key))}">`))
    .replace(/__PAGE__/g, HOME[lang])
    .replace(/__TITLE__/g, attr(say('app.title')))
    .replace(/__DESC__/g, attr(say('app.desc')))
    .replace(/href="\/([\w-]+)" data-guide/g, (m, slug) => `href="${pathOf(slug, lang)}" data-guide`);
}

function createSite(dir, origin){
  const files = readTree(dir, '', new Map());
  const entries = new Map();
  const add = (url, body, ext) => {
    const data = Buffer.isBuffer(body) ? body : Buffer.from(body);
    entries.set(url, { data, type: MIME[ext] || 'application/octet-stream', text: TEXT.has(ext), hash: hashOf(data), packed: {} });
  };
  const link = url => `${url}?v=${entries.get('/' + url).hash}`;
  /* Fonts and pictures first, then the files that mention them. */
  const linkIn = body => String(body).replace(/\b(?:fonts|icons)\/[\w.-]+\.(?:woff2|png|svg)\b/g, link);
  files.forEach((body, url) => {
    const ext = path.extname(url);
    if (url !== '/index.html' && url !== '/sw.js' && ext !== '.css' && ext !== '.webmanifest') add(url, body, ext);
  });
  files.forEach((body, url) => { const ext = path.extname(url); if (ext === '.css' || ext === '.webmanifest') add(url, linkIn(body), ext); });

  /* The styles travel inside the page, so the first screen needs only one download. */
  const page = linkIn(files.get('/index.html'))
    .replace(/<link rel="stylesheet" href="([\w-]+\.css)">/g, (m, url) => `<style>${entries.get('/' + url).data}</style>`)
    .replace(/(src|href)="((?:js\/)?[\w-]+\.(?:js|css|webmanifest))"/g, (m, a, url) => `${a}="${link(url)}"`)
    .replace('<!-- languages -->', languageLinks(origin || '', l => HOME[l]))
    .replace(/__ORIGIN__/g, origin || '');
  const asset = url => (entries.has(url) ? `${url}?v=${entries.get(url).hash}` : '');
  const LANGS = ['en', 'ar'], guides = new Set(), moved = new Map();
  GUIDES.forEach(g => LANGS.forEach(lang => {
    const url = pathOf(g.slug, lang);
    guides.add(url);
    if (g.was) moved.set(pathOf(g.was, lang), url);
    add(url, guidePage(g, lang, origin || '', asset), '.html');
  }));
  LANGS.forEach(lang => {
    guides.add(pathOf('privacy', lang));
    add(pathOf('privacy', lang), privacyPage(lang, origin || '', asset), '.html');
    add('/lost.' + lang, lostPage(lang, asset), '.html');
  });
  /* What search engines ask for: which pages exist, and where. Needs the site's public address. */
  if (origin){
    add('/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${origin}/sitemap.xml\n`, '.txt');
    add('/sitemap.xml', `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${
      [HOME.en, HOME.ar, ...guides].map(p => `  <url><loc>${origin}${p}</loc></url>\n`).join('')}</urlset>\n`, '.xml');
  }
  const STR = loadStrings(files.get('/js/i18n.js'));
  LANGS.forEach(lang => add('/index.' + lang, fillPage(page, STR, lang), '.html'));

  /* Each file once: the browser refuses to save a list that names a file twice. */
  const shell = ['./'].concat((page.replace(/<link id="[\w-]+-file"[^>]*>/g, '').match(/(?:src|href)="[^"]+\?v=\w+"/g) || []).map(s => s.replace(/^\w+="|"$/g, '')).filter((s, i, all) => all.indexOf(s) === i));
  add('/sw.js', String(files.get('/sw.js')).replace('__SHELL__', JSON.stringify(shell))
    .replace('__VERSION__', hashOf([...entries.values()].map(e => e.hash).join())), '.js');

  function pageLang(req){
    const saved = /(?:^|;\s*)rk_lang=(ar|en)\b/.exec(req.headers.cookie || '');
    if (saved) return saved[1];
    return /^\s*ar\b/i.test(req.headers['accept-language'] || '') ? 'ar' : 'en';
  }
  function pack(entry, how){
    if (!entry.packed[how]){
      entry.packed[how] = how === 'br'
        ? brotli(entry.data, { params: { [zlib.constants.BROTLI_PARAM_QUALITY]: 9, [zlib.constants.BROTLI_PARAM_SIZE_HINT]: entry.data.length } })
        : gzip(entry.data, { level: 9 });
    }
    return entry.packed[how];
  }

  /* Answers the request, or returns false when there is no such file. */
  function serve(req, res, pathname, version){
    if (moved.has(pathname)){                         // a game with a new name: old links still arrive
      const q = req.url.indexOf('?');
      res.writeHead(301, { Location: moved.get(pathname) + (q < 0 ? '' : req.url.slice(q)), 'Content-Length': 0, 'Cache-Control': 'public, max-age=86400' });
      res.end();
      return true;
    }
    const isPage = pathname === '/' || pathname === '/index.html' || pathname === HOME.ar;      // /ar is always Arabic, for search engines and links
    const entry = entries.get(isPage ? '/index.' + (pathname === HOME.ar ? 'ar' : pageLang(req)) : pathname);
    if (!entry || (!isPage && /^\/(?:index|lost)\./.test(pathname))) return false;
    const accepts = String(req.headers['accept-encoding'] || '');
    const how = !entry.text ? null : /\bbr\b/.test(accepts) ? 'br' : /\bgzip\b/.test(accepts) ? 'gzip' : null;
    const etag = `"${entry.hash}${how ? '-' + how : ''}"`;
    const headers = {
      'Content-Type': entry.type,
      'Cache-Control': version && version === entry.hash ? 'public, max-age=31536000, immutable' : 'no-cache',
      'X-Content-Type-Options': 'nosniff',
      ETag: etag
    };
    const vary = [entry.text && 'Accept-Encoding', isPage && pathname !== HOME.ar && 'Accept-Language, Cookie'].filter(Boolean).join(', ');
    if (vary) headers.Vary = vary;
    if (String(req.headers['if-none-match'] || '').replace(/W\//g, '').split(/\s*,\s*/).includes(etag)){ res.writeHead(304, headers); res.end(); return true; }
    const reply = (body, enc) => {
      if (enc) headers['Content-Encoding'] = enc;
      headers['Content-Length'] = body.length;
      res.writeHead(200, headers);
      res.end(req.method === 'HEAD' ? undefined : body);
    };
    if (!how) reply(entry.data);
    else pack(entry, how).then(body => reply(body, how), () => reply(entry.data));
    return true;
  }
  /* No such address: a real page for people, one line for everything else. */
  serve.lost = (req, res) => {
    const page = /\btext\/html\b/.test(req.headers.accept || '');
    const body = page ? entries.get('/lost.' + pageLang(req)).data : Buffer.from('Not found');
    res.writeHead(404, { 'Content-Type': MIME[page ? '.html' : '.txt'], 'Content-Length': body.length, 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff' });
    res.end(req.method === 'HEAD' ? undefined : body);
  };
  return serve;
}

module.exports = { createSite };
