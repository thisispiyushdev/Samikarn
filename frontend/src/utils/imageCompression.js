import imageCompression from 'browser-image-compression';

/**
 * Compresses an image file and returns a Base64 string.
 * @param {File} file - The image file to compress
 * @param {Object} options - Custom compression options
 * @returns {Promise<string>} - The base64 string of the compressed image
 */
export const compressAndConvertToBase64 = async (file, options = {}) => {
  const defaultOptions = {
    maxSizeMB: 0.4,           // Keep payloads compact and fast to load
    maxWidthOrHeight: 1600,   // Sharp display resolution
    useWebWorker: true,
    fileType: 'image/webp',
    initialQuality: 0.82,
    ...options
  };

  try {
    let compressedFile = file;
    // Only compress standard raster images
    if (['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      compressedFile = await imageCompression(file, defaultOptions);
    }
    
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(compressedFile);
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = (error) => reject(error);
    });
  } catch (error) {
    console.error('Error during image compression:', error);
    // Fallback: if compression fails for any reason, try converting the original file directly
    return new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.readAsDataURL(file);
      reader.onloadend = () => resolve(reader.result);
      reader.onerror = (e) => reject(e);
    });
  }
};

const loadImageElement = (file) =>
  new Promise((resolve, reject) => {
    const objectUrl = URL.createObjectURL(file);
    const img = new Image();
    img.onload = () => {
      URL.revokeObjectURL(objectUrl);
      resolve(img);
    };
    img.onerror = (err) => {
      URL.revokeObjectURL(objectUrl);
      reject(err);
    };
    img.src = objectUrl;
  });

/**
 * Converts any image file into a WebP data URL, preserving aspect ratio within max bounds.
 */
export const convertToWebP = async (
  file,
  { maxWidth = 1400, maxHeight = 1050, quality = 0.84 } = {}
) => {
  try {
    const img = await loadImageElement(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const scale = Math.min(1, maxWidth / srcW, maxHeight / srcH);
    const targetW = Math.max(1, Math.round(srcW * scale));
    const targetH = Math.max(1, Math.round(srcH * scale));

    const canvas = document.createElement('canvas');
    canvas.width = targetW;
    canvas.height = targetH;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(img, 0, 0, targetW, targetH);
    const dataUrl = canvas.toDataURL('image/webp', quality);
    if (dataUrl.startsWith('data:image/webp')) return dataUrl;
  } catch (err) {
    console.warn('Canvas WebP conversion fallback:', err);
  }
  return compressAndConvertToBase64(file, {
    maxSizeMB: 0.35,
    maxWidthOrHeight: Math.max(maxWidth, maxHeight),
    fileType: 'image/webp',
    initialQuality: quality,
  });
};

/**
 * Smart-crops any uploaded image into a uniform passport-size 4:5 WebP (default 600x750).
 * Biases vertical crops slightly toward the top so faces and heads stay framed cleanly.
 */
export const convertToPassportWebP = async (
  file,
  { width = 600, height = 750, quality = 0.86 } = {}
) => {
  try {
    const img = await loadImageElement(file);
    const srcW = img.naturalWidth || img.width;
    const srcH = img.naturalHeight || img.height;
    const targetRatio = width / height;
    const srcRatio = srcW / srcH;

    let sx = 0;
    let sy = 0;
    let sw = srcW;
    let sh = srcH;

    if (srcRatio > targetRatio) {
      // Landscape or wide photo -> crop width evenly from center
      sw = Math.round(srcH * targetRatio);
      sx = Math.round((srcW - sw) / 2);
    } else if (srcRatio < targetRatio) {
      // Tall portrait photo -> bias crop near top (18%) to keep head in frame
      sh = Math.round(srcW / targetRatio);
      sy = Math.round((srcH - sh) * 0.18);
    }

    const canvas = document.createElement('canvas');
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#f7f3ea';
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, sx, sy, sw, sh, 0, 0, width, height);

    const dataUrl = canvas.toDataURL('image/webp', quality);
    if (dataUrl.startsWith('data:image/webp')) return dataUrl;
  } catch (err) {
    console.warn('Passport WebP conversion fallback:', err);
  }
  return compressAndConvertToBase64(file, {
    maxSizeMB: 0.15,
    maxWidthOrHeight: height,
    fileType: 'image/webp',
    initialQuality: quality,
  });
};
