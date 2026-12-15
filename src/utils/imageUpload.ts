const ALLOWED_RASTER_MIME_TYPES = new Set(['image/png', 'image/jpeg', 'image/webp']);
const MAX_UPLOAD_FILE_BYTES = 5 * 1024 * 1024;
const MAX_DATA_URL_CHARS = 460_000;

export function isSafeRasterDataUrl(url: string | undefined | null): boolean {
  if (typeof url !== 'string') return false;
  const trimmed = url.trim();
  if (!trimmed || trimmed.length > MAX_DATA_URL_CHARS) return false;
  return /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/.test(trimmed);
}

export async function compressRasterImageToDataUrl(
  file: File,
  options?: {
    maxDim?: number;
    preferPng?: boolean;
    label?: string;
  },
): Promise<string> {
  const label = options?.label ?? 'image';
  const maxDim = options?.maxDim ?? 760;
  const preferPng = options?.preferPng ?? false;

  if (!ALLOWED_RASTER_MIME_TYPES.has(file.type)) {
    throw new Error(`Please upload a PNG, JPG, or WebP ${label}.`);
  }
  if (file.size > MAX_UPLOAD_FILE_BYTES) {
    throw new Error(`Selected ${label} must be smaller than 5 MB.`);
  }

  const objectUrl = URL.createObjectURL(file);
  try {
    const img = await new Promise<HTMLImageElement>((resolve, reject) => {
      const el = new Image();
      el.onload = () => resolve(el);
      el.onerror = () => reject(new Error(`Unable to read the selected ${label}.`));
      el.src = objectUrl;
    });

    const sourceW = img.width || maxDim;
    const sourceH = img.height || maxDim;
    const scale = Math.min(1, maxDim / Math.max(sourceW, sourceH));
    const width = Math.max(64, Math.round(sourceW * scale));
    const height = Math.max(64, Math.round(sourceH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error(`Browser canvas is unavailable for ${label} processing.`);
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, width, height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(img, 0, 0, width, height);

    let dataUrl = preferPng
      ? canvas.toDataURL('image/png')
      : canvas.toDataURL('image/jpeg', 0.86);

    if (dataUrl.length > MAX_DATA_URL_CHARS) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.75);
    }
    if (dataUrl.length > MAX_DATA_URL_CHARS) {
      dataUrl = canvas.toDataURL('image/jpeg', 0.6);
    }
    if (dataUrl.length > MAX_DATA_URL_CHARS || !isSafeRasterDataUrl(dataUrl)) {
      throw new Error(`Compressed ${label} is still too large. Please try a smaller crop.`);
    }
    return dataUrl;
  } finally {
    URL.revokeObjectURL(objectUrl);
  }
}
