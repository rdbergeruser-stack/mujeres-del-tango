'use client';

import React, { useState, Suspense } from 'react';
import { useRouter, useSearchParams } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { usernameToInternalEmail, formatDetailedAddress, getEmptyAddress, AddressData } from '@/lib/utils';
import AddressForm from '@/components/AddressForm';
import { ArrowLeft, AlertCircle, Eye, EyeOff, LogIn, UserPlus } from 'lucide-react';

function LoginForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const redirectPath = searchParams?.get('redirect') || '/';

  const supabase = createClient();

  const [activeTab, setActiveTab] = useState<'login' | 'register'>('login');
  const [loading, setLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [showPassword, setShowPassword] = useState(false);

  // Campos Login (Usuario y Contraseña)
  const [loginUser, setLoginUser] = useState('');
  const [loginPassword, setLoginPassword] = useState('');

  // Campos Registro
  const [regFullName, setRegFullName] = useState('');
  const [regUsername, setRegUsername] = useState('');
  const [regPassword, setRegPassword] = useState('');
  const [regPhone, setRegPhone] = useState('');
  const [regAddressData, setRegAddressData] = useState<AddressData>(getEmptyAddress());

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const cleanUser = loginUser.trim().toLowerCase();
      const internalEmail = usernameToInternalEmail(cleanUser);

      const { data, error } = await supabase.auth.signInWithPassword({
        email: internalEmail,
        password: loginPassword,
      });

      if (error) {
        if (error.message.includes('Invalid login credentials')) {
          throw new Error('Usuario o contraseña incorrectos.');
        }
        throw error;
      }

      if (data.user) {
        const { data: profile } = await supabase
          .from('tango_profiles')
          .select('role, must_change_password')
          .eq('id', data.user.id)
          .maybeSingle();

        if ((profile as any)?.must_change_password) {
          router.push('/cambiar-clave');
          return;
        }

        if ((profile as any)?.role === 'admin' || data.user.email?.toLowerCase().includes('maris')) {
          router.push('/admin');
        } else {
          router.push(redirectPath);
        }
        router.refresh();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'Error al iniciar sesión.');
    } finally {
      setLoading(false);
    }
  };

  const handleRegister = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);
    setLoading(true);

    try {
      const cleanUser = regUsername.trim().toLowerCase().replace(/[^a-z0-9._-]/g, '');
      const formattedAddress = formatDetailedAddress(regAddressData);

      const res = await fetch('/api/auth/register', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          full_name: regFullName,
          username: cleanUser,
          password: regPassword,
          phone: regPhone,
          address: formattedAddress,
          detailed_address: regAddressData,
        }),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.error || 'Error al crear la cuenta');

      const internalEmail = usernameToInternalEmail(cleanUser);
      const { error: signInError } = await supabase.auth.signInWithPassword({
        email: internalEmail,
        password: regPassword,
      });

      if (signInError) {
        setActiveTab('login');
        setLoginUser(cleanUser);
        setErrorMessage('Cuenta creada. Iniciá sesión con tu usuario y contraseña.');
      } else {
        router.push(redirectPath);
        router.refresh();
      }
    } catch (err: any) {
      setErrorMessage(err.message || 'No se pudo completar el registro.');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="w-full max-w-md space-y-5">
      <a
        href="/"
        className="inline-flex items-center gap-1.5 text-xs font-semibold text-dark-secondary hover:underline"
      >
        <ArrowLeft className="w-4 h-4" />
        <span>Volver al catálogo</span>
      </a>

      <section className="w-full p-6 sm:p-8 rounded-3xl bg-dark-surface-container-low border border-dark-outline-variant flex flex-col gap-6">
        {/* Encabezado Editorial con Logo Oficial */}
        <div className="space-y-2 text-center">
          <img
            src="/images/logo-horizontal.png"
            alt="Mujeres del Tango"
            className="h-12 mx-auto object-contain drop-shadow-[0_2px_14px_rgba(255,0,255,0.25)] mb-1"
          />
          <h1 className="font-headline text-3xl font-bold text-dark-on-surface">
            {activeTab === 'login' ? 'Ingresá a tu cuenta' : 'Creá tu cuenta'}
          </h1>
          <p className="text-sm text-dark-on-surface-variant">
            Guardá tu carrito, seguí tu envío y confirmá tu compra con Maris.
          </p>
        </div>

        {/* Toggle Ingresar / Crear cuenta (Stitch) */}
        <div
          className="grid grid-cols-2 p-1 rounded-xl bg-dark-surface-container border border-dark-outline-variant"
          role="tablist"
          aria-label="Tipo de acceso"
        >
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'login'}
            onClick={() => {
              setActiveTab('login');
              setErrorMessage(null);
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'login'
                ? 'bg-dark-surface-container-highest text-dark-on-surface'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            Ingresar
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={activeTab === 'register'}
            onClick={() => {
              setActiveTab('register');
              setErrorMessage(null);
            }}
            className={`py-2 rounded-lg text-xs font-semibold transition-colors ${
              activeTab === 'register'
                ? 'bg-dark-surface-container-highest text-dark-on-surface'
                : 'text-dark-on-surface-variant hover:text-dark-on-surface'
            }`}
          >
            Crear cuenta
          </button>
        </div>

        {errorMessage && (
          <div className="p-3.5 rounded-xl bg-dark-error-container border border-dark-error text-dark-on-error-container text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {activeTab === 'login' ? (
          <form onSubmit={handleLogin} className="space-y-4">
            <div className="space-y-1.5">
              <label htmlFor="login-user" className="block text-xs font-semibold text-dark-on-surface">
                Usuario
              </label>
              <input
                id="login-user"
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="Tu usuario"
                value={loginUser}
                onChange={(e) => setLoginUser(e.target.value)}
                className="w-full rounded-[10px] bg-dark-surface-container border border-dark-outline-variant px-3.5 py-2.5 text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
              />
            </div>

            <div className="space-y-1.5">
              <label htmlFor="login-pass" className="block text-xs font-semibold text-dark-on-surface">
                Contraseña
              </label>
              <div className="relative flex items-center">
                <input
                  id="login-pass"
                  type={showPassword ? 'text' : 'password'}
                  required
                  placeholder="••••••••"
                  value={loginPassword}
                  onChange={(e) => setLoginPassword(e.target.value)}
                  className="w-full rounded-[10px] bg-dark-surface-container border border-dark-outline-variant pl-3.5 pr-11 py-2.5 text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 p-1.5 text-dark-on-surface-variant hover:text-dark-on-surface"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-5 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 disabled:opacity-50 font-semibold text-sm flex items-center justify-center gap-2 transition-opacity"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-dark-on-primary-container border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <LogIn className="w-4 h-4" />
                  <span>Ingresar y continuar</span>
                </>
              )}
            </button>
          </form>
        ) : (
          <form onSubmit={handleRegister} className="space-y-3.5">
            <div className="space-y-1">
              <label className="block text-xs font-semibold text-dark-on-surface">
                Nombre y apellido <span className="text-dark-primary">*</span>
              </label>
              <input
                type="text"
                required
                placeholder="Nombre y apellido"
                value={regFullName}
                onChange={(e) => setRegFullName(e.target.value)}
                className="w-full rounded-[10px] bg-dark-surface-container border border-dark-outline-variant px-3.5 py-2.5 text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-dark-on-surface">
                Nombre de usuario <span className="text-dark-primary">*</span>
              </label>
              <input
                type="text"
                required
                autoCapitalize="none"
                autoCorrect="off"
                placeholder="Elegí tu nombre de usuario"
                value={regUsername}
                onChange={(e) => setRegUsername(e.target.value)}
                className="w-full rounded-[10px] bg-dark-surface-container border border-dark-outline-variant px-3.5 py-2.5 text-sm font-mono text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
              />
              <span className="text-[11px] text-dark-on-surface-variant block">
                Será tu usuario para ingresar a la tienda (sin correos ni spam).
              </span>
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-dark-on-surface">
                WhatsApp / Teléfono
              </label>
              <input
                type="tel"
                placeholder="Ej: 11 2345 6789"
                value={regPhone}
                onChange={(e) => setRegPhone(e.target.value)}
                className="w-full rounded-[10px] bg-dark-surface-container border border-dark-outline-variant px-3.5 py-2.5 text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
              />
            </div>

            <div className="pt-1">
              <label className="block text-xs font-semibold text-dark-on-surface mb-1.5">
                Dirección de Envío (Opcional)
              </label>
              <AddressForm
                value={regAddressData}
                onChange={setRegAddressData}
                compact
              />
            </div>

            <div className="space-y-1">
              <label className="block text-xs font-semibold text-dark-on-surface">
                Contraseña (mínimo 6 caracteres) <span className="text-dark-primary">*</span>
              </label>
              <div className="relative flex items-center">
                <input
                  type={showPassword ? 'text' : 'password'}
                  required
                  minLength={6}
                  placeholder="••••••••"
                  value={regPassword}
                  onChange={(e) => setRegPassword(e.target.value)}
                  className="w-full rounded-[10px] bg-dark-surface-container border border-dark-outline-variant pl-3.5 pr-11 py-2.5 text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Ocultar contraseña' : 'Mostrar contraseña'}
                  className="absolute right-2.5 p-1.5 text-dark-on-surface-variant hover:text-dark-on-surface"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <button
              type="submit"
              disabled={loading}
              className="w-full mt-2 py-3.5 px-5 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 disabled:opacity-50 font-semibold text-sm flex items-center justify-center gap-2 transition-opacity"
            >
              {loading ? (
                <div className="w-4 h-4 border-2 border-dark-on-primary-container border-t-transparent rounded-full animate-spin" />
              ) : (
                <>
                  <UserPlus className="w-4 h-4" />
                  <span>Crear cuenta y continuar</span>
                </>
              )}
            </button>
          </form>
        )}
      </section>
    </div>
  );
}

export default function LoginPage() {
  return (
    <div className="min-h-[calc(100vh-140px)] flex items-center justify-center p-4 sm:p-6 bg-dark-surface">
      <Suspense fallback={<div className="text-dark-on-surface-variant text-sm">Cargando...</div>}>
        <LoginForm />
      </Suspense>
    </div>
  );
}
