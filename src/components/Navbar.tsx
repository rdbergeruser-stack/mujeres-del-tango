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
    <header className="sticky top-0 z-40 header-paper-texture backdrop-blur-md text-[#251723] border-b border-[#DCBED4] shadow-sm">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20 gap-4">
          {/* LOGO OFICIAL (sobre fondo claro para lucir el sombrero) */}
          <a href="/" className="flex items-center gap-3 group py-2 shrink-0">
            <img
              src="/images/logo-horizontal.png"
              alt="Mujeres del Tango"
              className="h-11 sm:h-13 w-auto object-contain transition-transform group-hover:scale-105"
            />
          </a>

          {/* NAVEGACIÓN PRINCIPAL ESCRITORIO */}
          <nav aria-label="Navegación principal" className="hidden md:flex items-center gap-7 text-[13px] font-semibold">
            <a
              href="/#catalogo"
              className={`transition-colors py-1 ${
                pathname === '/'
                  ? 'text-[#A900A9] border-b-2 border-[#A900A9]'
                  : 'text-[#564052] hover:text-[#251723]'
              }`}
            >
              Catálogo Oficial
            </a>

            <a
              href="/#envios"
              className="text-[#564052] hover:text-[#251723] transition-colors py-1"
            >
              Envíos y pago
            </a>

            {user && (
              <a
                href="/mis-compras"
                className={`flex items-center gap-1.5 transition-colors py-1 ${
                  pathname === '/mis-compras'
                    ? 'text-[#A900A9] border-b-2 border-[#A900A9]'
                    : 'text-[#564052] hover:text-[#251723]'
                }`}
              >
                <ShoppingBag className="w-3.5 h-3.5 text-[#006689]" />
                <span>Mis Compras</span>
              </a>
            )}

            {isAdmin && (
              <a
                href="/admin"
                className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors border ${
                  pathname.startsWith('/admin')
                    ? 'bg-[#251723] text-white border-[#251723]'
                    : 'bg-white text-[#251723] border-[#DCBED4] hover:border-[#006689]'
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-[#A900A9]" />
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
                  ? 'border-[#006689] bg-[#006689]/10 text-[#006689]'
                  : 'border-[#DCBED4] bg-white text-[#251723] hover:border-[#006689]'
              }`}
            >
              <ShoppingCart className="w-4 h-4 text-[#006689]" />
              <span>Carrito</span>
              {totalItems > 0 && (
                <span className="px-1.5 py-0.5 rounded-full bg-[#FF00FF] text-[#510051] font-mono text-[11px] font-bold leading-none">
                  {totalItems}
                </span>
              )}
            </a>

            {loading ? (
              <div className="w-24 h-9 bg-[#EBD3E4] animate-pulse rounded-lg" />
            ) : user ? (
              <div className="flex items-center gap-2.5 pl-3 border-l border-[#DCBED4]">
                <div className="inline-flex items-center gap-2 px-3 py-1.5 rounded-full bg-white border border-[#DCBED4]">
                  <User className="w-3.5 h-3.5 text-[#A900A9]" />
                  <span className="text-xs font-semibold text-[#251723] max-w-[120px] truncate">
                    {profile?.full_name || displayUsername}
                  </span>
                </div>
                <button
                  onClick={handleSignOut}
                  title="Cerrar sesión"
                  className="p-2 rounded-lg bg-white hover:bg-red-50 text-[#564052] hover:text-red-600 transition-colors border border-[#DCBED4]"
                >
                  <LogOut className="w-4 h-4" />
                </button>
              </div>
            ) : (
              <a
                href="/login"
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-[10px] bg-[#A900A9] hover:bg-[#8E008E] text-white font-semibold text-[13px] transition-colors shadow-sm"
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
              className="relative p-2 rounded-lg bg-white border border-[#DCBED4] text-[#251723]"
            >
              <ShoppingCart className="w-4 h-4 text-[#006689]" />
              {totalItems > 0 && (
                <span className="absolute -top-1.5 -right-1.5 px-1.5 py-0.5 rounded-full bg-[#FF00FF] text-[#510051] font-mono text-[10px] font-bold leading-none">
                  {totalItems}
                </span>
              )}
            </a>

            <button
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
              className="p-2 rounded-lg bg-white border border-[#DCBED4] text-[#251723]"
              aria-label="Abrir menú"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>
          </div>
        </div>
      </div>

      {/* MENÚ DESPLEGABLE MÓVIL */}
      {mobileMenuOpen && (
        <div className="md:hidden bg-[#FFF7F9] border-t border-[#DCBED4] px-4 py-4 space-y-3 text-[#251723]">
          <a
            href="/#catalogo"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm font-semibold text-[#251723] hover:text-[#A900A9]"
          >
            Catálogo Oficial
          </a>
          <a
            href="/#envios"
            onClick={() => setMobileMenuOpen(false)}
            className="block py-2 text-sm text-[#564052] hover:text-[#251723]"
          >
            Envíos y pago
          </a>
          <a
            href="/carrito"
            onClick={() => setMobileMenuOpen(false)}
            className="flex items-center justify-between py-2 text-sm font-semibold text-[#006689]"
          >
            <span className="flex items-center gap-2">
              <ShoppingCart className="w-4 h-4" />
              <span>Tu Carrito</span>
            </span>
            {totalItems > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-[#FF00FF] text-[#510051] font-mono text-xs font-bold">
                {totalItems}
              </span>
            )}
          </a>

          {user && (
            <a
              href="/mis-compras"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2 text-sm text-[#564052] hover:text-[#251723]"
            >
              <ShoppingBag className="w-4 h-4 text-[#A900A9]" />
              <span>Mis Compras</span>
            </a>
          )}

          {isAdmin && (
            <a
              href="/admin"
              onClick={() => setMobileMenuOpen(false)}
              className="flex items-center gap-2 py-2 text-sm font-bold text-[#A900A9]"
            >
              <ShieldCheck className="w-4 h-4" />
              <span>Panel Administrador</span>
            </a>
          )}

          <div className="pt-3 border-t border-[#DCBED4]">
            {user ? (
              <div className="space-y-3">
                <div className="flex items-center gap-2 text-xs text-[#564052]">
                  <User className="w-4 h-4 text-[#006689]" />
                  <span>
                    Conectado como <strong className="text-[#251723]">@{displayUsername}</strong>
                  </span>
                </div>
                <button
                  onClick={() => {
                    setMobileMenuOpen(false);
                    handleSignOut();
                  }}
                  className="w-full py-2.5 px-4 rounded-lg bg-white border border-[#DCBED4] text-red-600 text-xs font-semibold flex items-center justify-center gap-2"
                >
                  <LogOut className="w-4 h-4" />
                  <span>Cerrar Sesión</span>
                </button>
              </div>
            ) : (
              <a
                href="/login"
                onClick={() => setMobileMenuOpen(false)}
                className="block w-full text-center py-2.5 px-4 rounded-lg bg-[#A900A9] text-white text-xs font-bold"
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
