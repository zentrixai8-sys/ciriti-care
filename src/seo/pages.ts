// Single source of SEO data, shared by the build step (vite.config.ts → static HTML per route,
// sitemap.xml, robots.txt) and the browser (meta tags updated on in-app navigation).
// Keep this file free of browser/Vite-only APIs so Node can import it at build time.

import { BUSINESS_INFO, CATEGORIES } from '../data/instrumentsData';

/**
 * Live site address. Set VITE_SITE_URL (e.g. in Vercel → Settings → Environment Variables)
 * once the domain is live; until then this falls back to the website listed in BUSINESS_INFO.
 */
export const DEFAULT_SITE_URL = `https://${BUSINESS_INFO.website}`;

export type SeoPage = 'home' | 'products' | 'privacy' | 'login' | 'media-blog' | 'career';

export interface PageSeo {
  path: string;
  title: string;
  description: string;
  /** Breadcrumb label (omitted for home) */
  crumb?: string;
  robots: string;
  /** Listed in sitemap.xml */
  inSitemap: boolean;
  priority: string;
  changefreq: 'weekly' | 'monthly' | 'yearly';
}

const INDEX = 'index, follow, max-image-preview:large';

export const PAGE_SEO: Record<SeoPage, PageSeo> = {
  home: {
    path: '/',
    title: 'Medical Equipment Supplier in Raipur, Chhattisgarh | Criti Care',
    description:
      'Authorised supplier of ICU ventilators, patient monitors, NICU and OT equipment in Raipur, Chhattisgarh, with installation, AMC and calibration support.',
    robots: INDEX,
    inSitemap: true,
    priority: '1.0',
    changefreq: 'weekly',
  },
  products: {
    path: '/products',
    title: 'ICU, NICU & OT Equipment Catalogue | Criti Care Raipur',
    description:
      'Browse ICU ventilators, high-flow therapy, patient monitors, NICU, OT lights and infusion pumps from leading brands. Get a GST quotation from Criti Care, Raipur.',
    crumb: 'Products',
    robots: INDEX,
    inSitemap: true,
    priority: '0.9',
    changefreq: 'weekly',
  },
  privacy: {
    path: '/privacy-policy',
    title: 'Privacy Policy | Criti Care Medical Equipments',
    description:
      'How Criti Care Medical Equipments collects, uses and protects your information, and your rights under India’s Digital Personal Data Protection Act, 2023.',
    crumb: 'Privacy Policy',
    robots: INDEX,
    inSitemap: true,
    priority: '0.3',
    changefreq: 'yearly',
  },
  login: {
    path: '/login',
    title: 'Client Login | Criti Care Medical Equipments',
    description: 'Log in to the Criti Care client portal for quotations, service history and documents.',
    crumb: 'Login',
    robots: 'noindex, follow',
    inSitemap: false,
    priority: '0.1',
    changefreq: 'yearly',
  },
  'media-blog': {
    path: '/media-blog',
    title: 'Medical Expos, Events & Clinical Blog | Criti Care Raipur',
    description:
      'Explore Criti Care event highlights, healthcare exhibitions, ICU technology workshops, and clinical articles from India’s leading healthcare conclaves.',
    crumb: 'Media & Events',
    robots: INDEX,
    inSitemap: true,
    priority: '0.8',
    changefreq: 'weekly',
  },
  career: {
    path: '/career',
    title: 'Careers at Criti Care | Biomedical Engineering & Healthcare Jobs in Raipur',
    description:
      'Join Criti Care in Raipur, Chhattisgarh. Explore open positions in biomedical engineering, ICU sales, field clinical application, and healthcare operations.',
    crumb: 'Career',
    robots: INDEX,
    inSitemap: true,
    priority: '0.7',
    changefreq: 'weekly',
  },
};

export const OG_IMAGE_PATH = '/images/criti_care_full_logo.jpg';

export function siteUrl(base: string | undefined): string {
  return (base || DEFAULT_SITE_URL).replace(/\/+$/, '');
}

export function categoryPath(categoryId: string): string {
  return `/products?category=${encodeURIComponent(categoryId)}`;
}

/** SEO for a products page filtered to one category (falls back to the main catalogue) */
export function productsCategorySeo(categoryId: string | null): PageSeo {
  const cat = categoryId ? CATEGORIES.find((c) => c.id === categoryId) : undefined;
  if (!cat) return PAGE_SEO.products;
  return {
    ...PAGE_SEO.products,
    path: categoryPath(cat.id),
    title: `${cat.name} in Raipur | Criti Care`,
    description: `${cat.description} Supplied with installation and AMC support by Criti Care, Raipur.`.slice(0, 300),
    crumb: cat.name,
    priority: '0.8',
  };
}

export function sitemapEntries(): { path: string; priority: string; changefreq: string }[] {
  const pages = Object.values(PAGE_SEO).filter((p) => p.inSitemap);
  const categories = CATEGORIES.map((c) => productsCategorySeo(c.id));
  return [...pages, ...categories].map(({ path, priority, changefreq }) => ({ path, priority, changefreq }));
}

// ── Structured data (JSON-LD) ──────────────────────────────────────────────

export function organizationJsonLd(site: string) {
  const b = BUSINESS_INFO;
  const address = (street: string, city: string, postalCode?: string) => ({
    '@type': 'PostalAddress',
    streetAddress: street,
    addressLocality: city,
    addressRegion: b.state,
    ...(postalCode ? { postalCode } : {}),
    addressCountry: 'IN',
  });

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'LocalBusiness',
        '@id': `${site}/#business`,
        name: b.name,
        alternateName: b.shortName,
        slogan: b.tagline,
        description: b.subheadline,
        url: `${site}/`,
        logo: `${site}/images/criti_care_emblem.jpg`,
        image: `${site}${OG_IMAGE_PATH}`,
        telephone: `+91${b.phone}`,
        email: b.email,
        address: address('104, Salasar Commercial Complex, Salasar Greens, Sarona', b.city, b.pincode),
        hasMap: b.mapUrl,
        areaServed: [
          { '@type': 'State', name: 'Chhattisgarh' },
          { '@type': 'Place', name: 'Central India' },
        ],
        department: {
          '@type': 'LocalBusiness',
          name: `${b.name} \u2013 ${b.branchCity} Branch`,
          telephone: `+91${b.phone}`,
          address: address('Dayalband Chowk, Opp. IDBI Bank', b.branchCity),
        },
        contactPoint: {
          '@type': 'ContactPoint',
          telephone: `+91${b.phone}`,
          email: b.email,
          contactType: 'sales',
          areaServed: 'IN',
          availableLanguage: ['en', 'hi'],
        },
        knowsAbout: CATEGORIES.map((c) => c.name),
      },
      {
        '@type': 'WebSite',
        '@id': `${site}/#website`,
        url: `${site}/`,
        name: b.name,
        publisher: { '@id': `${site}/#business` },
        inLanguage: 'en-IN',
      },
    ],
  };
}

export function breadcrumbJsonLd(site: string, page: PageSeo) {
  if (!page.crumb) return null;
  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Home', item: `${site}/` },
      { '@type': 'ListItem', position: 2, name: page.crumb, item: `${site}${page.path}` },
    ],
  };
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/"/g, '&quot;').replace(/</g, '&lt;').replace(/>/g, '&gt;');

/** <head> tags for one page — injected into each static HTML file at build time */
export function headTags(site: string, page: PageSeo): string {
  const url = `${site}${page.path}`;
  const image = `${site}${OG_IMAGE_PATH}`;
  const ld = [organizationJsonLd(site), breadcrumbJsonLd(site, page)].filter(Boolean);
  return [
    `<title>${esc(page.title)}</title>`,
    `<meta name="description" content="${esc(page.description)}">`,
    `<meta name="robots" content="${page.robots}">`,
    `<link rel="canonical" href="${esc(url)}">`,
    `<meta property="og:type" content="website">`,
    `<meta property="og:site_name" content="${esc(BUSINESS_INFO.name)}">`,
    `<meta property="og:locale" content="en_IN">`,
    `<meta property="og:title" content="${esc(page.title)}">`,
    `<meta property="og:description" content="${esc(page.description)}">`,
    `<meta property="og:url" content="${esc(url)}">`,
    `<meta property="og:image" content="${esc(image)}">`,
    `<meta property="og:image:alt" content="${esc(BUSINESS_INFO.name)} logo">`,
    `<meta name="twitter:card" content="summary_large_image">`,
    `<meta name="twitter:title" content="${esc(page.title)}">`,
    `<meta name="twitter:description" content="${esc(page.description)}">`,
    `<meta name="twitter:image" content="${esc(image)}">`,
    `<meta name="geo.region" content="IN-CT">`,
    `<meta name="geo.placename" content="${BUSINESS_INFO.city}, ${BUSINESS_INFO.state}">`,
    ...ld.map(
      (obj, i) =>
        `<script type="application/ld+json" id="${i === 0 ? 'ld-org' : 'ld-breadcrumb'}">${JSON.stringify(obj).replace(/</g, '\\u003c')}</script>`
    ),
  ].join('\n    ');
}
