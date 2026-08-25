import { TemplateCalibrationConfig } from '../types';

// The Official Opera Formação template URL (Fixed Background Model)
export const OFFICIAL_TEMPLATE_URL = 'https://i.ibb.co/mVLC9m23/Gemini-Generated-Image-mtgzibmtgzibmtgz.jpg';
export const LOCAL_TEMPLATE_FALLBACK = '/template-opera.jpg';

// The Official City Icon URL (will be processed with background removal for full transparency)
export const OFFICIAL_CITY_ICON_URL = 'https://i.ibb.co/W4ZX93pB/Gemini-Generated-Image-290ihk290ihk290i.jpg';

export const STORAGE_KEY_CALIBRATION = 'opera_template_calibration_v6';

/**
 * DEFAULT FACTORY CALIBRATION CONFIGURATION
 * Exact coordinates for Opera Formação Official Fixed Template
 * Template Resolution: 1080 x 1350 (4:5 proportion)
 */
export const DEFAULT_CALIBRATION_CONFIG: TemplateCalibrationConfig = {
  version: 6,
  updatedAt: new Date().toISOString(),
  template: {
    originalWidth: 1080,
    originalHeight: 1350,
    imageUrl: OFFICIAL_TEMPLATE_URL,
  },
  date: {
    leftPercent: 2.8,
    topPercent: 3.6,
    widthPercent: 19.5,
    heightPercent: 4.8,
    fontSize: 26,
    fontWeight: '900',
    letterSpacing: 1.2,
    textAlign: 'center',
  },
  // NOME DA CIDADE COM FUNDINHO TEMA ÓPERA (Parte Inferior)
  city: {
    xPercent: 50.0, // Centro horizontal
    yPercent: 82.5, // Posição na parte inferior (abaixo do slot de mídia)
    fontSize: 26, // Tamanho da fonte em px
    fontWeight: '900',
    letterSpacing: 1.5,
    textColor: '#fef08a', // Dourado nobre
    textAlign: 'center',
    showBackground: true, // Fundo temático ativado
    bgPaddingX: 24,
    bgPaddingY: 8,
    bgBorderRadius: 999,
  },
  // CAMADA 2: VÍDEO (Fits directly in the white square of the fixed template)
  media: {
    topPercent: 32.0, // Top of white square (~432px)
    bottomPercent: 76.5, // Bottom of white square (~1032px)
    leftPercent: 6.8, // Left boundary (~73px)
    rightPercent: 93.2, // Right boundary (~1006px)
    widthPercent: 86.4, // 93.2 - 6.8
    heightPercent: 44.5, // 76.5 - 32.0
    borderRadiusPercent: 2.8,
    safetyMarginPx: 0,
    defaultZoom: 1.0,
  },
};

/**
 * Normalize and sanitize any calibration config to ensure all coordinates and city settings are valid
 */
export function sanitizeCalibrationConfig(input: any): TemplateCalibrationConfig {
  const base = { ...DEFAULT_CALIBRATION_CONFIG };
  if (!input) return base;

  const top = typeof input.media?.topPercent === 'number' ? input.media.topPercent : base.media.topPercent;
  const left = typeof input.media?.leftPercent === 'number' ? input.media.leftPercent : base.media.leftPercent;
  let bottom = typeof input.media?.bottomPercent === 'number' ? input.media.bottomPercent : (top + (input.media?.heightPercent || base.media.heightPercent));
  let right = typeof input.media?.rightPercent === 'number' ? input.media.rightPercent : (left + (input.media?.widthPercent || base.media.widthPercent));

  if (right <= left) right = Math.min(100, left + 10);
  if (bottom <= top) bottom = Math.min(100, top + 10);

  const width = Number((right - left).toFixed(2));
  const height = Number((bottom - top).toFixed(2));

  // Build city config from input.city, input.cityCluster or legacy input.location
  const cityInput = input.city || input.cityCluster || {};
  const legacyLocation = input.location || base.location;

  const city = {
    xPercent: typeof cityInput.xPercent === 'number' ? cityInput.xPercent : (legacyLocation?.leftPercent ? legacyLocation.leftPercent + (legacyLocation.widthPercent || 40) / 2 : base.city.xPercent),
    yPercent: typeof cityInput.yPercent === 'number' ? cityInput.yPercent : (legacyLocation?.topPercent ?? base.city.yPercent),
    fontSize: typeof cityInput.fontSize === 'number' ? cityInput.fontSize : (legacyLocation?.fontSize || base.city.fontSize),
    fontWeight: cityInput.fontWeight || base.city.fontWeight,
    letterSpacing: typeof cityInput.letterSpacing === 'number' ? cityInput.letterSpacing : base.city.letterSpacing,
    textColor: cityInput.textColor || base.city.textColor,
    textAlign: cityInput.textAlign || base.city.textAlign,
    showBackground: typeof cityInput.showBackground === 'boolean' ? cityInput.showBackground : base.city.showBackground,
    bgPaddingX: typeof cityInput.bgPaddingX === 'number' ? cityInput.bgPaddingX : base.city.bgPaddingX,
    bgPaddingY: typeof cityInput.bgPaddingY === 'number' ? cityInput.bgPaddingY : base.city.bgPaddingY,
    bgBorderRadius: typeof cityInput.bgBorderRadius === 'number' ? cityInput.bgBorderRadius : base.city.bgBorderRadius,
  };

  return {
    version: 6,
    updatedAt: input.updatedAt || new Date().toISOString(),
    template: {
      originalWidth: 1080,
      originalHeight: 1350,
      imageUrl: OFFICIAL_TEMPLATE_URL,
    },
    date: {
      leftPercent: input.date?.leftPercent ?? base.date.leftPercent,
      topPercent: input.date?.topPercent ?? base.date.topPercent,
      widthPercent: input.date?.widthPercent ?? base.date.widthPercent,
      heightPercent: input.date?.heightPercent ?? base.date.heightPercent,
      fontSize: input.date?.fontSize ?? base.date.fontSize,
      fontWeight: input.date?.fontWeight ?? base.date.fontWeight,
      letterSpacing: input.date?.letterSpacing ?? base.date.letterSpacing,
      textAlign: input.date?.textAlign ?? base.date.textAlign,
    },
    city,
    cityCluster: city, // Alias for backward compatibility
    media: {
      topPercent: top,
      bottomPercent: bottom,
      leftPercent: left,
      rightPercent: right,
      widthPercent: width,
      heightPercent: height,
      borderRadiusPercent: input.media?.borderRadiusPercent ?? base.media.borderRadiusPercent,
      safetyMarginPx: input.media?.safetyMarginPx ?? 0,
      defaultZoom: input.media?.defaultZoom ?? 1.0,
    },
  };
}

/**
 * Load global calibration configuration (Server API -> localStorage -> Default)
 */
export async function fetchGlobalCalibration(): Promise<TemplateCalibrationConfig> {
  try {
    const res = await fetch('/api/calibration');
    const contentType = res.headers.get('content-type') || '';
    if (res.ok && contentType.includes('application/json')) {
      const data = await res.json();
      if (data && (data.city || data.cityCluster || data.location) && data.media) {
        const sanitized = sanitizeCalibrationConfig(data);
        localStorage.setItem(STORAGE_KEY_CALIBRATION, JSON.stringify(sanitized));
        return sanitized;
      }
    }
  } catch (err) {
    console.warn('Could not fetch calibration from server API, using local storage cache:', err);
  }

  // Fallback to local storage
  try {
    const cached = localStorage.getItem(STORAGE_KEY_CALIBRATION);
    if (cached) {
      const parsed = JSON.parse(cached);
      if (parsed && (parsed.cityCluster || parsed.location) && parsed.media) {
        return sanitizeCalibrationConfig(parsed);
      }
    }
  } catch (e) {
    console.error('Error reading localStorage calibration:', e);
  }

  return DEFAULT_CALIBRATION_CONFIG;
}

/**
 * Save global calibration configuration to server and local storage
 */
export async function saveGlobalCalibration(config: TemplateCalibrationConfig): Promise<boolean> {
  const sanitized = sanitizeCalibrationConfig({
    ...config,
    updatedAt: new Date().toISOString(),
  });

  try {
    localStorage.setItem(STORAGE_KEY_CALIBRATION, JSON.stringify(sanitized));
  } catch (e) {
    console.error('Error saving calibration to localStorage:', e);
  }

  try {
    const res = await fetch('/api/calibration', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify(sanitized),
    });
    return res.ok;
  } catch (err) {
    console.warn('Server API save failed, saved locally:', err);
    return true;
  }
}

/**
 * Export calibration config to a clean, copyable string
 */
export function exportCalibrationToString(config: TemplateCalibrationConfig): string {
  const sanitized = sanitizeCalibrationConfig(config);
  return JSON.stringify(sanitized, null, 2);
}

/**
 * Import and validate calibration config from a pasted string (JSON or Base64)
 */
export function importCalibrationFromString(rawInput: string): TemplateCalibrationConfig {
  const trimmed = rawInput.trim();
  if (!trimmed) {
    throw new Error('Código de calibração vazio. Por favor, cole um código válido.');
  }

  let parsed: any;
  try {
    // Try raw JSON
    parsed = JSON.parse(trimmed);
  } catch (err1) {
    try {
      // Try base64 decoded
      const decoded = atob(trimmed.replace(/^OPERA-CALIB:/i, ''));
      parsed = JSON.parse(decoded);
    } catch (err2) {
      throw new Error('Formato inválido. Certifique-se de colar o código de calibração completo copiado do outro aparelho.');
    }
  }

  if (!parsed || typeof parsed !== 'object') {
    throw new Error('Formato inválido. O conteúdo colado não contém uma configuração de calibração.');
  }

  // Ensure essential structure exists
  if (!parsed.media && !parsed.city && !parsed.cityCluster && !parsed.location && !parsed.date) {
    throw new Error('O código não contém parâmetros válidos de calibração da Ópera Formação.');
  }

  return sanitizeCalibrationConfig(parsed);
}

/**
 * Reset calibration configuration to factory default
 */
export async function resetGlobalCalibration(): Promise<TemplateCalibrationConfig> {
  const def = { ...DEFAULT_CALIBRATION_CONFIG, updatedAt: new Date().toISOString() };
  try {
    localStorage.setItem(STORAGE_KEY_CALIBRATION, JSON.stringify(def));
  } catch (e) {
    console.error(e);
  }

  try {
    await fetch('/api/calibration/reset', { method: 'POST' });
  } catch (e) {
    console.warn(e);
  }

  return def;
}
