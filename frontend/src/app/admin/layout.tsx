'use client';

import React, { useEffect, useState } from 'react';
import { useRouter, usePathname } from 'next/navigation';
import Link from 'next/link';
import Image from 'next/image';
import { useAuthStore } from '@/store/authStore';
import {
    LayoutDashboard, Package, ShoppingBag, Settings, LogOut, Menu, X,
    Gift, Tag, Users, BarChart3, Sparkles, Store, Building2, ExternalLink
} from 'lucide-react';
import { useToast } from '@/context/ToastContext';
import { useHasMounted } from '@/hooks/useHasMounted';

const navGroups = [
    {
        title: 'Overview',
        items: [
            { href: '/admin', label: 'Dashboard', icon: LayoutDashboard },
            { href: '/admin/analytics', label: 'Analytics', icon: BarChart3, superadminOnly: true },
        ]
    },
    {
        title: 'Store',
        items: [
            { href: '/admin/wholesale/orders', label: 'Orders', icon: ShoppingBag },
            { href: '/admin/wholesale/products', label: 'Products', icon: Package },
            { href: '/admin/customers', label: 'Customers', icon: Users, adminOnly: true },
        ]
    },
    {
        title: 'Marketing',
        items: [
            { href: '/admin/collections', label: 'Collections', icon: Sparkles, superadminOnly: true },
            { href: '/admin/combos', label: 'Combos', icon: Gift, superadminOnly: true },
            { href: '/admin/coupons', label: 'Coupons', icon: Tag, superadminOnly: true },
        ]
    },
    {
        title: 'System',
        items: [
            { href: '/admin/settings', label: 'Settings', icon: Settings, superadminOnly: true },
        ]
    }
];

// Core mobile tabs for bottom navigation
const mobileTabs = [
    { href: '/admin', label: 'Home', icon: LayoutDashboard },
    { href: '/admin/wholesale/orders', label: 'Orders', icon: ShoppingBag },
    { href: '/admin/wholesale/products', label: 'Products', icon: Package },
];

export default function AdminLayout({ children }: { children: React.ReactNode }) {
    const router = useRouter();
    const pathname = usePathname();
    const { user, logout, initialized, loading: authLoading } = useAuthStore();
    const { showToast } = useToast();
    const hasMounted = useHasMounted();

    const [sidebarOpen, setSidebarOpen] = useState(false);

    useEffect(() => {
        if (hasMounted && initialized && !authLoading && !user) {
            window.location.replace('/auth/login?redirect=' + encodeURIComponent(pathname || '/admin'));
            return;
        }

        if (hasMounted && initialized && user && user.role !== 'admin' && user.role !== 'superadmin' && user.role !== 'staff') {
            showToast('Access denied. Admin privileges required.', 'error');
            window.location.replace('/');
        }
    }, [user, initialized, authLoading, hasMounted, pathname]);

    const handleLogout = async () => {
        await logout();
        window.location.replace('/');
    };

    // Auth & Permission check
    const isAuthenticating = !initialized || authLoading;
    const isLoadingState = !hasMounted || isAuthenticating;

    // If fully loaded and still not authorized, we'll let the useEffect handle the redirect
    // but we don't want to show the admin UI during that brief moment.
    const isAuthorized = user && (user.role === 'admin' || user.role === 'superadmin' || user.role === 'staff');

    // Dynamic Retail Store URL: localhost:3001 in local development, https://orchid-retail-frontend.vercel.app/admin in Vercel/production
    const retailAdminUrl =
        process.env.NEXT_PUBLIC_RETAIL_ADMIN_URL ||
        (hasMounted && typeof window !== 'undefined' && window.location.hostname !== 'localhost' && window.location.hostname !== '127.0.0.1'
            ? 'https://orchid-retail-frontend.vercel.app/admin'
            : process.env.NODE_ENV === 'production'
                ? 'https://orchid-retail-frontend.vercel.app/admin'
                : 'http://localhost:3001/admin');

    return (
        <div className="min-h-screen bg-[#f9fafb] text-gray-900 font-sans pb-16 lg:pb-0 transition-all duration-300">
                        {isLoadingState || !isAuthorized ? (
                <div className="min-h-screen flex flex-col items-center justify-center bg-gray-50/50 backdrop-blur-sm p-4 text-center">
                    <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mb-4"></div>
                    <p className="text-sm font-semibold text-gray-800">Verifying Admin Access...</p>
                    <p className="text-xs text-gray-500 mt-1">Please wait...</p>
                </div>
            ) : (
                <>
                    {/* Mobile Top Header */}
                    <div className="lg:hidden sticky top-0 z-40 bg-white/80 backdrop-blur-md border-b border-gray-100 px-4 py-3 flex items-center justify-between">
                        <span className="font-bold text-xl tracking-tight text-gray-900">Admin</span>
                        <div className="flex items-center gap-2">
                            <span className="text-xs font-medium px-2 py-1 bg-primary/10 text-primary rounded-full">
                                {user.role}
                            </span>
                        </div>
                    </div>

                    {/* Mobile Sidebar Overlay */}
                    {sidebarOpen && (
                        <div
                            className="fixed inset-0 bg-black/40 z-50 lg:hidden backdrop-blur-sm transition-opacity"
                            onClick={() => setSidebarOpen(false)}
                            aria-hidden="true"
                        />
                    )}

                    {/* Desktop Sidebar & Mobile Drawer */}
                    <aside
                        className={`fixed top-0 left-0 h-full w-72 bg-white shadow-[4px_0_24px_rgba(0,0,0,0.02)] z-50 transform transition-transform duration-300 ease-[cubic-bezier(0.2,0.8,0.2,1)] flex flex-col ${sidebarOpen ? 'translate-x-0' : '-translate-x-full lg:translate-x-0'
                            }`}
                    >
                        <div className="p-6 flex-shrink-0 flex items-center justify-between">
                            <Link href="/admin" className="block">
                                <Image
                                    src="/images/New Logo.png"
                                    alt="ORCHID Wholesale"
                                    width={180}
                                    height={48}
                                    className="h-11 w-auto object-contain"
                                    priority
                                />
                            </Link>
                            <button onClick={() => setSidebarOpen(false)} className="lg:hidden p-2 rounded-full hover:bg-gray-100 text-gray-500">
                                <X className="w-5 h-5" />
                            </button>
                        </div>

                        <div className="px-6 pb-4 flex-shrink-0">
                            <div className="p-3 bg-indigo-50 border border-indigo-100/80 rounded-2xl space-y-2">
                                <div className="flex items-center justify-between text-[10px] font-bold uppercase tracking-wider text-indigo-900">
                                    <span>Active Store</span>
                                    <span className="font-mono text-indigo-600">orchidhub.in</span>
                                </div>
                                <a href={retailAdminUrl} className="w-full py-2 px-3 rounded-xl bg-pink-600 hover:bg-pink-700 text-white text-xs font-semibold transition-all flex items-center justify-between shadow-xs group">
                                    <div className="flex items-center gap-2"><Store className="w-3.5 h-3.5" /><span>Retail Store</span></div>
                                    <ExternalLink className="w-3 h-3 group-hover:translate-x-0.5 transition-transform" />
                                </a>
                            </div>
                        </div>

                        <div className="px-6 pb-6 flex-shrink-0">
                            <div className="p-4 bg-gray-50 rounded-2xl flex items-center gap-3 border border-gray-100/50">
                                <div className="w-10 h-10 rounded-full bg-primary/10 flex items-center justify-center text-primary font-bold shadow-sm">
                                    {user.email?.charAt(0).toUpperCase() || 'A'}
                                </div>
                                <div className="overflow-hidden">
                                    <p className="text-sm font-semibold text-gray-900 truncate">{user.email}</p>
                                    <p className="text-xs text-gray-500 capitalize">{user.role}</p>
                                </div>
                            </div>
                        </div>

                        <div className="flex-1 overflow-y-auto px-4 custom-scrollbar">
                            <nav className="space-y-6 pb-6">
                                {navGroups.map((group) => {
                                    const visibleItems = group.items.filter(item => {
                                        if (item.superadminOnly && user?.role !== 'superadmin') {
                                            return false;
                                        }
                                        if ((item as any).adminOnly && user?.role === 'staff') {
                                            return false;
                                        }
                                        return true;
                                    });

                                    if (visibleItems.length === 0) return null;

                                    return (
                                        <div key={group.title}>
                                            <h3 className="px-3 text-xs font-bold uppercase tracking-wider text-gray-400 mb-2">
                                                {group.title}
                                            </h3>
                                            <div className="space-y-1">
                                                {visibleItems.map((item) => {
                                                    const Icon = item.icon;
                                                    const isActive = pathname === item.href || (item.href !== '/admin' && pathname.startsWith(item.href));

                                                    return (
                                                        <Link
                                                            key={item.href}
                                                            href={item.href}
                                                            className={`group flex items-center gap-3 px-3 py-2.5 rounded-xl transition-all duration-200 ${isActive
                                                                ? 'bg-primary text-white shadow-md shadow-primary/20'
                                                                : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                                                                }`}
                                                            onClick={() => setSidebarOpen(false)}
                                                        >
                                                            <Icon className={`w-5 h-5 transition-transform group-hover:scale-110 ${isActive ? 'text-white' : 'text-slate-400 group-hover:text-slate-600'}`} />
                                                            <span className="font-medium text-sm">{item.label}</span>
                                                        </Link>
                                                    );
                                                })}
                                            </div>
                                        </div>
                                    );
                                })}
                            </nav>
                        </div>

                        <div className="p-4 border-t border-gray-100 flex-shrink-0">
                            <button
                                onClick={handleLogout}
                                className="flex items-center justify-center gap-2 w-full py-3 px-4 text-red-600 hover:bg-red-50 rounded-xl transition-colors font-semibold text-sm"
                            >
                                <LogOut className="w-5 h-5" />
                                <span>Logout</span>
                            </button>
                        </div>
                    </aside>

                    {/* Main Content */}
                    <main className="lg:ml-72 min-h-screen transition-all">
                        <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto">
                            {/* Top Bar Cross-Store Switcher */}
                            <div className="mb-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-gray-100">
                                <div className="flex items-center gap-2">
                                    <span className="text-xs text-gray-400 font-medium">Workspace:</span>
                                    <span className="px-3 py-1 rounded-full text-xs font-bold inline-flex items-center gap-1.5 bg-indigo-50 text-indigo-700 border border-indigo-200">
                                        <Building2 className="w-3.5 h-3.5" /> Wholesale Hub (orchidhub.in)
                                    </span>
                                </div>
                                <div className="flex items-center gap-2">
                                    <div className="flex items-center p-1 bg-gray-100 border border-gray-200 rounded-xl shadow-xs">
                                        <a href={retailAdminUrl} className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-gray-600 hover:text-gray-900 text-xs font-semibold hover:bg-white transition-all group">
                                            <Store className="w-3.5 h-3.5 text-pink-600" />
                                            <span>Retail Store</span>
                                            <ExternalLink className="w-3 h-3 opacity-60 group-hover:opacity-100" />
                                        </a>
                                        <span className="flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-indigo-600 text-white text-xs font-bold shadow-xs">
                                            <Building2 className="w-3.5 h-3.5" />
                                            <span>Wholesale</span>
                                            <span className="w-1.5 h-1.5 rounded-full bg-white animate-pulse" />
                                        </span>
                                    </div>
                                </div>
                            </div>
                            {children}
                        </div>
                    </main>

                    {/* Mobile Bottom Navigation (App-like) */}
                    <div className="lg:hidden fixed bottom-0 left-0 right-0 bg-white border-t border-gray-200 pb-safe z-40 shadow-[0_-4px_24px_rgba(0,0,0,0.04)]">
                        <div className="flex items-center justify-around px-2">
                            {mobileTabs.map((tab) => {
                                const Icon = tab.icon;
                                const isActive = pathname === tab.href || (tab.href !== '/admin' && pathname.startsWith(tab.href));

                                return (
                                    <Link
                                        key={tab.href}
                                        href={tab.href}
                                        className="flex flex-col items-center justify-center w-full py-3 gap-1 relative"
                                    >
                                        <div className={`relative p-1.5 rounded-full transition-colors ${isActive ? 'bg-primary/10 text-primary' : 'text-gray-500'}`}>
                                            <Icon className={`w-6 h-6 transition-transform ${isActive ? 'scale-110' : ''}`} />
                                        </div>
                                        <span className={`text-[10px] font-semibold tracking-wide ${isActive ? 'text-primary' : 'text-gray-500'}`}>
                                            {tab.label}
                                        </span>
                                    </Link>
                                );
                            })}

                            {/* Mobile Menu Trigger */}
                            <button
                                onClick={() => setSidebarOpen(true)}
                                className="flex flex-col items-center justify-center w-full py-3 gap-1 relative"
                            >
                                <div className="relative p-1.5 rounded-full text-gray-500 hover:bg-gray-50 transition-colors">
                                    <Menu className="w-6 h-6" />
                                </div>
                                <span className="text-[10px] font-semibold tracking-wide text-gray-500">
                                    Menu
                                </span>
                            </button>
                        </div>
                    </div>
                </>
            )}
        </div>
    );
}
