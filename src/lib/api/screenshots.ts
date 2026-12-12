const ALLOWED_MIME_TYPES = new Set(['image/jpeg', 'image/jpg', 'image/png', 'image/webp']);
const MAX_UPLOAD_BYTES = 5 * 1024 * 1024; // 5 MB

function escapeXml(value: string): string {
  return value
    .replaceAll('&', '&amp;')
    .replaceAll('<', '&lt;')
    .replaceAll('>', '&gt;')
    .replaceAll('"', '&quot;')
    .replaceAll("'", '&apos;');
}

/**
 * Generates a clean SVG payment proof image for seeded DEMO bookings.
 * Contains no real payment app logos and is clearly marked DEMO.
 */
export function generateMockPaymentScreenshotDataUrl(params: {
  amountInr: number;
  utr: string;
  upiId: string;
  dateLabel: string;
  guestName: string;
  bookingCode: string;
}): string {
  const formattedAmount = new Intl.NumberFormat('en-IN', {
    style: 'currency',
    currency: 'INR',
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  }).format(params.amountInr);

  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="720" height="900" viewBox="0 0 720 900" fill="none">
  <rect width="720" height="900" fill="#F8FAFC"/>
  <rect x="40" y="40" width="640" height="820" rx="28" fill="#FFFFFF" stroke="#E5E7EB" stroke-width="2"/>
  <rect x="40" y="40" width="640" height="108" rx="28" fill="#0B4A57"/>
  <rect x="40" y="120" width="640" height="28" fill="#0B4A57"/>
  <rect x="470" y="72" width="170" height="44" rx="22" fill="#FFC83D"/>
  <text x="555" y="101" text-anchor="middle" fill="#1A1A1A" font-family="Arial, sans-serif" font-size="18" font-weight="700">DEMO RECEIPT</text>
  <text x="84" y="96" fill="#FFFFFF" font-family="Arial, sans-serif" font-size="26" font-weight="700">UPI Payment Summary</text>
  <text x="84" y="126" fill="#D1FAE5" font-family="Arial, sans-serif" font-size="16">Sample screen for demo verification</text>

  <circle cx="360" cy="236" r="42" fill="#E8F5EE"/>
  <path d="M342 236L354 248L380 222" stroke="#168A4A" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/>
  <text x="360" y="318" text-anchor="middle" fill="#168A4A" font-family="Arial, sans-serif" font-size="22" font-weight="700">Payment Recorded (DEMO)</text>
  <text x="360" y="388" text-anchor="middle" fill="#1A1A1A" font-family="Arial, sans-serif" font-size="52" font-weight="700">${escapeXml(formattedAmount)}</text>
  <text x="360" y="424" text-anchor="middle" fill="#6B7280" font-family="Arial, sans-serif" font-size="18">Paid on ${escapeXml(params.dateLabel)}</text>

  <rect x="84" y="472" width="552" height="248" rx="18" fill="#F9FAFB" stroke="#E5E7EB"/>
  <text x="114" y="518" fill="#6B7280" font-family="Arial, sans-serif" font-size="16">Payee UPI ID</text>
  <text x="606" y="518" text-anchor="end" fill="#1A1A1A" font-family="Arial, sans-serif" font-size="18" font-weight="700">${escapeXml(params.upiId)}</text>
  <line x1="114" y1="540" x2="606" y2="540" stroke="#E5E7EB"/>

  <text x="114" y="582" fill="#6B7280" font-family="Arial, sans-serif" font-size="16">UTR Reference</text>
  <text x="606" y="582" text-anchor="end" fill="#1A1A1A" font-family="monospace" font-size="19" font-weight="700">${escapeXml(params.utr)}</text>
  <line x1="114" y1="604" x2="606" y2="604" stroke="#E5E7EB"/>

  <text x="114" y="646" fill="#6B7280" font-family="Arial, sans-serif" font-size="16">Booking Ref</text>
  <text x="606" y="646" text-anchor="end" fill="#1A1A1A" font-family="Arial, sans-serif" font-size="18" font-weight="700">${escapeXml(params.bookingCode)}</text>
  <line x1="114" y1="668" x2="606" y2="668" stroke="#E5E7EB"/>

  <text x="114" y="704" fill="#6B7280" font-family="Arial, sans-serif" font-size="16">Guest Name</text>
  <text x="606" y="704" text-anchor="end" fill="#1A1A1A" font-family="Arial, sans-serif" font-size="18" font-weight="700">${escapeXml(params.guestName)}</text>

  <text x="360" y="796" text-anchor="middle" fill="#B45309" font-family="Arial, sans-serif" font-size="18" font-weight="700">DEMO SCREENSHOT - NOT A REAL TRANSACTION</text>
</svg>`;

  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

/**
 * Validates (JPG/PNG/WebP, max 5 MB) and compresses an uploaded screenshot in the browser
 * to a JPEG data URL with a maximum width of 1000px so demo storage never overflows.
 */
export async function compressPaymentScreenshotFile(file: File, maxWidth = 1000): Promise<string> {
  if (typeof window === 'undefined') {
    throw new Error('Image processing is only available in the browser.');
  }
  const mime = file.type.toLowerCase();
  if (!ALLOWED_MIME_TYPES.has(mime)) {
    throw new Error('Please upload a JPG, PNG, or WebP screenshot.');
  }
  if (file.size > MAX_UPLOAD_BYTES) {
    throw new Error('Screenshot file must be 5 MB or smaller.');
  }

  const rawDataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') resolve(reader.result);
      else reject(new Error('Could not read selected image file.'));
    };
    reader.onerror = () => reject(new Error('Could not read selected image file.'));
    reader.readAsDataURL(file);
  });

  const img = await new Promise<HTMLImageElement>((resolve, reject) => {
    const image = new Image();
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Invalid image file. Please select another screenshot.'));
    image.src = rawDataUrl;
  });

  const scale = img.naturalWidth > maxWidth ? maxWidth / img.naturalWidth : 1;
  const targetWidth = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetHeight = Math.max(1, Math.round(img.naturalHeight * scale));

  const canvas = document.createElement('canvas');
  canvas.width = targetWidth;
  canvas.height = targetHeight;
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    return rawDataUrl;
  }

  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(0, 0, targetWidth, targetHeight);
  ctx.drawImage(img, 0, 0, targetWidth, targetHeight);

  return canvas.toDataURL('image/jpeg', 0.8);
}

/**
 * Compresses uploaded room gallery photos in the browser to <= 1600px JPEG
 * so room photo uploads stay sharp while respecting browser storage limits.
 */
export async function compressRoomPhotoFile(file: File): Promise<string> {
  return compressPaymentScreenshotFile(file, 1600);
}

/**
 * Compresses uploaded review or issue photos in the browser to <= 1000px JPEG.
 */
export async function compressReviewPhotoFile(file: File): Promise<string> {
  return compressPaymentScreenshotFile(file, 1000);
}
