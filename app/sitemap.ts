import type { MetadataRoute } from 'next';
import { COMPANY_LINKS, SITE_CONFIG } from '@/src/config';

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = (process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000').replace(/\/$/, '');

  const staticRoutes = [
    '',
    '/properties',
    `/properties/${SITE_CONFIG.propertySlug}`,
    '/deals',
    '/support',
    '/signin',
    '/saved',
    '/dashboard',
    '/member-benefits',
    ...COMPANY_LINKS.map((link) => link.href),
  ];

  return staticRoutes.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }));
}
