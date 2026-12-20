import { CALCULATORS, CALCULATOR_CATEGORIES, type CalculatorCategoryId, type CalculatorMeta } from './calculators';

export const SITE_LASTMOD = '2026-12-20';
export const DEFAULT_OG_IMAGE_PATH = '/og-default.png';

export const INDEXABLE_ROUTES: readonly string[] = [
  '/',
  ...CALCULATORS.map(calculator => calculator.href),
  '/methodology/',
  '/about/',
  '/contact/',
  '/privacy/',
  '/terms/',
];

const SITEMAP_NAMESPACE = 'http://www.sitemaps.org/schemas/sitemap/0.9';

const CATEGORY_APP_MAP: Record<CalculatorCategoryId, string> = {
  'pricing-profitability': 'BusinessApplication',
  'construction-materials': 'UtilitiesApplication',
  'trade-service-pricing': 'BusinessApplication',
  'project-financial': 'FinanceApplication',
  'electrical-energy': 'UtilitiesApplication',
  'ev-charging': 'UtilitiesApplication',
  'solar-battery': 'UtilitiesApplication',
  'generators-backup': 'UtilitiesApplication',
  'hvac-envelope': 'UtilitiesApplication',
  'nec-engineering': 'UtilitiesApplication',
  'framing-sitework': 'UtilitiesApplication',
  'real-estate-incentives': 'FinanceApplication',
};

export interface FaqItem {
  q: string;
  a: string;
}

function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function createCanonicalUrl(site: URL | undefined, canonicalPath: string): string | undefined {
  if (!site || !canonicalPath.startsWith('/') || canonicalPath.startsWith('//') || /[?#]/.test(canonicalPath)) {
    return undefined;
  }

  const normalizedPath = canonicalPath === '/' ? '/' : `${canonicalPath.replace(/\/+$/, '')}/`;
  const canonical = new URL(normalizedPath, `${site.origin}/`);
  return canonical.origin === site.origin ? canonical.toString() : undefined;
}

export function getCalculatorByHref(canonicalPath: string): CalculatorMeta | undefined {
  if (!canonicalPath || canonicalPath === '/') return undefined;
  const normalized = `${canonicalPath.replace(/\/+$/, '')}/`;
  return CALCULATORS.find(c => c.href === normalized);
}

export function createBreadcrumbJsonLd(
  site: URL | undefined,
  canonicalPath: string,
  pageName: string,
  category?: { id: string; label: string }
) {
  const pageUrl = createCanonicalUrl(site, canonicalPath);
  if (!site || !pageUrl || !pageName.trim()) return undefined;

  const middleName = category?.label?.trim() || 'Calculators';
  const middleUrl = category?.id
    ? new URL(`/#cat-${category.id}`, `${site.origin}/`).toString()
    : new URL('/#core-calculators', `${site.origin}/`).toString();

  return {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      {
        '@type': 'ListItem',
        position: 1,
        name: 'Home',
        item: new URL('/', `${site.origin}/`).toString(),
      },
      {
        '@type': 'ListItem',
        position: 2,
        name: middleName,
        item: middleUrl,
      },
      {
        '@type': 'ListItem',
        position: 3,
        name: pageName.trim(),
        item: pageUrl,
      },
    ],
  };
}

export function createWebApplicationJsonLd(
  site: URL | undefined,
  meta: CalculatorMeta,
  name: string,
  description: string
) {
  const pageUrl = createCanonicalUrl(site, meta.href);
  if (!site || !pageUrl) return undefined;

  return {
    '@context': 'https://schema.org',
    '@type': 'WebApplication',
    '@id': `${pageUrl}#app`,
    name: name.replace(/\s*\|\s*Contractor Ledger\s*$/i, '').trim(),
    url: pageUrl,
    description,
    applicationCategory: CATEGORY_APP_MAP[meta.categoryId] || 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    inLanguage: 'en-US',
    isAccessibleForFree: true,
    offers: {
      '@type': 'Offer',
      price: '0',
      priceCurrency: 'USD',
    },
    publisher: {
      '@id': `${site.origin}/#organization`,
    },
  };
}

export function createFaqJsonLd(faqs: readonly FaqItem[] | undefined) {
  if (!faqs || faqs.length === 0) return undefined;
  return {
    '@context': 'https://schema.org',
    '@type': 'FAQPage',
    mainEntity: faqs.map(item => ({
      '@type': 'Question',
      name: item.q,
      acceptedAnswer: {
        '@type': 'Answer',
        text: item.a,
      },
    })),
  };
}

export function createHomeItemListJsonLd(site: URL | undefined) {
  if (!site) return undefined;
  const origin = site.origin;
  return {
    '@context': 'https://schema.org',
    '@type': 'CollectionPage',
    '@id': `${origin}/#collection`,
    url: `${origin}/`,
    name: `Contractor Ledger — ${CALCULATORS.length} Free Estimating & Engineering Calculators`,
    description: `Directory of ${CALCULATORS.length} free browser-based U.S. contractor pricing, construction material, financial, HVAC, solar, EV, and preliminary NEC calculators across ${CALCULATOR_CATEGORIES.length} categories.`,
    inLanguage: 'en-US',
    isPartOf: { '@id': `${origin}/#website` },
    mainEntity: {
      '@type': 'ItemList',
      numberOfItems: CALCULATORS.length,
      itemListElement: CALCULATORS.map((calc, index) => ({
        '@type': 'ListItem',
        position: index + 1,
        name: calc.title,
        url: new URL(calc.href, `${origin}/`).toString(),
      })),
    },
  };
}

export function createSitemapXml(site: URL | undefined): string {
  const urls = site
    ? INDEXABLE_ROUTES.map(
        route =>
          `  <url>\n    <loc>${escapeXml(new URL(route, `${site.origin}/`).toString())}</loc>\n    <lastmod>${SITE_LASTMOD}</lastmod>\n  </url>`
      ).join('\n')
    : '';

  return `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="${SITEMAP_NAMESPACE}">\n${urls}\n</urlset>`;
}

export function createRobotsTxt(site: URL | undefined): string {
  const lines = ['User-agent: *', 'Allow: /'];
  if (site) lines.push('', `Sitemap: ${new URL('/sitemap.xml', `${site.origin}/`).toString()}`);
  return `${lines.join('\n')}\n`;
}

export function createBrandJsonLd(site: URL | undefined) {
  if (!site) return undefined;

  const origin = site.origin;
  const organizationId = `${origin}/#organization`;

  return {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'Organization',
        '@id': organizationId,
        name: 'Contractor Ledger',
        alternateName: 'Felnixa',
        url: `${origin}/`,
        logo: new URL('/contractor-ledger-growth-logo.png', `${origin}/`).toString(),
      },
      {
        '@type': 'WebSite',
        '@id': `${origin}/#website`,
        url: `${origin}/`,
        name: 'Contractor Ledger',
        alternateName: 'Felnixa',
        inLanguage: 'en-US',
        publisher: { '@id': organizationId },
      },
    ],
  };
}

export function normalizeContactEmail(value: unknown): string | undefined {
  if (typeof value !== 'string') return undefined;
  const email = value.trim();
  if (!email) return undefined;

  const isValid = email.length <= 254 && /^[^\s@]+@(?:[A-Za-z0-9](?:[A-Za-z0-9-]{0,61}[A-Za-z0-9])?\.)+[A-Za-z]{2,63}$/.test(email);
  if (!isValid) {
    throw new Error('PUBLIC_CONTACT_EMAIL must be a valid public email address.');
  }

  return email;
}
