'use client';

import React, { useState, useRef } from 'react';
import { Remera, Collection } from '@/types/database';
import { formatCurrency, buildWhatsAppLink } from '@/lib/utils';
import {
  X,
  ZoomIn,
  ZoomOut,
  ShoppingBag,
  ShoppingCart,
  MessageCircle,
  Info,
  CheckCircle2,
  Ruler,
  Move,
} from 'lucide-react';

interface RemeraGalleryModalProps {
  remera: Remera | null;
  initialColor?: string;
  initialSize?: string;
  collections?: Collection[];
  currentUser?: any;
  onClose: () => void;
  onAddToCart?: (remera: Remera, color: string, size: string) => void;
  onOpenCheckout: (remera: Remera, color: string, size: string) => void;
  onViewCollection?: (collection: Collection) => void;
}

const SIZE_GUIDE = [
  { size: 'S', width: 48, length: 68 },
  { size: 'M', width: 51, length: 70 },
  { size: 'L', width: 54, length: 73 },
  { size: 'XL', width: 57, length: 76 },
  { size: 'XXL', width: 60, length: 78 },
];

export default function RemeraGalleryModal({
  remera,
  initialColor,
  initialSize,
  collections = [],
  currentUser,
  onClose,
  onAddToCart,
  onOpenCheckout,
  onViewCollection,
}: RemeraGalleryModalProps) {
  if (!remera) return null;

  const [selectedColor, setSelectedColor] = useState<string>(
    initialColor || remera.colors[0] || 'Blanco'
  );
  const [selectedSize, setSelectedSize] = useState<string>(
    initialSize || remera.sizes[0] || 'M'
  );
  const [showSizeGuide, setShowSizeGuide] = useState<boolean>(false);

  // Estados de Zoom
  const [isZoomed, setIsZoomed] = useState<boolean>(false);
  const [zoomLevel, setZoomLevel] = useState<number>(2.4);
  const [zoomPosition, setZoomPosition] = useState<{ x: number; y: number }>({ x: 50, y: 50 });

  const imageContainerRef = useRef<HTMLDivElement>(null);

  const getCurrentImage = () => {
    const colorLower = selectedColor.toLowerCase();
    if (remera.gallery_urls && remera.gallery_urls.length > 0) {
      const match = remera.gallery_urls.find((url) => {
        const u = url.toLowerCase();
        if (colorLower.includes('blanco') && u.includes('blanca')) return true;
        if (colorLower.includes('negro') && u.includes('negra')) return true;
        if (colorLower.includes('amarillo') && u.includes('amarilla')) return true;
        return false;
      });
      if (match) return match;
    }
    return remera.image_url || '/images/hero-banner.jpg';
  };

  const handleMouseMove = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current) return;
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((e.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((e.clientY - rect.top) / rect.height) * 100));
    setZoomPosition({ x, y });
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!imageContainerRef.current || e.touches.length === 0) return;
    const touch = e.touches[0];
    const rect = imageContainerRef.current.getBoundingClientRect();
    const x = Math.max(0, Math.min(100, ((touch.clientX - rect.left) / rect.width) * 100));
    const y = Math.max(0, Math.min(100, ((touch.clientY - rect.top) / rect.height) * 100));
    setZoomPosition({ x, y });
  };

  const toggleZoom = (e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    setIsZoomed((prev) => !prev);
  };

  const activeCollection = collections.find((c) => c.name === remera.collection_name);
  const currentDisplayImage = getCurrentImage();

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/85 backdrop-blur-md overflow-y-auto">
      <div className="bg-dark-surface rounded-3xl max-w-5xl w-full border border-dark-outline-variant shadow-2xl overflow-hidden my-auto">
        {/* Barra superior limpia (sin colisionar con etiquetas) */}
        <div className="flex items-center justify-between px-5 sm:px-7 py-3.5 bg-dark-surface-container-lowest border-b border-dark-outline-variant">
          <span className="text-xs font-medium text-dark-on-surface-variant truncate">
            Catálogo Oficial / {remera.category}
            {remera.collection_name ? ` / ${remera.collection_name}` : ''}
          </span>
          <button
            type="button"
            onClick={onClose}
            aria-label="Cerrar detalle"
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-dark-surface-container border border-dark-outline-variant text-dark-on-surface-variant hover:text-dark-on-surface text-xs font-semibold transition-colors"
          >
            <X className="w-4 h-4" />
            <span>Cerrar</span>
          </button>
        </div>

        {/* Contenido 2 Columnas (Stitch) */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 p-5 sm:p-7 items-start">
          {/* Columna izquierda: Foto limpia con Zoom discreto + Selector de Color */}
          <div className="lg:col-span-6 flex flex-col gap-4">
            <div
              ref={imageContainerRef}
              onClick={() => toggleZoom()}
              onMouseMove={handleMouseMove}
              onTouchMove={handleTouchMove}
              className={`relative aspect-square w-full rounded-2xl overflow-hidden bg-dark-surface-container-low border border-dark-outline-variant select-none ${
                isZoomed ? 'cursor-move' : 'cursor-zoom-in'
              }`}
            >
              <img
                src={currentDisplayImage}
                alt={remera.title}
                decoding="async"
                style={
                  isZoomed
                    ? {
                        transformOrigin: `${zoomPosition.x}% ${zoomPosition.y}%`,
                        transform: `scale(${zoomLevel})`,
                        transition: 'transform 0.1s ease-out',
                      }
                    : {
                        transform: 'scale(1)',
                        transition: 'transform 0.22s cubic-bezier(0.2, 0, 0, 1)',
                      }
                }
                className="w-full h-full object-cover pointer-events-none"
              />

              {/* Botón discreto de Zoom en esquina superior derecha */}
              <button
                type="button"
                onClick={toggleZoom}
                aria-label={isZoomed ? 'Salir del zoom' : 'Ampliar estampa'}
                className="absolute top-3.5 right-3.5 inline-flex items-center justify-center w-10 h-10 rounded-full border border-dark-outline-variant bg-dark-surface-container-lowest/90 text-dark-on-surface hover:bg-dark-surface-container-high transition-colors"
              >
                {isZoomed ? <ZoomOut className="w-4 h-4" /> : <ZoomIn className="w-4 h-4" />}
              </button>

              {isZoomed && (
                <div className="absolute bottom-3 left-3 bg-dark-surface-container-lowest/90 backdrop-blur-md px-3 py-1.5 rounded-lg border border-dark-secondary/50 text-[11px] text-dark-secondary flex items-center gap-1.5 pointer-events-none">
                  <Move className="w-3.5 h-3.5" />
                  <span>Mové el cursor para explorar la estampa</span>
                </div>
              )}
            </div>

            {/* Selector de Color */}
            <div className="flex flex-wrap items-center justify-between gap-3 p-4 rounded-xl bg-dark-surface-container-low border border-dark-outline-variant">
              <span className="text-xs font-semibold text-dark-on-surface-variant">
                Color disponible
              </span>
              <div className="flex items-center gap-2 flex-wrap">
                {remera.colors.map((color) => {
                  const isSelected = selectedColor === color;
                  const cLower = color.toLowerCase();
                  const dotBg = cLower.includes('negro')
                    ? 'bg-zinc-900'
                    : cLower.includes('amarillo')
                      ? 'bg-amber-400'
                      : 'bg-white';
                  return (
                    <button
                      key={color}
                      type="button"
                      onClick={() => {
                        setSelectedColor(color);
                        setIsZoomed(false);
                      }}
                      className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-lg border text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'border-dark-secondary bg-dark-surface-container text-dark-on-surface'
                          : 'border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface-variant hover:border-dark-secondary'
                      }`}
                    >
                      <span className={`w-3.5 h-3.5 rounded-full border border-dark-outline ${dotBg}`} />
                      <span>{color}</span>
                    </button>
                  );
                })}
              </div>
            </div>
          </div>

          {/* Columna derecha: Ficha editorial, Guía de talles y CTAs */}
          <div className="lg:col-span-6 flex flex-col gap-5 p-6 rounded-2xl bg-dark-surface-container-low border border-dark-outline-variant">
            {/* Etiquetas de categoría y colección */}
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-1 rounded-full bg-dark-surface-container-high text-dark-secondary text-[11px] font-semibold uppercase tracking-wider">
                {remera.category}
              </span>
              {remera.collection_name && (
                <button
                  type="button"
                  onClick={() => {
                    if (activeCollection && onViewCollection) {
                      onViewCollection(activeCollection);
                    }
                  }}
                  className="px-3 py-1 rounded-full border border-dark-outline-variant text-dark-on-surface-variant hover:border-dark-primary hover:text-dark-primary text-[11px] font-semibold inline-flex items-center gap-1 transition-colors"
                >
                  <span>Colección: {remera.collection_name}</span>
                  <Info className="w-3 h-3" />
                </button>
              )}
            </div>

            {/* Título Playfair y Precio tabular */}
            <div className="space-y-2">
              <h2 className="font-headline text-2xl sm:text-3xl font-bold text-dark-on-surface leading-tight">
                {remera.title}
              </h2>
              <div className="flex items-baseline gap-2.5">
                <span className="font-mono text-2xl font-semibold tabular-nums text-dark-on-surface">
                  {formatCurrency(remera.price)}
                </span>
                <span className="text-xs text-dark-on-surface-variant">
                  por transferencia bancaria
                </span>
              </div>
            </div>

            {/* Acerca de este diseño */}
            <div className="p-4 rounded-xl bg-dark-surface-container border border-dark-outline-variant space-y-1.5">
              <span className="text-[11px] font-semibold uppercase tracking-wider text-dark-primary block">
                Acerca de este diseño
              </span>
              <p className="text-sm text-dark-on-surface-variant leading-relaxed">
                {remera.description}
              </p>
            </div>

            {/* Selector de Talle + Guía de Talles desplegable */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between gap-2">
                <span className="text-xs font-semibold text-dark-on-surface">
                  Elegí tu talle
                </span>
                <button
                  type="button"
                  onClick={() => setShowSizeGuide((prev) => !prev)}
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-dark-secondary hover:underline"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>{showSizeGuide ? 'Ocultar guía de talles' : 'Guía de talles'}</span>
                </button>
              </div>

              <div className="grid grid-cols-5 gap-2" role="radiogroup" aria-label="Talle de remera">
                {remera.sizes.map((s) => {
                  const isSelected = selectedSize === s;
                  return (
                    <button
                      key={s}
                      type="button"
                      role="radio"
                      aria-checked={isSelected}
                      onClick={() => setSelectedSize(s)}
                      className={`py-2.5 rounded-lg font-mono text-xs font-semibold transition-colors ${
                        isSelected
                          ? 'border-2 border-dark-secondary bg-dark-surface-container text-dark-secondary'
                          : 'border border-dark-outline-variant bg-dark-surface-container-lowest text-dark-on-surface hover:border-dark-secondary'
                      }`}
                    >
                      {s}
                    </button>
                  );
                })}
              </div>

              {showSizeGuide && (
                <div className="mt-2 p-3.5 rounded-xl bg-dark-surface-container border border-dark-outline-variant">
                  <div className="grid grid-cols-3 gap-1 text-[11px] font-semibold text-dark-secondary pb-2 border-b border-dark-outline-variant">
                    <span>Talle</span>
                    <span>Ancho (cm)</span>
                    <span>Largo (cm)</span>
                  </div>
                  <div className="divide-y divide-dark-outline-variant/40 font-mono text-xs text-dark-on-surface-variant tabular-nums">
                    {SIZE_GUIDE.map((row) => (
                      <div key={row.size} className="grid grid-cols-3 gap-1 py-1.5">
                        <span className="font-semibold text-dark-on-surface">{row.size}</span>
                        <span>{row.width}</span>
                        <span>{row.length}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}
            </div>

            {/* Checklist de calidad */}
            <ul className="space-y-1.5 text-xs text-dark-on-surface-variant">
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-dark-secondary shrink-0" />
                <span>Remera 100% algodón peinado 24/1 de primera calidad.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-dark-secondary shrink-0" />
                <span>Estampa digital de alta durabilidad y definición.</span>
              </li>
              <li className="flex items-center gap-2">
                <CheckCircle2 className="w-4 h-4 text-dark-secondary shrink-0" />
                <span>Envíos a todo el país o punto de retiro acordado con Maris.</span>
              </li>
            </ul>

            {/* Acciones jerárquicas */}
            <div className="space-y-2.5 pt-4 border-t border-dark-outline-variant">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                {onAddToCart && (
                  <button
                    type="button"
                    onClick={() => {
                      onAddToCart(remera, selectedColor, selectedSize);
                      onClose();
                    }}
                    className="w-full py-3 px-4 rounded-[10px] border border-dark-secondary bg-dark-surface-container text-dark-secondary hover:bg-dark-surface-container-high font-semibold text-xs flex items-center justify-center gap-2 transition-colors"
                  >
                    <ShoppingCart className="w-4 h-4" />
                    <span>Agregar al carrito</span>
                  </button>
                )}

                {currentUser ? (
                  <button
                    type="button"
                    onClick={() => {
                      onClose();
                      onOpenCheckout(remera, selectedColor, selectedSize);
                    }}
                    className="w-full py-3 px-4 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 font-semibold text-xs flex items-center justify-center gap-2 transition-opacity"
                  >
                    <ShoppingBag className="w-4 h-4" />
                    <span>Comprar ahora</span>
                  </button>
                ) : (
                  <a
                    href="/login?redirect=/"
                    className="w-full py-3 px-4 rounded-[10px] bg-dark-primary-container text-dark-on-primary-container hover:opacity-90 font-semibold text-xs flex items-center justify-center transition-opacity"
                  >
                    Ingresá para comprar
                  </a>
                )}
              </div>

              <a
                href={buildWhatsAppLink(
                  '5493435439216',
                  `Hola Maris, estoy viendo en la tienda la remera '${remera.title}' (Talle ${selectedSize}, Color ${selectedColor}). Me gustaría consultarte por este modelo.`
                )}
                target="_blank"
                rel="noreferrer"
                className="w-full py-2.5 px-4 rounded-[10px] border border-dark-outline-variant bg-dark-surface-container hover:bg-dark-surface-container-high text-dark-on-surface text-xs font-semibold flex items-center justify-center gap-2 transition-colors"
              >
                <MessageCircle className="w-4 h-4 text-dark-secondary" />
                <span>Consultar a Maris por WhatsApp</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
