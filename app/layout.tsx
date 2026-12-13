import type { Metadata, Viewport } from 'next';
import './globals.css';

export const viewport: Viewport = {
  width: 'device-width',
  initialScale: 1,
  maximumScale: 1,
  userScalable: false,
  viewportFit: 'cover',
  themeColor: '#F5F5F7',
};

export const metadata: Metadata = {
  title: 'Kiraman Escrow OS',
  description: 'Construction Escrow, BOQ Rate-Lock & Verified Proof-of-Delivery OS',
  appleWebApp: {
    capable: true,
    statusBarStyle: 'default',
    title: 'Kiraman',
  },
};

export default function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  return (
    <html lang="en">
      <body className="min-h-dvh bg-[#F5F5F7] text-[#0A0A0A] antialiased selection:bg-black selection:text-white overflow-x-hidden">
        {children}
      </body>
    </html>
  );
}
