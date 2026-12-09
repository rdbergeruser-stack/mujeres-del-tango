'use client';

import React, { useEffect, useState } from 'react';
import { usePathname, useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { extractUsername } from '@/lib/utils';
import { useCart } from '@/context/CartContext';
import { ShoppingBag, ShoppingCart, LogOut, ShieldCheck, Menu, X, User } from 'lucide-react';

export default function Navbar() {
  const router = useRouter();
  const pathname = usePathname();
  const supabase = createClient();
  const { totalItems } = useCart();

  const [user, setUser] = useState<any>(null);
  const [profile, setProfile] = useState<any>(null);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    async function getUserData() {
      try {
        const { data: { user } } = await supabase.auth.getUser();
        setUser(user);

        if (user) {
          const { data: prof } = await supabase
            .from('tango_profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle();
          setProfile(prof);
        }
      } catch (err) {
        console.error('Error fetching user:', err);
      } finally {
        setLoading(false);
      }
    }

    getUserData();

    const { data: authListener } = supabase.auth.onAuthStateChange(
      (_event, session) => {
        if (session?.user) {
          setUser(session.user);
          getUserData();
        } else {
          setUser(null);
          setProfile(null);
        }
      }
    );

    return () => {
      authListener?.subscription.unsubscribe();
    };
  }, []);

  const handleSignOut = async () => {
    await supabase.auth.signOut();
    setUser(null);
    setProfile(null);
    router.push('/');
    router.refresh();
  };

  const isAdmin = profile?.role === 'admin' || user?.email?.toLowerCase().includes('maris');
  const displayUsername = user ? extractUsername(user.user_metadata?.username || user.email) : '';

  return (
    <header className="sticky top-0 z-40 bg-dark-surface-container-lowest/95 backdrop-blur-md text-dark-on-surface border-b border-dark-outline-variant">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          {/* MARCA EDITORIAL (Stitch: punto magenta + Playfair + logo) */}
          <a href="/" className="flex items-center gap-2.5 group py-2 shrink-0">
            <span className="w-2.5 h-2.5 rounded-full bg-brand-magenta shrink-0" aria-hidden="true" />
            <span className="font-headline text-xl sm:text-2xl font-semibold tracking-tight text-dark-on-surface group-hover:text-dark-primary transition-colors">
              Mujeres del Tango
            </span>
          </a>

          {/* NAVEGACIÓN PRINCIPAL ESCRITORIO */}
          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7 text-[13px] font-semibold">
            <a
              href="/#catalogo"
              className={`transition-colors py-1 ${
                pathname === '/'
                  ? 'text-dark-primary'
                  : 'text-dark-on-surface-variant hover:text-dark-on-surface'
              }`}
            >
              Catálogo Oficial
            </a>

            <a
              href="/#homenajeadas"
              className="text-dark-on-surface-variant hover:text-dark-on-surface transition-colors py-1"
            >
              Homenajeadas
            </a>

            <a
              href="/#envios"
              className="text-dark-on-surface-variant hover:text-dark-on-surface transition-colors py-1"
            >
              Envíos y pago
            </a>

            {user && (
              <a
                href="/mis-compras"
                className={`flex items-center gap-1.5 transition-colors py-1 ${
                  pathname === '/mis-compras'
                    ? 'text-dark-primary'
                    : 'text-dark-on-surface-variant hover:text-dark-on-surface'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5 text-dark-secondary" />
                <span>Mis Compras</span>
              </a>
            )}

            {isAdmin && (
              <a
                href="/admin"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                  pathname.startsWith('/admin')
                    ? 'bg-dark-primary-container text-dark-on-primary-container border-dark-primary-container'
                    : 'bg-dark-surface-container text-dark-on-surface border-dark-outline-variant hover:border-dark-secondary'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5" />
                <span>Panel Administrador</span>
              </a>
            )}
          </nav>

          {/* ACCIONES DERECHA: CARRITO + USUARIO */}
          <div className="hidden md:flex items-center gap-3">
            {/* Botón Carrito */}
            <a
              href="/carrito"
              aria-label="Ver tu carrito"
              className={`relative inline-flex items-center gap-2 px-3.5 py-2 rounded-lg border text-xs font-semibold transition-colors ${
                pathname === '/carrito'
                  ? 'border-dark-secondary bg-dark-surface-container-high text-dark-secondary'
                  : 'border-dark-outline-variant bg-dark-surface-container-low text-dark-on-surface hover:border-dark-secondary'
              }`}
            >
              <ShoppingCart className="w-4 h-4 text-dark-secondary" />
              <span>Carrito</span>
              {totalItems > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-dark-primary-container text-dark-on-primary-container font-mono text-[11px] font-bold leading-none">
                  {totalItems}
                </span>
              )}
            </a>

            {loading ? (
              <div className="w-24 h-9 bg-dark-surface-container animate-pulse rounded-lg" />
            ) : user ? (
              <div className="flex items-center gap-2.5 pl-3 border-l border-dark-outline-variant">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-dark-surface-container border border-dark-outline-variant">
                  <User className="w-3.5 h-3.5 text-dark-primary" />
                  <span className="text-xs font-semibold text-dark-on-surface max-w-[120px] truncate">
                    {profile?.full_name || displayUsername}
                  </span>
                </div>
                <button
                  onClick={handleSignOut}
                  title="Cerrar sesión"
                  className="p-2 rounded-lg bg-dark-surface-container hover:bg-dark-surface-container-high text-dark-on-surface-variant hover:text-dark-error transition-colors border border-dark-outline-variant"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <a
                href="/login"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container font-semibold text-[13px] transition-opacity hover:opacity-90"
              >
                <User className="w-4 h-4" />
                <span>Ingresar</span>
              </a>
            )}
          </div>

          {/* CONTROLES MÓVIL */}
          <div className="md:hidden flex items-center gap-2">
            <a
              href="/carrito"
              aria-label="Ver carrito"
              className="relative p-2 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface"
            >
              <ShoppingCart className="w-4 h-4 text-dark-secondary" />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-dark-primary-container text-dark-on-primary-container font-mono text-[10px] font-bold leading-none">
                  {totalItems}
                </span>
              )}
            </a>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface"
              aria-label="Abrir menú"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* MENÚ DESPLEGABLE MÓVIL */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-dark-surface-container-low border-t border-dark-outline-variant px-4 py-4 space-y-3">
          <a
            href="/#catalogo"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-semibold text-dark-on-surface hover:text-dark-primary"
          >
            Catálogo Oficial
          </a>
          <a
            href="/#homenajeadas"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm text-dark-on-surface-variant hover:text-dark-on-surface"
          >
            Homenajeadas
          </a>
          <a
            href="/carrito"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between py-2 text-sm font-semibold text-dark-secondary"
          >
            <span className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              <span>Tu Carrito</span>
            </span>
            {totalItems > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-dark-primary-container text-dark-on-primary-container font-mono text-xs font-bold">
                {totalItems}
              </span>
            )}
          </a>

          {user && (
            <a
              href="/mis-compras"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2 text-sm text-dark-on-surface-variant hover:text-dark-on-surface"
            >
              <ShoppingBag className="w-4 h-4 text-dark-primary" />
              <span>Mis Compras</span>
            </a>
          )}

          {isAdmin && (
            <a
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2 text-sm font-bold text-dark-primary"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Panel Administrador</span>
            </a>
          )}

          <div className="pt-3 border-t border-dark-outline-variant">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-dark-on-surface-variant">
                  <User className="w-4 h-4 text-dark-secondary" />
                  <span>
                    Conectado como <strong className="text-dark-on-surface">@{displayUsername}</strong>
                  </span>
                </div>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleSignOut();
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-dark-error text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            ) : (
              <a
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center py-2.5 px-4 rounded-lg bg-dark-primary-container text-dark-on-primary-container text-xs font-bold"
              >
                Ingresar o Crear Cuenta
              </a>
            )}
          </div>
        </div>
      )}
    </header>
  );
}
