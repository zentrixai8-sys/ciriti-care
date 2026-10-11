// Keeps <head> in sync with in-app navigation. The first load already has the right tags baked
// into the static HTML (see vite.config.ts); this updates them when the SPA switches pages.

import { PAGE_SEO, SeoPage, breadcrumbJsonLd, productsCategorySeo, siteUrl } from './pages';

const SITE = siteUrl(import.meta.env.VITE_SITE_URL as string | undefined);

function setMeta(attr: 'name' | 'property', key: string, content: string) {
  let el = document.head.querySelector<HTMLMetaElement>(`meta[${attr}="${key}"]`);
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function setCanonical(href: string) {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!el) {
    el = document.createElement('link');
    el.rel = 'canonical';
    document.head.appendChild(el);
  }
  el.href = href;
}

function setBreadcrumb(data: object | null) {
  document.getElementById('ld-breadcrumb')?.remove();
  if (!data) return;
  const el = document.createElement('script');
  el.type = 'application/ld+json';
  el.id = 'ld-breadcrumb';
  el.textContent = JSON.stringify(data);
  document.head.appendChild(el);
}

export function applySeo(page: SeoPage, categoryId: string | null) {
  const seo = page === 'products' ? productsCategorySeo(categoryId) : PAGE_SEO[page];
  const url = `${SITE}${seo.path}`;

  document.title = seo.title;
  setMeta('name', 'description', seo.description);
  setMeta('name', 'robots', seo.robots);
  setCanonical(url);
  setMeta('property', 'og:title', seo.title);
  setMeta('property', 'og:description', seo.description);
  setMeta('property', 'og:url', url);
  setMeta('name', 'twitter:title', seo.title);
  setMeta('name', 'twitter:description', seo.description);
  setBreadcrumb(breadcrumbJsonLd(SITE, seo));
}
