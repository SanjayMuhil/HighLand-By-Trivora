import type { MetadataRoute } from 'next';
import { SITE_CONFIG } from '@/src/config';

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
    '/company/about',
    '/company/careers',
    '/company/partnerships',
    '/company/feedback',
  ];

  return staticRoutes.map((path) => ({
    url: `${baseUrl}${path}`,
    lastModified: new Date(),
  }));
}
