'use client';

import React, { useEffect, useState } from 'react';
import { useRouter } from 'next/navigation';
import { createClient } from '@/lib/supabase/client';
import { Remera, Collection, Profile, SliderImage } from '@/types/database';
import {
  formatCurrency,
  buildWhatsAppLink,
  formatDetailedAddress,
  parseDetailedAddress,
  getEmptyAddress,
  AddressData,
  deduplicateRemeras,
} from '@/lib/utils';
import { OFFICIAL_REMERAS, OFFICIAL_COLLECTIONS, DEFAULT_SLIDER_IMAGES } from '@/lib/constants';
import { useCart } from '@/context/CartContext';
import AddressForm from '@/components/AddressForm';
import RemeraGalleryModal from '@/components/RemeraGalleryModal';
import HeroSlider from '@/components/HeroSlider';
import {
  Search,
  ShoppingBag,
  ShoppingCart,
  CheckCircle2,
  Copy,
  Info,
  X,
  CreditCard,
  Truck,
  MapPin,
  AlertCircle,
  ZoomIn,
  Check,
} from 'lucide-react';

export default function HomePage() {
  const router = useRouter();
  const supabase = createClient();
  const { addItem } = useCart();

  const [remeras, setRemeras] = useState<Remera[]>(OFFICIAL_REMERAS);
  const [collections, setCollections] = useState<Collection[]>(OFFICIAL_COLLECTIONS);
  const [sliderImages, setSliderImages] = useState<SliderImage[]>(DEFAULT_SLIDER_IMAGES);
  const [currentUser, setCurrentUser] = useState<any>(null);
  const [userProfile, setUserProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  // Filtros
  const [selectedCategory, setSelectedCategory] = useState<string>('Todos');
  const [selectedCollection, setSelectedCollection] = useState<string>('Todas');
  const [selectedSizeFilter, setSelectedSizeFilter] = useState<string>('Todos');
  const [searchQuery, setSearchQuery] = useState<string>('');

  // Previsualización de color y talle por tarjeta
  const [cardSelectedColor, setCardSelectedColor] = useState<Record<string, string>>({});
  const [cardSelectedSize, setCardSelectedSize] = useState<Record<string, string>>({});
  const [addedToast, setAddedToast] = useState<string | null>(null);

  // Modal Colección
  const [activeCollectionModal, setActiveCollectionModal] = useState<Collection | null>(null);

  // Modal de Detalle de Producto y Zoom
  const [galleryModalRemera, setGalleryModalRemera] = useState<Remera | null>(null);
  const [galleryInitialColor, setGalleryInitialColor] = useState<string>('Blanco');
  const [galleryInitialSize, setGalleryInitialSize] = useState<string>('M');

  const handleOpenGallery = (remera: Remera, color?: string, size?: string) => {
    setGalleryModalRemera(remera);
    setGalleryInitialColor(color || cardSelectedColor[remera.id] || remera.colors[0] || 'Blanco');
    setGalleryInitialSize(size || cardSelectedSize[remera.id] || remera.sizes[0] || 'M');
  };

  // Modal de Compra Rápida
  const [checkoutRemera, setCheckoutRemera] = useState<Remera | null>(null);
  const [selectedSize, setSelectedSize] = useState<string>('M');
  const [selectedColor, setSelectedColor] = useState<string>('Blanco');
  const [quantity, setQuantity] = useState<number>(1);
  const [deliveryType, setDeliveryType] = useState<'envio' | 'retiro'>('envio');
  const [shippingAddress, setShippingAddress] = useState<string>('');
  const [shippingAddressData, setShippingAddressData] = useState<AddressData>(getEmptyAddress());
  const [referenceCode, setReferenceCode] = useState<string>('');
  const [orderNotes, setOrderNotes] = useState<string>('');
  const [submittingOrder, setSubmittingOrder] = useState<boolean>(false);
  const [orderSuccess, setOrderSuccess] = useState<any>(null);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  // Feedback copiar datos bancarios
  const [copiedAlias, setCopiedAlias] = useState(false);
  const [copiedCbu, setCopiedCbu] = useState(false);

  const bankAlias = process.env.NEXT_PUBLIC_BANK_ALIAS || 'mujeres.del.tango';
  const bankCbu = process.env.NEXT_PUBLIC_BANK_CBU || '0000003100012345678901';
  const bankHolder = process.env.NEXT_PUBLIC_BANK_HOLDER || 'Maris - Mujeres del Tango';
  const bankName = process.env.NEXT_PUBLIC_BANK_NAME || 'Banco Nación / Mercado Pago';

  useEffect(() => {
    async function loadInitialData() {
      try {
        setLoading(true);

        const [userRes, remerasRes, collectionsRes, sliderRes] = await Promise.all([
          supabase.auth.getUser().catch(() => ({ data: { user: null } })),
          fetch('/api/remeras').then((r) => r.json()).catch(() => ({ remeras: OFFICIAL_REMERAS })),
          supabase.from('tango_collections').select('*').order('name', { ascending: true }),
          fetch('/api/slider').then((r) => r.json()).catch(() => ({ slides: DEFAULT_SLIDER_IMAGES })),
        ]);

        const user = userRes?.data?.user;
        setCurrentUser(user);

        if (user) {
          supabase
            .from('tango_profiles')
            .select('*')
            .eq('id', user.id)
            .maybeSingle()
            .then(({ data: prof }) => {
              if (prof) {
                setUserProfile(prof as Profile);
                const addr = (prof as any).address || '';
                setShippingAddress(addr);
                setShippingAddressData(parseDetailedAddress(addr));
              }
            });
        }

        if (remerasRes?.remeras && remerasRes.remeras.length > 0) {
          setRemeras(deduplicateRemeras(remerasRes.remeras));
        } else {
          setRemeras(deduplicateRemeras(OFFICIAL_REMERAS));
        }

        if (collectionsRes?.data && collectionsRes.data.length > 0) {
          setCollections(collectionsRes.data);
        } else {
          setCollections(OFFICIAL_COLLECTIONS);
        }

        if (sliderRes?.slides && sliderRes.slides.length > 0) {
          setSliderImages(sliderRes.slides);
        } else {
          setSliderImages(DEFAULT_SLIDER_IMAGES);
        }
      } catch (err) {
        console.error('Error general cargando catálogo:', err);
        setRemeras(deduplicateRemeras(OFFICIAL_REMERAS));
        setCollections(OFFICIAL_COLLECTIONS);
      } finally {
        setLoading(false);
      }
    }

    loadInitialData();
  }, []);

  const categories = ['Todos', ...Array.from(new Set(remeras.map((r) => r.category).filter(Boolean)))];
  const sizeOptions = ['Todos', 'S', 'M', 'L', 'XL', 'XXL'];

  const filteredRemeras = remeras.filter((item) => {
    const matchesCategory = selectedCategory === 'Todos' || item.category === selectedCategory;
    const matchesCollection = selectedCollection === 'Todas' || item.collection_name === selectedCollection;
    const matchesSize = selectedSizeFilter === 'Todos' || item.sizes.includes(selectedSizeFilter);
    const matchesSearch =
      searchQuery.trim() === '' ||
      item.title.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (item.description && item.description.toLowerCase().includes(searchQuery.toLowerCase())) ||
      (item.collection_name && item.collection_name.toLowerCase().includes(searchQuery.toLowerCase()));

    return matchesCategory && matchesCollection && matchesSize && matchesSearch;
  });

  const getRemeraImageForColor = (item: Remera, color: string) => {
    const colorLower = color.toLowerCase();
    if (item.gallery_urls && item.gallery_urls.length > 0) {
      const match = item.gallery_urls.find((url) => {
        const u = url.toLowerCase();
        if (colorLower.includes('blanco') && u.includes('blanca')) return true;
        if (colorLower.includes('negro') && u.includes('negra')) return true;
        if (colorLower.includes('amarillo') && u.includes('amarilla')) return true;
        return false;
      });
      if (match) return match;
    }
    return item.image_url || '/images/hero-banner.jpg';
  };

  const handleAddToCart = (remera: Remera, color: string, size: string) => {
    addItem(remera, size, color, 1);
    setAddedToast(`Agregada "${remera.title}" (Talle ${size} · ${color}) al carrito`);
    setTimeout(() => setAddedToast(null), 3500);
  };

  const handleOpenCheckout = (remera: Remera, initialColor?: string, initialSize?: string) => {
    if (!currentUser) {
      router.push('/login?redirect=/');
      return;
    }
    const chosenColor = initialColor || cardSelectedColor[remera.id] || remera.colors[0] || 'Blanco';
    const chosenSize = initialSize || cardSelectedSize[remera.id] || remera.sizes[0] || 'M';
    setCheckoutRemera(remera);
    setSelectedSize(chosenSize);
    setSelectedColor(chosenColor);
    setQuantity(1);
    setReferenceCode('');
    setOrderNotes('');
    setOrderSuccess(null);
    setCheckoutError(null);
    if (userProfile?.address) {
      setShippingAddress(userProfile.address);
      setShippingAddressData(parseDetailedAddress(userProfile.address));
    } else {
      setShippingAddressData(getEmptyAddress());
    }
  };

  const handleCopy = (text: string, type: 'alias' | 'cbu') => {
    navigator.clipboard.writeText(text);
    if (type === 'alias') {
      setCopiedAlias(true);
      setTimeout(() => setCopiedAlias(false), 2000);
    } else {
      setCopiedCbu(true);
      setTimeout(() => setCopiedCbu(false), 2000);
    }
  };

  const handleSubmitOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setCheckoutError(null);

    if (!checkoutRemera || !selectedSize || !referenceCode.trim()) {
      setCheckoutError('Por favor completá el talle y el código de comprobante de pago.');
      return;
    }

    if (deliveryType === 'envio' && (!shippingAddressData.street.trim() || !shippingAddressData.number.trim())) {
      setCheckoutError('Por favor completá al menos la calle y el número para el envío.');
      return;
    }

    const finalShippingAddress = deliveryType === 'envio' ? formatDetailedAddress(shippingAddressData) : '';

    try {
      setSubmittingOrder(true);
      const res = await fetch('/api/notify-payment', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          remera_id: checkoutRemera.id,
          selected_size: selectedSize,
          selected_color: selectedColor,
          quantity,
          delivery_type: deliveryType,
          shipping_address: finalShippingAddress,
          reference_code: referenceCode,
          notes: orderNotes,
        }),
      });

      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Error al procesar pedido');
      }

      setOrderSuccess(data);
    } catch (err: any) {
      setCheckoutError(err.message || 'Ocurrió un error al registrar el pedido.');
    } finally {
      setSubmittingOrder(false);
    }
  };

  return (
    <div className="min-h-screen bg-dark-surface text-dark-on-surface pb-16">
      {/* Toast flotante de carrito */}
      {addedToast && (
        <div className="fixed bottom-5 right-5 z-50 flex items-center gap-3 px-4 py-3 rounded-xl bg-dark-surface-container-highest border border-dark-secondary text-dark-on-surface text-xs font-medium shadow-2xl">
          <Check className="w-4 h-4 text-dark-secondary shrink-0" />
          <span>{addedToast}</span>
          <a
            href="/carrito"
            className="ml-2 px-2.5 py-1 rounded-lg bg-dark-primary-container text-dark-on-primary-container font-bold shrink-0"
          >
            Ver carrito
          </a>
        </div>
      )}

      {/* HERO EDITORIAL (Stitch 12 columnas) */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-6 sm:pt-8">
        <div className="rounded-3xl overflow-hidden border border-dark-outline-variant bg-dark-surface-container-low">
          <div className="grid grid-cols-1 lg:grid-cols-12 items-stretch">
            {/* Columna izquierda: Identidad y CTA */}
            <div className="lg:col-span-5 p-6 sm:p-8 lg:p-10 flex flex-col justify-between gap-6">
              <div className="space-y-4">
                <span className="inline-flex w-fit items-center gap-2 px-3.5 py-1 rounded-full bg-dark-surface-container-high text-dark-secondary text-[11px] font-semibold tracking-wide">
                  <span className="w-1.5 h-1.5 rounded-full bg-brand-magenta" />
                  Tienda Oficial · Remeras de Colección
                </span>

                <h1 className="font-display text-3xl sm:text-5xl font-bold text-dark-on-surface leading-[1.1] tracking-tight text-balance">
                  Actitud porteña en cada estampa
                </h1>

                <p className="text-sm sm:text-base text-dark-on-surface-variant leading-relaxed">
                  Remeras de autor inspiradas en las voces, compositoras, bandoneonistas y bailarinas que hicieron historia en la música ciudadana.
                </p>
              </div>

              <div className="space-y-4">
                <div className="flex flex-wrap items-center gap-3">
                  <a
                    href="#catalogo"
                    className="inline-flex items-center justify-center px-6 py-3 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container font-semibold text-sm hover:opacity-90 transition-opacity"
                  >
                    Explorar catálogo
                  </a>
                  <span className="text-xs font-semibold text-dark-on-surface-variant">
                    Envíos a todo el país
                  </span>
                </div>

                {/* Chips con las figuras homenajeadas */}
                <div id="homenajeadas" className="pt-2 border-t border-dark-outline-variant/60">
                  <span className="text-[11px] font-semibold uppercase tracking-wider text-dark-secondary block mb-2">
                    Homenajeadas
                  </span>
                  <div className="flex flex-wrap gap-1.5">
                    {collections.map((coll) => (
                      <button
                        key={coll.name}
                        type="button"
                        onClick={() => setActiveCollectionModal(coll)}
                        className="px-2.5 py-1 rounded-full text-[11px] font-medium bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:border-dark-secondary hover:text-dark-secondary transition-colors inline-flex items-center gap-1"
                      >
                        <span>{coll.name}</span>
                        <Info className="w-3 h-3 opacity-70" />
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </div>

            {/* Columna derecha: Fotografía editorial + placa informativa */}
            <div className="lg:col-span-7 relative min-h-[260px] sm:min-h-[380px] bg-dark-surface-container">
              <img
                src="/slider/slide-1.jpg"
                alt="Colección Mujeres del Tango — editorial callejero"
                className="w-full h-full object-cover"
              />
              <div className="absolute bottom-4 left-4 right-4 sm:bottom-6 sm:left-6 sm:right-6 flex items-center justify-between gap-4 px-5 py-3.5 rounded-xl bg-dark-surface-container-lowest/90 backdrop-blur-md border border-dark-outline-variant">
                <div className="flex flex-col">
                  <span className="text-sm font-semibold text-dark-on-surface">
                    Colección 2026 · Edición Limitada
                  </span>
                  <span className="text-xs text-dark-on-surface-variant">
                    Algodón peinado 24/1 · Talles S al XXL
                  </span>
                </div>
                <span className="font-mono text-lg sm:text-xl font-semibold tabular-nums text-dark-primary shrink-0">
                  $ 28.000
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* CARRUSEL DE FOTOS REALES (MAZO APILADO RASGADO 1.91:1) */}
      <HeroSlider
        slides={sliderImages}
        onSelectLinkedRemera={(remeraTitle) => {
          const match = remeras.find(
            (r) => r.title.toLowerCase() === remeraTitle.toLowerCase()
          );
          if (match) {
            handleOpenGallery(match);
          }
        }}
      />

      {/* CATÁLOGO PRINCIPAL (Stitch) */}
      <section id="catalogo" className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mt-14 space-y-6">
        {/* Encabezado de sección */}
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-dark-outline-variant pb-4">
          <div className="space-y-1">
            <h2 className="font-headline text-2xl sm:text-4xl font-bold text-dark-on-surface">
              Remeras Oficiales
            </h2>
            <p className="text-sm text-dark-on-surface-variant">
              Elegí tu modelo y talle. Sumá al carrito o confirmá tu pedido por transferencia con envío inmediato.
            </p>
          </div>
          <span className="w-fit font-mono text-xs tabular-nums px-3.5 py-1.5 rounded-full bg-dark-surface-container-high text-dark-secondary border border-dark-outline-variant">
            {filteredRemeras.length} modelos
          </span>
        </div>

        {/* Barra de Búsqueda y Filtros (12 columnas) */}
        <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-center">
          <div className="md:col-span-6 relative flex items-center rounded-[10px] bg-dark-surface-container-low border border-dark-outline-variant focus-within:border-dark-secondary transition-colors">
            <Search className="w-4 h-4 ml-3.5 text-dark-on-surface-variant shrink-0" />
            <input
              type="search"
              placeholder="Buscar por artista (Tita, Paquita, María Nieves)..."
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              className="w-full bg-transparent border-0 px-3 py-2.5 text-sm text-dark-on-surface placeholder:text-dark-on-surface-variant/70 focus:outline-none"
            />
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedCollection}
              onChange={(e) => setSelectedCollection(e.target.value)}
              className="w-full rounded-[10px] bg-dark-surface-container-low border border-dark-outline-variant px-3.5 py-2.5 text-sm text-dark-on-surface focus:outline-none focus:border-dark-secondary"
            >
              <option value="Todas">Todas las Homenajeadas</option>
              {collections.map((c) => (
                <option key={c.name} value={c.name}>
                  {c.name}
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              value={selectedSizeFilter}
              onChange={(e) => setSelectedSizeFilter(e.target.value)}
              className="w-full rounded-[10px] bg-dark-surface-container-low border border-dark-outline-variant px-3.5 py-2.5 text-sm text-dark-on-surface focus:outline-none focus:border-dark-secondary"
            >
              {sizeOptions.map((sz) => (
                <option key={sz} value={sz}>
                  {sz === 'Todos' ? 'Todos los Talles (S – XXL)' : `Talle ${sz}`}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* Chips de Categorías */}
        <div className="flex items-center gap-2 overflow-x-auto pb-1 no-scrollbar" role="group" aria-label="Filtrar por categoría">
          {categories.map((cat) => {
            const isActive = selectedCategory === cat;
            return (
              <button
                key={cat}
                type="button"
                onClick={() => setSelectedCategory(cat)}
                className={`px-4 py-2 rounded-full whitespace-nowrap text-xs font-semibold transition-colors ${
                  isActive
                    ? 'bg-dark-primary-container text-dark-on-primary-container'
                    : 'bg-dark-surface-container-low text-dark-on-surface-variant border border-dark-outline-variant hover:bg-dark-surface-container-high hover:text-dark-on-surface'
                }`}
              >
                {cat}
              </button>
            );
          })}
        </div>

        {/* Grilla de Productos (3 columnas editoriales) */}
        {filteredRemeras.length === 0 ? (
          <div className="text-center py-16 bg-dark-surface-container-low rounded-2xl border border-dark-outline-variant p-8">
            <p className="text-sm text-dark-on-surface-variant">
              No encontramos remeras con los filtros seleccionados.
            </p>
            <button
              type="button"
              onClick={() => {
                setSelectedCategory('Todos');
                setSelectedCollection('Todas');
                setSelectedSizeFilter('Todos');
                setSearchQuery('');
              }}
              className="mt-4 px-5 py-2.5 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container text-xs font-semibold"
            >
              Limpiar filtros
            </button>
          </div>
        ) : (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6 items-stretch">
            {filteredRemeras.map((item) => {
              const currentCardColor = cardSelectedColor[item.id] || item.colors[0] || 'Blanco';
              const currentCardSize = cardSelectedSize[item.id] || item.sizes[0] || 'M';
              const displayImage = getRemeraImageForColor(item, currentCardColor);

              return (
                <article
                  key={item.id}
                  className="group flex flex-col h-full overflow-hidden rounded-2xl bg-dark-surface-container-low border border-dark-outline-variant hover:border-dark-primary transition-colors"
                >
                  {/* Imagen limpia con acceso discreto a zoom / detalle */}
                  <div
                    onClick={() => handleOpenGallery(item, currentCardColor, currentCardSize)}
                    className="relative aspect-square w-full bg-dark-surface-container overflow-hidden cursor-pointer"
                  >
                    <img
                      src={displayImage}
                      alt={item.title}
                      loading="lazy"
                      decoding="async"
                      className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-[1.03]"
                    />

                    <button
                      type="button"
                      aria-label="Ver estampa en detalle"
                      className="absolute top-3 right-3 px-2.5 py-1.5 rounded-full bg-dark-surface-container-lowest/90 border border-dark-outline-variant text-dark-on-surface text-[11px] font-semibold inline-flex items-center gap-1 opacity-90 sm:opacity-0 group-hover:opacity-100 transition-opacity"
                    >
                      <ZoomIn className="w-3.5 h-3.5 text-dark-secondary" />
                      <span>Ver estampa</span>
                    </button>
                  </div>

                  {/* Contenido de tarjeta */}
                  <div className="p-5 flex flex-col flex-1 justify-between gap-4">
                    <div className="space-y-3">
                      <header className="flex items-center justify-between gap-2 text-[11px] font-semibold">
                        <span className="uppercase tracking-wider text-dark-secondary">
                          {item.category}
                        </span>
                        <span className="text-dark-on-surface-variant">
                          {item.colors.join(' · ')}
                        </span>
                      </header>

                      <div
                        onClick={() => handleOpenGallery(item, currentCardColor, currentCardSize)}
                        className="cursor-pointer space-y-1.5"
                      >
                        <h3 className="font-title text-lg font-semibold text-dark-on-surface group-hover:text-dark-primary transition-colors leading-snug">
                          {item.title}
                        </h3>
                        <p className="text-xs text-dark-on-surface-variant line-clamp-2 leading-relaxed">
                          {item.description}
                        </p>
                      </div>

                      {/* Selectores rápidos de color y talle */}
                      <div className="space-y-2 pt-1">
                        {item.colors.length > 1 && (
                          <div className="flex items-center gap-1.5 flex-wrap">
                            {item.colors.map((col) => {
                              const isSelected = currentCardColor === col;
                              return (
                                <button
                                  key={col}
                                  type="button"
                                  onClick={() =>
                                    setCardSelectedColor({ ...cardSelectedColor, [item.id]: col })
                                  }
                                  className={`px-2.5 py-1 rounded-md text-[11px] font-semibold border transition-colors ${
                                    isSelected
                                      ? 'border-dark-primary bg-dark-surface-container-high text-dark-primary'
                                      : 'border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface-variant hover:text-dark-on-surface'
                                  }`}
                                >
                                  {col}
                                </button>
                              );
                            })}
                          </div>
                        )}

                        <div className="flex items-center gap-1.5 flex-wrap">
                          {item.sizes.map((s) => {
                            const isSelected = currentCardSize === s;
                            return (
                              <button
                                key={s}
                                type="button"
                                onClick={() =>
                                  setCardSelectedSize({ ...cardSelectedSize, [item.id]: s })
                                }
                                className={`px-2.5 py-1 rounded-md text-[11px] font-mono font-semibold border transition-colors ${
                                  isSelected
                                    ? 'border-dark-secondary bg-dark-surface-container text-dark-secondary'
                                    : 'border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface-variant hover:border-dark-secondary'
                                }`}
                              >
                                {s}
                              </button>
                            );
                          })}
                        </div>
                      </div>
                    </div>

                    {/* Pie de tarjeta: Precio + Acciones */}
                    <footer className="pt-4 border-t border-dark-outline-variant flex items-center justify-between gap-2">
                      <div className="flex flex-col">
                        <span className="text-[11px] text-dark-on-surface-variant">
                          Transferencia
                        </span>
                        <span className="font-mono text-lg font-semibold tabular-nums text-dark-on-surface">
                          {formatCurrency(item.price)}
                        </span>
                      </div>

                      <div className="flex items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleAddToCart(item, currentCardColor, currentCardSize)}
                          title="Sumar al carrito"
                          className="p-2.5 rounded-[10px] border border-dark-outline-variant bg-dark-surface-container hover:border-dark-secondary text-dark-secondary transition-colors"
                        >
                          <ShoppingCart className="w-4 h-4" />
                        </button>

                        {currentUser ? (
                          <button
                            type="button"
                            onClick={() => handleOpenCheckout(item, currentCardColor, currentCardSize)}
                            className="px-4 py-2.5 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 font-semibold text-xs inline-flex items-center gap-1.5 transition-opacity"
                          >
                            <ShoppingBag className="w-3.5 h-3.5" />
                            <span>Comprar</span>
                          </button>
                        ) : (
                          <a
                            href="/login?redirect=/"
                            className="px-3.5 py-2.5 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 font-semibold text-xs transition-opacity"
                          >
                            Ingresá para comprar
                          </a>
                        )}
                      </div>
                    </footer>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* MODAL COLECCIÓN / HOMENAJE */}
      {activeCollectionModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm">
          <div className="bg-dark-surface-container-low rounded-2xl max-w-md w-full overflow-hidden border border-dark-outline-variant shadow-2xl">
            {activeCollectionModal.avatar_url && (
              <div className="h-44 w-full bg-dark-surface-container overflow-hidden relative">
                <img
                  src={activeCollectionModal.avatar_url}
                  alt={activeCollectionModal.name}
                  loading="lazy"
                  decoding="async"
                  className="w-full h-full object-cover"
                />
                <div className="absolute inset-0 bg-gradient-to-t from-dark-surface-container-low to-transparent" />
              </div>
            )}
            <div className="p-6 space-y-3">
              <div className="flex items-center justify-between">
                <span className="text-[11px] uppercase font-semibold text-dark-secondary tracking-wider">
                  Figura Homenajeada
                </span>
                <button
                  onClick={() => setActiveCollectionModal(null)}
                  className="p-1.5 rounded-lg text-dark-on-surface-variant hover:text-dark-on-surface bg-dark-surface-container border border-dark-outline-variant"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <h3 className="font-headline text-2xl font-bold text-dark-on-surface">
                {activeCollectionModal.name}
              </h3>

              <p className="text-sm text-dark-on-surface-variant leading-relaxed">
                {activeCollectionModal.bio}
              </p>

              <div className="pt-4 flex justify-between items-center border-t border-dark-outline-variant">
                <span className="text-xs text-dark-outline">{activeCollectionModal.instagram}</span>
                <button
                  onClick={() => {
                    setSelectedCollection(activeCollectionModal.name);
                    setActiveCollectionModal(null);
                  }}
                  className="px-4 py-2 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container text-xs font-semibold hover:opacity-90"
                >
                  Ver sus remeras
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* MODAL DETALLE DE PRODUCTO, ZOOM Y GUÍA DE TALLES (Stitch) */}
      {galleryModalRemera && (
        <RemeraGalleryModal
          remera={galleryModalRemera}
          initialColor={galleryInitialColor}
          initialSize={galleryInitialSize}
          collections={collections}
          currentUser={currentUser}
          onClose={() => setGalleryModalRemera(null)}
          onAddToCart={(rem, color, size) => handleAddToCart(rem, color, size)}
          onOpenCheckout={(rem, color, size) => handleOpenCheckout(rem, color, size)}
          onViewCollection={(coll) => {
            setGalleryModalRemera(null);
            setActiveCollectionModal(coll);
          }}
        />
      )}

      {/* MODAL CHECKOUT RÁPIDO & TRANSFERENCIA */}
      {checkoutRemera && (
        <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/80 backdrop-blur-md overflow-y-auto">
          <div className="bg-dark-surface-container-low rounded-2xl max-w-lg w-full overflow-hidden border border-dark-outline-variant shadow-2xl my-8">
            <div className="p-5 border-b border-dark-outline-variant flex items-center justify-between bg-dark-surface-container-lowest">
              <div className="flex items-center gap-3">
                <img
                  src={getRemeraImageForColor(checkoutRemera, selectedColor)}
                  alt={checkoutRemera.title}
                  loading="lazy"
                  decoding="async"
                  className="w-12 h-12 rounded-lg object-cover border border-dark-outline-variant"
                />
                <div>
                  <h4 className="font-semibold text-dark-on-surface text-sm">
                    {checkoutRemera.title}
                  </h4>
                  <p className="text-xs font-mono text-dark-primary font-semibold">
                    {formatCurrency(checkoutRemera.price * quantity)}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setCheckoutRemera(null)}
                className="p-1.5 rounded-lg text-dark-on-surface-variant hover:text-dark-on-surface bg-dark-surface-container border border-dark-outline-variant"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {orderSuccess ? (
              <div className="p-6 space-y-4 text-center">
                <div className="w-14 h-14 bg-dark-primary-container rounded-full flex items-center justify-center mx-auto text-dark-on-primary-container">
                  <CheckCircle2 className="w-8 h-8" />
                </div>
                <h3 className="font-headline text-2xl font-bold text-dark-on-surface">
                  ¡Aviso de Compra Enviado!
                </h3>
                <p className="text-xs text-dark-on-surface-variant">
                  Registramos tu pedido correctamente. Maris verificará la transferencia y preparará tu remera.
                </p>

                <div className="bg-dark-surface-container p-4 rounded-xl border border-dark-outline-variant text-xs text-left space-y-1.5 text-dark-on-surface-variant">
                  <p>
                    <strong className="text-dark-on-surface">Comprobante:</strong>{' '}
                    <span className="font-mono text-dark-secondary">{referenceCode}</span>
                  </p>
                  <p>
                    <strong className="text-dark-on-surface">Modelo:</strong> {checkoutRemera.title}
                  </p>
                  <p>
                    <strong className="text-dark-on-surface">Talle:</strong> {selectedSize} |{' '}
                    <strong className="text-dark-on-surface">Color:</strong> {selectedColor}
                  </p>
                  <p>
                    <strong className="text-dark-on-surface">Total:</strong>{' '}
                    <span className="font-mono">{formatCurrency(checkoutRemera.price * quantity)}</span>
                  </p>
                  <p>
                    <strong className="text-dark-on-surface">Entrega:</strong>{' '}
                    {deliveryType === 'envio'
                      ? shippingAddress || formatDetailedAddress(shippingAddressData)
                      : 'Punto de Retiro'}
                  </p>
                </div>

                <div className="space-y-2 pt-2">
                  <a
                    href={buildWhatsAppLink(
                      '5493435439216',
                      `Hola Maris, acabo de realizar la compra de la remera '${checkoutRemera.title}' (Talle ${selectedSize}, Color ${selectedColor}). Mi comprobante de pago es: ${referenceCode}.`
                    )}
                    target="_blank"
                    rel="noreferrer"
                    className="w-full py-3 px-4 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container text-xs font-bold flex items-center justify-center gap-2 hover:opacity-90"
                  >
                    <span>Notificar a Maris por WhatsApp</span>
                  </a>

                  <button
                    onClick={() => {
                      setCheckoutRemera(null);
                      router.push('/mis-compras');
                    }}
                    className="w-full py-2.5 px-4 rounded-[10px] bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface text-xs font-medium hover:bg-dark-surface-container-high"
                  >
                    Ver mis pedidos
                  </button>
                </div>
              </div>
            ) : (
              <form onSubmit={handleSubmitOrder} className="p-5 space-y-4">
                {/* Talle y Color */}
                <div className="space-y-3.5">
                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-dark-on-surface">
                        Elegí tu talle:
                      </label>
                      <span className="text-xs font-mono font-semibold text-dark-secondary">
                        Talle {selectedSize}
                      </span>
                    </div>
                    <div className="grid grid-cols-5 gap-2">
                      {checkoutRemera.sizes.map((sz) => {
                        const isSelected = selectedSize === sz;
                        return (
                          <button
                            key={sz}
                            type="button"
                            onClick={() => setSelectedSize(sz)}
                            className={`py-2 px-2 rounded-lg border font-mono text-xs font-semibold transition-colors ${
                              isSelected
                                ? 'border-2 border-dark-secondary bg-dark-surface-container text-dark-secondary'
                                : 'border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface-variant hover:border-dark-secondary'
                            }`}
                          >
                            {sz}
                          </button>
                        );
                      })}
                    </div>
                  </div>

                  <div>
                    <div className="flex items-center justify-between mb-1.5">
                      <label className="block text-xs font-semibold text-dark-on-surface">
                        Elegí el color:
                      </label>
                      <span className="text-xs font-semibold text-dark-primary">{selectedColor}</span>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      {checkoutRemera.colors.map((col) => {
                        const isSelected = selectedColor === col;
                        return (
                          <button
                            key={col}
                            type="button"
                            onClick={() => setSelectedColor(col)}
                            className={`flex-1 py-2 px-3 rounded-lg border text-xs font-semibold transition-colors ${
                              isSelected
                                ? 'border-2 border-dark-primary bg-dark-surface-container text-dark-primary'
                                : 'border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface-variant hover:border-dark-primary'
                            }`}
                          >
                            {col}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                </div>

                {/* Modalidad de entrega */}
                <div>
                  <label className="block text-xs font-semibold text-dark-on-surface mb-1.5">
                    Modalidad de entrega:
                  </label>
                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      onClick={() => setDeliveryType('envio')}
                      className={`p-2.5 rounded-lg border text-left flex items-center gap-2 text-xs font-semibold ${
                        deliveryType === 'envio'
                          ? 'border-2 border-dark-secondary bg-dark-surface-container text-dark-on-surface'
                          : 'border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface-variant'
                      }`}
                    >
                      <Truck className="w-4 h-4 text-dark-secondary" />
                      <span>Envío a Domicilio</span>
                    </button>

                    <button
                      type="button"
                      onClick={() => setDeliveryType('retiro')}
                      className={`p-2.5 rounded-lg border text-left flex items-center gap-2 text-xs font-semibold ${
                        deliveryType === 'retiro'
                          ? 'border-2 border-dark-secondary bg-dark-surface-container text-dark-on-surface'
                          : 'border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface-variant'
                      }`}
                    >
                      <MapPin className="w-4 h-4 text-dark-secondary" />
                      <span>Punto de Retiro</span>
                    </button>
                  </div>

                  {deliveryType === 'envio' && (
                    <div className="mt-3">
                      <AddressForm
                        value={shippingAddressData}
                        onChange={(data) => {
                          setShippingAddressData(data);
                          setShippingAddress(formatDetailedAddress(data));
                        }}
                        required
                        compact
                      />
                    </div>
                  )}
                </div>

                {/* Datos bancarios */}
                <div className="p-4 rounded-xl bg-dark-surface-container border border-dark-outline-variant space-y-2.5 text-xs text-dark-on-surface-variant">
                  <div className="flex items-center gap-1.5 font-semibold text-dark-secondary uppercase text-[11px] tracking-wider">
                    <CreditCard className="w-4 h-4" />
                    <span>Datos bancarios · {bankHolder}</span>
                  </div>
                  <p>
                    <strong className="text-dark-on-surface">Entidad:</strong> {bankName}
                  </p>

                  <div className="flex items-center justify-between bg-dark-surface-container-lowest p-2.5 rounded-lg border border-dark-outline-variant">
                    <span className="font-mono text-dark-on-surface">
                      Alias: <strong>{bankAlias}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(bankAlias, 'alias')}
                      className="text-xs text-dark-secondary hover:underline flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedAlias ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>

                  <div className="flex items-center justify-between bg-dark-surface-container-lowest p-2.5 rounded-lg border border-dark-outline-variant">
                    <span className="font-mono text-dark-on-surface">
                      CBU: <strong>{bankCbu}</strong>
                    </span>
                    <button
                      type="button"
                      onClick={() => handleCopy(bankCbu, 'cbu')}
                      className="text-xs text-dark-secondary hover:underline flex items-center gap-1"
                    >
                      <Copy className="w-3.5 h-3.5" />
                      <span>{copiedCbu ? 'Copiado' : 'Copiar'}</span>
                    </button>
                  </div>
                </div>

                {/* Código de comprobante */}
                <div>
                  <label className="block text-xs font-semibold text-dark-on-surface mb-1">
                    Número de Comprobante / Referencia <span className="text-dark-primary">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    placeholder="Ej: 123456789 o código de operación"
                    value={referenceCode}
                    onChange={(e) => setReferenceCode(e.target.value)}
                    className="w-full p-2.5 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-xs text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
                  />
                </div>

                {/* Observaciones */}
                <div>
                  <label className="block text-xs font-medium text-dark-on-surface-variant mb-1">
                    Aclaraciones para Maris (Opcional):
                  </label>
                  <input
                    type="text"
                    placeholder="Ej: Si podés entregármela un sábado a la tarde"
                    value={orderNotes}
                    onChange={(e) => setOrderNotes(e.target.value)}
                    className="w-full p-2 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-xs text-dark-on-surface placeholder:text-dark-on-surface-variant/60 focus:outline-none focus:border-dark-secondary"
                  />
                </div>

                {checkoutError && (
                  <div className="p-3.5 rounded-xl bg-dark-error-container border border-dark-error text-dark-on-error-container text-xs flex items-center gap-2.5">
                    <AlertCircle className="w-4 h-4 shrink-0" />
                    <span>{checkoutError}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={submittingOrder}
                  className="w-full py-3 px-4 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 disabled:opacity-50 font-semibold text-xs flex items-center justify-center gap-2 transition-opacity"
                >
                  {submittingOrder ? (
                    <div className="w-4 h-4 border-2 border-dark-on-primary-container border-t-transparent rounded-full animate-spin" />
                  ) : (
                    <>
                      <CheckCircle2 className="w-4 h-4" />
                      <span>Confirmar Compra ({formatCurrency(checkoutRemera.price * quantity)})</span>
                    </>
                  )}
                </button>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
