/**
 * Image processing utilities
 * Provides background removal for icons and asset preloading with transparency cache.
 */

const iconCache = new Map<string, string>();
const iconElementCache = new Map<string, HTMLImageElement>();

/**
 * Remove solid / dark background from an icon image and return a transparent PNG data URL
 */
export async function getTransparentIconDataUrl(imageUrl: string): Promise<string> {
  if (iconCache.has(imageUrl)) {
    return iconCache.get(imageUrl)!;
  }

  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      try {
        const canvas = document.createElement('canvas');
        canvas.width = img.naturalWidth || img.width || 512;
        canvas.height = img.naturalHeight || img.height || 512;
        const ctx = canvas.getContext('2d', { willReadFrequently: true });

        if (!ctx) {
          resolve(imageUrl);
          return;
        }

        ctx.drawImage(img, 0, 0, canvas.width, canvas.height);
        const imageData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imageData.data;

        // Sample corner colors to determine background luminance
        const corners = [
          0, // top-left
          (canvas.width - 1) * 4, // top-right
          ((canvas.height - 1) * canvas.width) * 4, // bottom-left
          ((canvas.height - 1) * canvas.width + (canvas.width - 1)) * 4, // bottom-right
        ];

        let avgCornerLum = 0;
        for (const idx of corners) {
          const r = data[idx];
          const g = data[idx + 1];
          const b = data[idx + 2];
          avgCornerLum += 0.299 * r + 0.587 * g + 0.114 * b;
        }
        avgCornerLum /= 4;

        const isDarkBg = avgCornerLum < 128;

        // Process all pixels: remove background and smooth edges
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];
          const lum = 0.299 * r + 0.587 * g + 0.114 * b;

          if (isDarkBg) {
            // Dark / Black background removal
            const lowThreshold = 25;
            const highThreshold = 65;

            if (lum <= lowThreshold) {
              data[i + 3] = 0; // Fully transparent
            } else if (lum < highThreshold) {
              // Smooth alpha transition
              const alphaFactor = (lum - lowThreshold) / (highThreshold - lowThreshold);
              data[i + 3] = Math.round(alphaFactor * 255);
              // Color boost to prevent dark fringe
              data[i] = Math.min(255, Math.round(r * (1 + (1 - alphaFactor) * 0.5)));
              data[i + 1] = Math.min(255, Math.round(g * (1 + (1 - alphaFactor) * 0.5)));
              data[i + 2] = Math.min(255, Math.round(b * (1 + (1 - alphaFactor) * 0.5)));
            }
          } else {
            // Light / White background removal
            const highThreshold = 230;
            const lowThreshold = 190;

            if (lum >= highThreshold) {
              data[i + 3] = 0;
            } else if (lum > lowThreshold) {
              const alphaFactor = (highThreshold - lum) / (highThreshold - lowThreshold);
              data[i + 3] = Math.round(alphaFactor * 255);
            }
          }
        }

        ctx.putImageData(imageData, 0, 0);
        const transparentDataUrl = canvas.toDataURL('image/png');
        iconCache.set(imageUrl, transparentDataUrl);
        resolve(transparentDataUrl);
      } catch (err) {
        console.warn('Could not process icon transparency on canvas, fallback to raw url:', err);
        resolve(imageUrl);
      }
    };
    img.onerror = () => {
      resolve(imageUrl);
    };
    img.src = imageUrl;
  });
}

/**
 * Load processed transparent icon as an HTMLImageElement for canvas drawing
 */
export async function loadTransparentIconImage(imageUrl: string): Promise<HTMLImageElement> {
  if (iconElementCache.has(imageUrl)) {
    return iconElementCache.get(imageUrl)!;
  }

  const transparentUrl = await getTransparentIconDataUrl(imageUrl);

  return new Promise((resolve) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => {
      iconElementCache.set(imageUrl, img);
      resolve(img);
    };
    img.onerror = () => {
      resolve(img);
    };
    img.src = transparentUrl;
  });
}
