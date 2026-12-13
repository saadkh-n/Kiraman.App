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
          background: 'linear-gradient(145deg, #071A12 0%, #0D2E20 55%, #06120D 100%)',
          borderRadius: '38px',
          border: '4px solid #10B981',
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
            background: 'rgba(16, 185, 129, 0.16)',
            border: '3px solid #34D399',
            color: '#ECFDF5',
            fontSize: '54px',
            fontWeight: 800,
          }}
        >
          K
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: '10px',
            color: '#FBBF24',
            fontSize: '15px',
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
