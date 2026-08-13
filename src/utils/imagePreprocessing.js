/**
 * Clean & High-Fidelity Image Preprocessing for Tesseract.js OCR
 * Preserves anti-aliasing while enhancing contrast and removing background noise.
 */

export async function preprocessImage(imageSource, options = {}) {
  const {
    targetWidth = 1600,
    contrastBoost = 1.35, // Balanced contrast boost
    brightness = 5
  } = options;

  return new Promise((resolve, reject) => {
    const img = new Image();

    img.onload = () => {
      // 1. Create Base Canvas with willReadFrequently hint for performance
      const canvas = document.createElement('canvas');
      const ctx = canvas.getContext('2d', { willReadFrequently: true });

      let width = img.width;
      let height = img.height;

      // Scale to optimal targetWidth (~1600px for clear font heights)
      if (width !== targetWidth && width > 0) {
        height = Math.round((height * targetWidth) / width);
        width = targetWidth;
      }

      canvas.width = width;
      canvas.height = height;

      ctx.drawImage(img, 0, 0, width, height);

      // 2. Extract ImageData
      const imageData = ctx.getImageData(0, 0, width, height);
      const data = imageData.data;

      // 3. Contrast & Grayscale Processing (preserving antialiasing)
      for (let i = 0; i < data.length; i += 4) {
        const r = data[i];
        const g = data[i + 1];
        const b = data[i + 2];

        // Standard Luminance Formula
        let gray = 0.299 * r + 0.587 * g + 0.114 * b;

        // Mild Contrast & Brightness Adjustment
        gray = contrastBoost * (gray - 128) + 128 + brightness;
        gray = Math.min(255, Math.max(0, gray));

        data[i] = gray;
        data[i + 1] = gray;
        data[i + 2] = gray;
      }

      ctx.putImageData(imageData, 0, 0);

      // Convert Canvas to Blob & DataURL
      canvas.toBlob((blob) => {
        const processedUrl = canvas.toDataURL('image/png');
        resolve({
          blob,
          dataUrl: processedUrl,
          width,
          height,
          canvas
        });
      }, 'image/png');
    };

    img.onerror = (err) => reject(err);

    // Set Image Source
    if (typeof imageSource === 'string') {
      img.src = imageSource;
    } else if (imageSource instanceof Blob || imageSource instanceof File) {
      img.src = URL.createObjectURL(imageSource);
    } else {
      reject(new Error('Format berkas gambar tidak valid'));
    }
  });
}
