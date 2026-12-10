import React from 'react';
import { Instagram, MessageCircle } from 'lucide-react';

export default function Footer() {
  return (
    <footer
      id="envios"
      className="bg-dark-surface-container-lowest text-dark-on-surface-variant border-t border-dark-outline-variant mt-16"
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-start">
          {/* Identidad con Logo Oficial */}
          <div className="md:col-span-5 space-y-3">
            <img
              src="/images/logo-horizontal.png"
              alt="Mujeres del Tango"
              className="h-11 w-auto object-contain drop-shadow-[0_2px_12px_rgba(255,0,255,0.2)]"
            />
            <p className="text-dark-on-surface-variant text-sm leading-relaxed max-w-md">
              Tienda oficial de remeras temáticas inspiradas en las pioneras, letristas, cantantes, músicas y bailarinas de nuestra cultura ciudadana.
            </p>
          </div>

          {/* Atención & Envíos */}
          <div className="md:col-span-4 space-y-2.5">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-dark-secondary">
              Atención &amp; Envíos
            </h4>
            <ul className="flex flex-col gap-1.5 text-sm text-dark-on-surface-variant">
              <li>Administrado por Maris</li>
              <li>Envíos a todo el país</li>
              <li>Punto de retiro a coordinar</li>
              <li>Transferencia bancaria directa</li>
            </ul>
          </div>

          {/* Contacto Oficial */}
          <div className="md:col-span-3 space-y-2.5">
            <h4 className="text-[11px] font-semibold uppercase tracking-wider text-dark-secondary">
              Contacto Oficial
            </h4>
            <ul className="flex flex-col gap-1 text-sm text-dark-on-surface-variant">
              <li>WhatsApp: 343 543-9216</li>
              <li>
                Instagram:{' '}
                <a
                  href="https://www.instagram.com/mujeres.deltango/"
                  target="_blank"
                  rel="noreferrer"
                  className="text-dark-secondary hover:underline"
                >
                  @mujeres.deltango
                </a>
              </li>
            </ul>
            <div className="flex items-center gap-2 pt-2">
              <a
                href="https://www.instagram.com/mujeres.deltango/"
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg bg-dark-surface-container text-dark-on-surface hover:text-dark-primary hover:border-dark-primary border border-dark-outline-variant transition-colors"
                title="Instagram @mujeres.deltango"
              >
                <Instagram className="w-4 h-4" />
              </a>
              <a
                href="https://wa.me/5493435439216"
                target="_blank"
                rel="noreferrer"
                className="p-2.5 rounded-lg bg-dark-surface-container text-dark-on-surface hover:text-dark-secondary hover:border-dark-secondary border border-dark-outline-variant transition-colors"
                title="WhatsApp Maris"
              >
                <MessageCircle className="w-4 h-4" />
              </a>
            </div>
          </div>
        </div>
      </div>

      <div className="border-t border-dark-outline-variant">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex flex-col sm:flex-row items-center justify-between text-xs text-dark-on-surface-variant gap-2">
          <span>© {new Date().getFullYear()} Mujeres del Tango. Todos los derechos reservados.</span>
          <span className="font-mono text-[11px] text-dark-outline">Tienda Oficial · Edición Independiente</span>
        </div>
      </div>
    </footer>
  );
}
