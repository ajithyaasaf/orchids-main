import type { Metadata } from 'next';
import { Inter, Outfit } from 'next/font/google';
import './globals.css';
import { ConditionalLayout } from '@/components/layout/ConditionalLayout';
import { PromotionalBanner } from '@/components/layout/PromotionalBanner';
import { AuthProvider } from '@/components/providers/AuthProvider';
import { ToastProvider } from '@/context/ToastContext';
import { GoogleTagManager } from '@/components/analytics/GoogleTagManager';
import { MetaPixel } from '@/components/analytics/MetaPixel';

const inter = Inter({
    subsets: ['latin'],
    variable: '--font-inter',
    display: 'swap',
});

const outfit = Outfit({
    subsets: ['latin'],
    variable: '--font-outfit',
    display: 'swap',
});

export const metadata: Metadata = {
    metadataBase: new URL(process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000'),
    title: {
        default: 'ORCHID HUB | Best Wholesale Clothing Shop & Garments Supplier in Tirupur',
        template: '%s | ORCHID Wholesale Tirupur',
    },
    description:
        'ORCHID HUB — Leading wholesale clothing shop & garment manufacturer in Tirupur, Tamil Nadu. Buy direct factory bundles for newborn wear (3M-18M), boys & girls co-ords, frocks, women\'s & men\'s apparel with GST invoices.',
    keywords: [
        'best clothing shop in Tiruppur',
        'wholesale clothing Tirupur',
        'Tiruppur garments wholesale',
        'Tirupur wholesale garment manufacturers',
        'B2B apparel India',
        'wholesale baby clothes Tirupur',
        'kids co-ords wholesale',
        'wholesale frocks Tiruppur',
        'women clothing wholesale',
        'men apparel wholesale Tirupur',
    ],
    authors: [{ name: 'ORCHID HUB' }],
    creator: 'ORCHID HUB',
    publisher: 'ORCHID HUB',
    openGraph: {
        type: 'website',
        locale: 'en_IN',
        url: process.env.NEXT_PUBLIC_SITE_URL || 'http://localhost:3000',
        siteName: 'ORCHID HUB Wholesale Clothing',
        title: 'ORCHID HUB | Best Wholesale Clothing Supplier in Tirupur',
        description:
            'Factory-direct wholesale newborn wear, kids co-ords, frocks, women\'s & men\'s clothing from Tiruppur. GST invoices & Pan-India shipping.',
        images: [
            {
                url: '/images/hero images/slide-1-desktop.png',
                width: 1920,
                height: 800,
                alt: 'ORCHID HUB Wholesale Clothing - Tirupur',
            },
        ],
    },
    twitter: {
        card: 'summary_large_image',
        title: 'ORCHID HUB | B2B Wholesale Apparel Tirupur',
        description:
            'Wholesale clothing supplier in Tirupur specializing in newborn wear, kids co-ords, frocks, women\'s & men\'s apparel.',
        images: ['/images/hero images/slide-1-desktop.png'],
    },
    robots: {
        index: true,
        follow: true,
        googleBot: {
            index: true,
            follow: true,
            'max-video-preview': -1,
            'max-image-preview': 'large',
            'max-snippet': -1,
        },
    },
    verification: {
        google: process.env.NEXT_PUBLIC_GOOGLE_SITE_VERIFICATION,
    },
    icons: {
        icon: '/images/Favicon.png',
        shortcut: '/images/Favicon.png',
        apple: '/images/Favicon.png',
    },
};

export default function RootLayout({
    children,
}: {
    children: React.ReactNode;
}) {
    return (
        <html lang="en" className={`${inter.variable} ${outfit.variable} overflow-x-hidden`}>
            <body className="font-body antialiased bg-white text-text-primary overflow-x-hidden w-full relative">
                <GoogleTagManager />
                <MetaPixel />
                <ToastProvider>
                    <AuthProvider>
                        <ConditionalLayout>{children}</ConditionalLayout>
                    </AuthProvider>
                </ToastProvider>
            </body>
        </html>
    );
}
