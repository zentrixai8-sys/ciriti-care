import fs from 'node:fs';
import path from 'node:path';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { PAGE_SEO, headTags, siteUrl, sitemapEntries, type SeoPage } from './src/seo/pages';

const SEO_BLOCK = /<!--seo:start-->[\s\S]*?<!--seo:end-->/;
const seoBlock = (site: string, page: SeoPage) =>
  `<!--seo:start-->\n    ${headTags(site, PAGE_SEO[page])}\n    <!--seo:end-->`;

/**
 * SEO for a client-rendered SPA:
 *  - fills <head> of index.html with the home page's title, description, canonical, Open Graph
 *    and JSON-LD (also in dev)
 *  - after build, writes dist/<route>/index.html with that route's own <head>, so crawlers and
 *    link previews (WhatsApp, LinkedIn…) see the right tags without running JavaScript
 *  - writes sitemap.xml and robots.txt for the configured site URL
 */
function seoPlugin(site: string): Plugin {
  let outDir = 'dist';
  return {
    name: 'criti-care-seo',
    configResolved(config) {
      outDir = path.resolve(config.root, config.build.outDir);
    },
    transformIndexHtml(html) {
      return html.replace(SEO_BLOCK, seoBlock(site, 'home'));
    },
    closeBundle() {
      const indexFile = path.join(outDir, 'index.html');
      if (!fs.existsSync(indexFile)) return;
      const html = fs.readFileSync(indexFile, 'utf8');

      for (const page of ['products', 'privacy', 'login'] as SeoPage[]) {
        const dir = path.join(outDir, PAGE_SEO[page].path);
        fs.mkdirSync(dir, { recursive: true });
        fs.writeFileSync(path.join(dir, 'index.html'), html.replace(SEO_BLOCK, seoBlock(site, page)));
      }

      const today = new Date().toISOString().slice(0, 10);
      const urls = sitemapEntries()
        .map(
          (e) =>
            `  <url>\n    <loc>${site}${e.path.replace(/&/g, '&amp;')}</loc>\n    <lastmod>${today}</lastmod>\n    <changefreq>${e.changefreq}</changefreq>\n    <priority>${e.priority}</priority>\n  </url>`
        )
        .join('\n');
      fs.writeFileSync(
        path.join(outDir, 'sitemap.xml'),
        `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls}\n</urlset>\n`
      );

      // /login stays crawlable on purpose: it carries "noindex", which Google can only see if allowed in.
      fs.writeFileSync(
        path.join(outDir, 'robots.txt'),
        `User-agent: *\nAllow: /\nDisallow: /cast-and-render.html\n\nSitemap: ${site}/sitemap.xml\n`
      );
    },
  };
}

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '');
  const site = siteUrl(env.VITE_SITE_URL);

  return {
    plugins: [react(), tailwindcss(), seoPlugin(site)],
    server: {
      port: 3000,
      host: '0.0.0.0',
      proxy: {
        '/api': {
          target: env.DEV_API_TARGET || 'http://127.0.0.1:5000',
          changeOrigin: true,
          configure(proxy) {
            // Same-origin requests are forwarded by the dev server, including from phones.
            proxy.on('proxyReq', (request) => request.removeHeader('origin'));
          },
        },
      },
    },
  };
});
