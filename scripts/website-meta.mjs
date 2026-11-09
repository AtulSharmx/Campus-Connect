/** Regenerate public-site URLs before connecting a confirmed domain. No deployment or DNS edits. */
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = fileURLToPath(new URL('../website/', import.meta.url));
const configPath = path.join(root, 'site-config.js');
let config = fs.readFileSync(configPath, 'utf8');
const configured = config.match(/siteUrl:\s*['"]([^'"]+)['"]/);
const input = process.argv[2] ?? configured?.[1];
let site;
try { site = new URL(input); } catch { throw new Error('Supply the confirmed HTTPS domain, e.g. node scripts/website-meta.mjs https://campusconnets.in/'); }
if (site.protocol !== 'https:' || site.username || site.password || site.port || site.pathname !== '/' || site.search || site.hash) throw new Error('Use an HTTPS site root without credentials, a path, query, fragment or custom port.');
const base = site.origin + '/';
// Every page is a folder with an index.html (/inside/, /download/ ...); 404.html is not a page.
const pages = fs.readdirSync(root, { recursive: true }).map((name) => name.split(path.sep).join('/')).filter((name) => name.endsWith('index.html')).sort();
const pageUrl = (filename) => new URL(filename.replace(/index\.html$/, ''), base).href;
for (const filename of pages) {
  const file = path.join(root, filename);
  let source = fs.readFileSync(file, 'utf8');
  const previous = source.match(/<link rel="canonical" href="([^"]+)"/);
  const previousBase = previous ? new URL(previous[1]).origin + '/' : configured?.[1];
  if (previousBase) source = source.split(previousBase).join(base);
  const canonical = pageUrl(filename);
  source = source.replace(/(<link rel="canonical" href=")[^"]+("\s*\/?\s*>)/, `$1${canonical}$2`);
  source = source.replace(/(<meta property="og:url" content=")[^"]+("\s*\/?\s*>)/, `$1${canonical}$2`);
  fs.writeFileSync(file, source);
}
config = config.replace(/(siteUrl:\s*)['"][^'"]+['"]/, `$1'${base}'`);
fs.writeFileSync(configPath, config);
fs.writeFileSync(path.join(root, 'robots.txt'), `User-agent: *\nAllow: /\nSitemap: ${base}sitemap.xml\n`);
const locations = pages.map(pageUrl);
const escapeXml = (value) => value.replaceAll('&', '&amp;').replaceAll('<', '&lt;');
fs.writeFileSync(path.join(root, 'sitemap.xml'), `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${locations.map((url) => `  <url><loc>${escapeXml(url)}</loc></url>`).join('\n')}\n</urlset>\n`);
console.log(`Updated ${pages.length} public pages, canonical/social/structured URLs, robots and sitemap for ${base}`);
console.log('Before DNS: confirm APK, support email, policies and real screenshots. After DNS: verify HTTPS, redirects, crawlability and Search Console. See website/LAUNCH-CHECKLIST.md.');
