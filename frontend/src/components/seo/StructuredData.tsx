import Link from 'next/link';
import { ChevronRight } from 'lucide-react';
import { WholesaleProduct } from '@orchids/shared';

/**
 * SEO Structured Data Components (SSR)
 * Implements Schema.org markup rendered directly in initial HTML for 2026 crawlers.
 * @see https://developers.google.com/search/docs/appearance/structured-data
 */

// ============================================================================
// Organization & Local Business Schema (Tirupur Wholesale Store)
// ============================================================================

export function OrganizationSchema() {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    const schema = {
        '@context': 'https://schema.org',
        '@graph': [
            {
                '@type': ['ClothingStore', 'WholesaleStore'],
                '@id': `${siteUrl}/#store`,
                name: 'ORCHID HUB - Wholesale Clothing Store Tirupur',
                alternateName: 'ORCHID Wholesale Clothing',
                description:
                    'Wholesale clothing supplier and garment manufacturer in Tirupur, Tamil Nadu. Newborn wear (3M-18M), boys & girls co-ords, kids frocks, women\'s & men\'s apparel bundles with GST invoices.',
                url: siteUrl,
                logo: `${siteUrl}/images/New Logo.png`,
                image: `${siteUrl}/images/hero images/slide-1-desktop.png`,
                telephone: '+91-7539960399',
                email: 'orchidkidswearhub@gmail.com',
                priceRange: '₹₹',
                currenciesAccepted: 'INR',
                paymentAccepted: 'UPI, Net Banking, Cards, Razorpay',
                address: {
                    '@type': 'PostalAddress',
                    streetAddress:
                        'no.3(1)2A, Sivarajan compound, appachi Nagar extension, 2nd Street, Kongu main road',
                    addressLocality: 'Tirupur',
                    postalCode: '641607',
                    addressRegion: 'Tamil Nadu',
                    addressCountry: 'IN',
                },
                geo: {
                    '@type': 'GeoCoordinates',
                    latitude: 11.1085,
                    longitude: 77.3411,
                },
                areaServed: [
                    { '@type': 'City', name: 'Tirupur' },
                    { '@type': 'City', name: 'Tiruppur' },
                    { '@type': 'State', name: 'Tamil Nadu' },
                    { '@type': 'Country', name: 'India' },
                ],
                openingHoursSpecification: [
                    {
                        '@type': 'OpeningHoursSpecification',
                        dayOfWeek: [
                            'Monday',
                            'Tuesday',
                            'Wednesday',
                            'Thursday',
                            'Friday',
                            'Saturday',
                        ],
                        opens: '09:00',
                        closes: '20:00',
                    },
                ],
                contactPoint: {
                    '@type': 'ContactPoint',
                    telephone: '+91-7539960399',
                    contactType: 'sales',
                    areaServed: 'IN',
                    availableLanguage: ['en', 'ta'],
                },
            },
        ],
    };

    return (
        <script
            id="organization-schema"
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}

// ============================================================================
// Product Schema
// ============================================================================

interface ProductSchemaProps {
    product: WholesaleProduct;
}

export function ProductSchema({ product }: ProductSchemaProps) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    const schema = {
        '@context': 'https://schema.org',
        '@type': 'Product',
        name: product.title,
        description: product.description || `Wholesale ${product.category || 'clothing'} bundle - ${product.bundleQty || 0} pieces`,
        image: (product.images && product.images.length > 0) ? product.images : [`${siteUrl}/images/placeholder.jpg`],
        brand: {
            '@type': 'Brand',
            name: 'ORCHID',
        },
        offers: {
            '@type': 'Offer',
            url: `${siteUrl}/product/${product.slug || product.id}`,
            priceCurrency: 'INR',
            price: product.bundlePrice ?? 0,
            priceValidUntil: new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString().split('T')[0], // 30 days from now
            availability: product.inStock
                ? 'https://schema.org/InStock'
                : 'https://schema.org/OutOfStock',
            seller: {
                '@type': 'Organization',
                name: 'ORCHID Wholesale Clothing',
            },
        },
        aggregateRating:
            'reviews' in product && typeof product.reviews === 'number' && product.reviews > 0
                ? {
                    '@type': 'AggregateRating',
                    ratingValue: 'starRating' in product && typeof product.starRating === 'number' ? product.starRating : 4.5,
                    reviewCount: product.reviews,
                }
                : undefined,
        sku: product.id,
        category: product.category,
    };

    return (
        <script
            id="product-schema"
            type="application/ld+json"
            dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
        />
    );
}

// ============================================================================
// Breadcrumbs
// ============================================================================

export interface BreadcrumbItem {
    name: string;
    url: string;
}

interface BreadcrumbsProps {
    items: BreadcrumbItem[];
}

export function Breadcrumbs({ items }: BreadcrumbsProps) {
    const siteUrl = process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000';

    const schema = {
        '@context': 'https://schema.org',
        '@type': 'BreadcrumbList',
        itemListElement: items.map((item, index) => ({
            '@type': 'ListItem',
            position: index + 1,
            name: item.name,
            item: `${siteUrl}${item.url}`,
        })),
    };

    return (
        <>
            {/* Visual Breadcrumbs */}
            <nav aria-label="Breadcrumb" className="mb-2 sm:mb-0">
                <ol className="flex flex-wrap items-center gap-y-1 text-xs sm:text-sm text-gray-600">
                    {items.map((item, index) => (
                        <li key={index} className="flex items-center">
                            {index > 0 && <ChevronRight className="w-3.5 h-3.5 sm:w-4 sm:h-4 mx-1.5 sm:mx-2 text-gray-400 flex-shrink-0" />}
                            {index === items.length - 1 ? (
                                <span className="font-semibold text-gray-900">{item.name}</span>
                            ) : (
                                <Link
                                    href={item.url}
                                    className="hover:text-primary transition-colors"
                                >
                                    {item.name}
                                </Link>
                            )}
                        </li>
                    ))}
                </ol>
            </nav>

            {/* Structured Data */}
            <script
                id="breadcrumb-schema"
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(schema) }}
            />
        </>
    );
}
