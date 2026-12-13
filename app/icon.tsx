import { ImageResponse } from 'next/og';

export const size = { width: 512, height: 512 };
export const contentType = 'image/png';

export default function Icon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          justifyContent: 'center',
          background: '#0A0A0A',
          borderRadius: '112px',
          border: '8px solid #27272A',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '250px',
            height: '250px',
            borderRadius: '64px',
            background: '#FFFFFF',
            color: '#0A0A0A',
            fontSize: '152px',
            fontWeight: 900,
          }}
        >
          K
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: '28px',
            color: '#FFFFFF',
            fontSize: '40px',
            fontWeight: 700,
            letterSpacing: '8px',
          }}
        >
          KIRAMAN
        </div>
      </div>
    ),
    { ...size }
  );
}
