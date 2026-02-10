import type { Metadata } from 'next';
import { Inter } from 'next/font/google';
import './globals.css';
import Navbar from '@/components/Navbar';
import Disclaimer from '@/components/Disclaimer';
import Providers from '@/context/Providers';

const inter = Inter({ subsets: ['latin'] });

export const metadata: Metadata = {
  title: 'Mock Season League - NFL Season Simulator',
  description: 'Simulate NFL seasons with friends and make prediction bets using virtual points. No real money involved.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="dark">
      <body className={`${inter.className} bg-gray-950 text-white min-h-screen`}>
        <Providers>
          <Navbar />
          <div className="max-w-7xl mx-auto px-4 py-3">
            <Disclaimer />
          </div>
          <main className="max-w-7xl mx-auto px-4 pb-12">
            {children}
          </main>
          <footer className="border-t border-gray-800 mt-12 py-6 text-center">
            <p className="text-gray-500 text-sm">Mock Season League &copy; {new Date().getFullYear()} - Virtual points only. No real money. For fun.</p>
          </footer>
        </Providers>
      </body>
    </html>
  );
}
