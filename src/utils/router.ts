// Minimal URL router for the two-page site.
//   /                     → home
//   /#<section-id>        → home, scrolled to that section
//   /products             → products page
//   /products?category=x  → products page filtered to category x
//   /privacy-policy       → privacy policy page
//   /login                → client login page
// vercel.json rewrites every path to index.html, so these URLs survive a refresh.

import { CATEGORIES } from '../data/instrumentsData';

export type Page = 'home' | 'products' | 'privacy' | 'login' | 'media-blog' | 'career';

export interface Route {
  page: Page;
  category: string | null;
  section: string | null;
}

export function readRoute(): Route {
  const path = window.location.pathname.replace(/\/+$/, '') || '/';
  const page: Page =
    path === '/products'
      ? 'products'
      : path === '/privacy-policy'
      ? 'privacy'
      : path === '/login'
      ? 'login'
      : path === '/media-blog'
      ? 'media-blog'
      : path === '/career'
      ? 'career'
      : 'home';
  const category = page === 'products' ? new URLSearchParams(window.location.search).get('category') : null;
  const section = page === 'home' ? decodeURIComponent(window.location.hash.slice(1)) || null : null;
  const known = category && CATEGORIES.some((c) => c.id === category) ? category : null;
  return { page, category: known, section };
}

export function routeUrl(route: Route): string {
  if (route.page === 'privacy') return '/privacy-policy';
  if (route.page === 'login') return '/login';
  if (route.page === 'media-blog') return '/media-blog';
  if (route.page === 'career') return '/career';
  if (route.page === 'products') {
    return route.category ? `/products?category=${encodeURIComponent(route.category)}` : '/products';
  }
  return route.section ? `/#${route.section}` : '/';
}

export function currentUrl(): string {
  return window.location.pathname + window.location.search + window.location.hash;
}
