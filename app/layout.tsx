import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#07110D',
};

export const metadata: Metadata = {
  title: 'Kiraman Escrow OS',
  description: 'Construction Escrow, BOQ Rate-Lock & Verified Proof-of-Delivery OS',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'black-translucent',
    title: 'Kiraman',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en" className="dark">
      <body className="min-h-dvh bg-[#07110D] text-slate-100 antialiased selection:bg-emerald-500/30 overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
