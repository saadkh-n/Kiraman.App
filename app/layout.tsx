import type { Metadata } from 'next';
import { Inter, Noto_Nastaliq_Urdu } from 'next/font/google';
import './globals.css';

const inter = Inter({
  subsets: ['latin'],
  variable: '--font-inter',
  display: 'swap',
});

const notoUrdu = Noto_Nastaliq_Urdu({
  subsets: ['arabic'],
  weight: ['400', '600', '700'],
  variable: '--font-urdu',
  display: 'swap',
});

export const metadata: Metadata = {
  title: 'Kiraman — Construction Procurement & Escrow',
  description: 'Programmable construction escrow, BOQ rate-locks, 64-bit dHash PoD, and hardware GPS geofencing.',
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className={`${inter.variable} ${notoUrdu.variable}`}>
      <body className="bg-[#F5F5F7] text-[#0F172A] antialiased selection:bg-emerald-500/20">
        {children}
      </body>
    </html>
  );
}