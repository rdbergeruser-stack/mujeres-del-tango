import type { Metadata } from 'next';
import localFont from 'next/font/local';
import './globals.css';
import Navbar from '@/components/Navbar';
import Footer from '@/components/Footer';
import { CartProvider } from '@/context/CartContext';

const bombing = localFont({
  src: '../fonts/BOMBING.ttf',
  variable: '--font-bombing',
  display: 'swap',
});

const montserrat = localFont({
  src: '../fonts/Montserrat-SemiBold.ttf',
  variable: '--font-montserrat',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Mujeres del Tango | Tienda Oficial de Remeras',
  description:
    'Tienda oficial de Mujeres del Tango. Remeras temáticas y homenajes a las grandes figuras de la música ciudadana: Tita Merello, Paquita Bernardo, María Nieves y más.',
  icons: {
    icon: '/images/logo-hat.png',
    shortcut: '/images/logo-hat.png',
    apple: '/images/logo-hat.png',
  },
};

export default function RootLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <html lang="es" className={`dark ${bombing.variable} ${montserrat.variable}`}>
      <head>
        <link rel="preconnect" href="https://fonts.googleapis.com" />
        <link rel="preconnect" href="https://fonts.gstatic.com" crossOrigin="anonymous" />
        <link
          href="https://fonts.googleapis.com/css2?family=Playfair+Display:wght@600;700&family=Poppins:wght@400;500;600;700&family=Red+Hat+Mono:wght@500;600&display=swap"
          rel="stylesheet"
        />
      </head>
      <body className="font-body bg-dark-surface text-dark-on-surface min-h-screen flex flex-col antialiased selection:bg-brand-magenta selection:text-dark-on-primary-container">
        <CartProvider>
          <Navbar />
          <main className="flex-1">{children}</main>
          <Footer />
        </CartProvider>
      </body>
    </html>
  );
}
