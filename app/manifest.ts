import type { MetadataRoute } from 'next';

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: 'Kiraman Escrow OS',
    short_name: 'Kiraman',
    description: 'Construction Escrow, BOQ Rate-Lock & GPS Verified Proof-of-Delivery OS',
    start_url: '/',
    display: 'standalone',
    background_color: '#07110D',
    theme_color: '#07110D',
    orientation: 'portrait',
    icons: [
      {
        src: '/apple-icon',
        sizes: '180x180',
        type: 'image/png',
      },
      {
        src: '/icon',
        sizes: '512x512',
        type: 'image/png',
      },
    ],
  };
}
