import QRCode from 'qrcode';
import { useEffect, useState } from 'react';

interface QrCodeCardProps {
  url: string;
  size?: number;
}

export function QrCodeCard({ url, size = 210 }: QrCodeCardProps) {
  const [dataUrl, setDataUrl] = useState<string>('');

  useEffect(() => {
    let active = true;
    void QRCode.toDataURL(url, {
      width: size,
      margin: 1,
      color: { dark: '#090c11', light: '#ffffff' },
    }).then((res) => {
      if (active) setDataUrl(res);
    });
    return () => {
      active = false;
    };
  }, [url, size]);

  if (!dataUrl) {
    return (
      <div className="qr-frame" style={{ width: size + 28, height: size + 28 }}>
        <span style={{ color: '#090c11', fontSize: '0.85rem' }}>產生 QR Code 中…</span>
      </div>
    );
  }

  return (
    <div className="qr-frame">
      <img src={dataUrl} alt={`加入房間 QR Code: ${url}`} width={size} height={size} />
    </div>
  );
}
