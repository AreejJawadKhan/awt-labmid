import type { Metadata } from 'next';
import Footer from '@/components/Footer';
import NavBar from '@/components/NavBar';
import Providers from '@/components/Providers';
import '@fontsource-variable/inter';
import './globals.css';

export const metadata: Metadata = {
  title: 'CUI Campus Resource Booking',
  description: 'Borrow lab equipment at COMSATS University Islamabad',
};

// No cookies() or headers() here: that would force every page to render dynamically.
export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en">
      <body className="flex min-h-screen flex-col bg-slate-50 font-sans text-slate-900 antialiased">
        <Providers>
          <NavBar />
          <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
          <Footer />
        </Providers>
      </body>
    </html>
  );
}
