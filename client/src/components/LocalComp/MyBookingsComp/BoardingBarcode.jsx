import QRCode from 'qrcode';
import { encodePassToken } from '../../../services/bookingApi';

const qrSvgCache = new Map();
const QR_MARGIN = 2;

function getQrSvgData(url) {
  const cached = qrSvgCache.get(url);
  if (cached) return cached;

  const { size, data } = QRCode.create(url, { errorCorrectionLevel: 'L' }).modules;
  let path = '';
  for (let y = 0; y < size; y += 1) {
    let x = 0;
    while (x < size) {
      if (data[y * size + x]) {
        const start = x;
        while (x < size && data[y * size + x]) x += 1;
        path += `M${start + QR_MARGIN} ${y + QR_MARGIN}h${x - start}v1h-${x - start}z`;
      } else {
        x += 1;
      }
    }
  }

  const result = { viewBoxSize: size + QR_MARGIN * 2, path };
  qrSvgCache.set(url, result);
  return result;
}

export default function BoardingBarcode({
  booking,
  token: customToken,
  boxClassName = 'mb-bp-qr-box',
  imgClassName = 'mb-bp-qr',
}) {
  const token = customToken || encodePassToken(booking);
  const baseUrl = import.meta.env.VITE_PUBLIC_APP_URL || window.location.origin;
  const passUrl = `${baseUrl}/boarding-pass?t=${encodeURIComponent(token)}`;
  const { viewBoxSize, path } = getQrSvgData(passUrl);

  return (
    <div className={boxClassName} title={`Scan boarding pass ${booking.pnr}`}>
      <svg
        viewBox={`0 0 ${viewBoxSize} ${viewBoxSize}`}
        className={imgClassName}
        role="img"
        aria-label={`QR code for boarding pass ${booking.pnr}`}
        shapeRendering="crispEdges"
      >
        <rect width={viewBoxSize} height={viewBoxSize} fill="#ffffff" />
        <path d={path} fill="#000000" />
      </svg>
    </div>
  );
}
