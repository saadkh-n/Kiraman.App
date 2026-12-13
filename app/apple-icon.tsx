import { ImageResponse } from 'next/og';

export const size = { width: 180, height: 180 };
export const contentType = 'image/png';

export default function AppleIcon() {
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
          borderRadius: '40px',
          border: '3px solid #27272A',
        }}
      >
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            width: '92px',
            height: '92px',
            borderRadius: '24px',
            background: '#FFFFFF',
            color: '#0A0A0A',
            fontSize: '56px',
            fontWeight: 900,
          }}
        >
          K
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: '10px',
            color: '#FFFFFF',
            fontSize: '14px',
            fontWeight: 700,
            letterSpacing: '3px',
          }}
        >
          KIRAMAN
        </div>
      </div>
    ),
    { ...size }
  );
}
