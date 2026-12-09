import React from 'react';
import Link from 'next/link';
import Image from 'next/image';
import { Facebook, Instagram, Twitter, Mail } from 'lucide-react';
import { PaymentMethods } from '@/components/ui/PaymentMethods';

export const Footer: React.FC = () => {
    const currentYear = new Date().getFullYear();

    return (
        <footer className="bg-gray-900 text-gray-300">
            <div className="container-custom py-12">
                <div className="grid grid-cols-1 md:grid-cols-4 gap-8">
                    {/* Brand */}
                    <div>
                        <Link href="/" className="inline-block mb-4">
                            <Image
                                src="/images/Footer Logo.png"
                                alt="ORCHID Wholesale Clothing"
                                width={220}
                                height={64}
                                className="h-14 w-auto object-contain"
                            />
                        </Link>
                        <p className="text-sm mb-3">
                            Leading manufacturer and wholesale clothing supplier from Tirupur. Premium baby wear, kids clothing, and women's apparel at factory-direct prices.
                        </p>
                        <p className="text-xs text-gray-400">
                            no.3(1)2A, Sivarajan compound,<br />
                            appachi Nagar extension, 2nd Street,<br />
                            Kongu main road, Tirupur - 641607
                        </p>
                        <p className="text-sm mt-2">
                            📞 <a href="tel:7539960399" className="hover:text-primary transition">7539960399</a>
                        </p>
                        <div className="flex space-x-4 mt-4">
                            <a href="#" className="hover:text-primary transition">
                                <Facebook className="w-5 h-5" />
                            </a>
                            <a href="#" className="hover:text-primary transition">
                                <Instagram className="w-5 h-5" />
                            </a>
                            <a href="#" className="hover:text-primary transition">
                                <Twitter className="w-5 h-5" />
                            </a>
                        </div>
                    </div>

                    {/* Shop */}
                    <div>
                        <h4 className="text-white font-semibold mb-4">Categories</h4>
                        <ul className="space-y-2 text-sm">
                            <li><Link href="/products?category=newborn" className="hover:text-primary transition">Newborn Collection</Link></li>
                            <li><Link href="/products?category=girls" className="hover:text-primary transition">Girls Wear</Link></li>
                            <li><Link href="/products?category=boys" className="hover:text-primary transition">Boys Wear</Link></li>
                            <li><Link href="/products?category=women" className="hover:text-primary transition">Women's Apparel</Link></li>
                            <li><Link href="/products?category=mens" className="hover:text-primary transition">Men's Apparel</Link></li>
                        </ul>
                    </div>

                    {/* Customer Service */}
                    <div>
                        <h4 className="text-white font-semibold mb-4">Customer Service</h4>
                        <ul className="space-y-2 text-sm">
                            <li><Link href="/contact" className="hover:text-primary transition">Contact Us</Link></li>
                            <li><Link href="/shipping" className="hover:text-primary transition">Shipping & Delivery</Link></li>
                            <li><Link href="/terms" className="hover:text-primary transition">Terms & Conditions</Link></li>
                            <li><Link href="/privacy" className="hover:text-primary transition">Privacy Policy</Link></li>
                        </ul>
                    </div>

                    {/* Newsletter */}
                    <div>
                        <h4 className="text-white font-semibold mb-4">Newsletter</h4>
                        <p className="text-sm mb-4">Subscribe to get special offers and updates.</p>
                        <div className="flex">
                            <input
                                type="email"
                                placeholder="Your email"
                                className="px-4 py-2 bg-gray-800 rounded-l-lg focus:outline-none focus:ring-2 focus:ring-primary flex-1"
                            />
                            <button className="bg-primary text-white px-4 py-2 rounded-r-lg hover:bg-primary-dark transition">
                                <Mail className="w-5 h-5" />
                            </button>
                        </div>
                    </div>
                </div>

                {/* Payment Methods Section */}
                <div className="border-t border-gray-800 mt-10 pt-10">
                    <PaymentMethods />
                </div>

                <div className="border-t border-gray-800 mt-8 pt-8 text-center text-sm space-y-1">
                    <p>&copy; {currentYear} ORCHID Wholesale Clothing. All rights reserved.</p>
                    <p className="text-gray-400">
                        Designed and developed by{' '}
                        <a
                            href="https://portfolio-aji.netlify.app/"
                            target="_blank"
                            rel="noopener noreferrer"
                            className="text-primary hover:underline font-medium"
                        >
                            Ajith
                        </a>
                    </p>
                </div>
            </div>
        </footer>
    );
};
