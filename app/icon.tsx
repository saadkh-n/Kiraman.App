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
          background: 'linear-gradient(145deg, #071A12 0%, #0D2E20 55%, #06120D 100%)',
          borderRadius: '110px',
          border: '10px solid #10B981',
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
            background: 'rgba(16, 185, 129, 0.16)',
            border: '8px solid #34D399',
            color: '#ECFDF5',
            fontSize: '150px',
            fontWeight: 800,
          }}
        >
          K
        </div>
        <div
          style={{
            display: 'flex',
            marginTop: '28px',
            color: '#FBBF24',
            fontSize: '42px',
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
