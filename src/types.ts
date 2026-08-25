export interface City {
  id: string;
  cidade: string;
  estado: string;
  nomeCompleto: string; // e.g. "ARAUCÁRIA - PR"
  dataCadastro?: string;
  isCustom?: boolean;
}

export type MediaType = 'image' | 'video';

export interface PhotoAdjustments {
  zoom: number; // 1 = 100%, range 0.5 to 3.0
  panX: number; // in pixels or percentage (-100 to 100)
  panY: number; // in pixels or percentage (-100 to 100)
  rotation?: number;
}

/**
 * City Visual Configuration (Name with theme-matched background badge)
 */
export interface CityConfig {
  xPercent: number; // Horizontal center (0% - 100%)
  yPercent: number; // Vertical position (0% - 100%, e.g. ~82.5% in lower section)
  fontSize: number; // Font size in px for the city name (default ~26-28)
  fontWeight: string; // 'bold' | '800' | '900'
  letterSpacing: number; // Letter spacing in px (default ~1.5)
  textColor: string; // Color of the city name text (default '#fef08a')
  textAlign: 'center' | 'left' | 'right';
  showBackground?: boolean; // Show luxury theme background badge (default true)
  bgPaddingX?: number; // Horizontal badge padding (default 24px)
  bgPaddingY?: number; // Vertical badge padding (default 8px)
  bgBorderRadius?: number; // Badge corner radius (default 999 for pill)
  // Legacy optional properties for backward compatibility
  iconScale?: number;
  iconWidthPercent?: number;
  iconUrl?: string;
  cityDistancePercent?: number;
}

// Alias for backwards compatibility
export type CityClusterConfig = CityConfig;

/**
 * Global Template Calibration Configuration
 * Proportional coordinates based on the 1080x1350 / 4:5 template.
 */
export interface TemplateCalibrationConfig {
  version: number;
  updatedAt: string;
  template: {
    originalWidth: number; // 1080
    originalHeight: number; // 1350
    imageUrl: string;
  };
  date: {
    leftPercent: number;
    topPercent: number;
    widthPercent: number;
    heightPercent: number;
    fontSize: number;
    fontWeight: string;
    letterSpacing: number;
    textAlign: 'center' | 'left' | 'right';
  };
  city: CityConfig;
  cityCluster?: CityConfig; // Alias for backward compatibility
  media: {
    // Video Slot position inside the white square
    topPercent: number; // Top boundary of the white box (e.g. ~32.0%)
    bottomPercent: number; // Bottom boundary of the white box (e.g. ~76.5%)
    leftPercent: number; // Left boundary of the white box (e.g. ~6.8%)
    rightPercent: number; // Right boundary of the white box (e.g. ~93.2%)
    widthPercent: number; // right - left (~86.4%)
    heightPercent: number; // bottom - top (~44.5%)
    borderRadiusPercent: number; // Corner radius (e.g. 2.8%)
    safetyMarginPx: number; // Safety inset margin
    defaultZoom: number; // 1.0
  };
  // Backwards compatibility legacy field
  location?: {
    leftPercent: number;
    topPercent: number;
    widthPercent: number;
    heightPercent: number;
    fontSize: number;
    fontWeight: string;
    letterSpacing: number;
    textAlign: 'center' | 'left' | 'right';
    maxWidthPercent?: number;
  };
}

export interface EncerramentoData {
  id: string;
  rawDate: string; // YYYY-MM-DD
  displayDate: string; // DD/MM (e.g. "25/08")
  cidadeId: string;
  cidadeNome: string; // e.g. "ARAUCÁRIA - PR"
  mediaType: MediaType;
  mediaUrl: string;
  mediaFile?: File | null;
  mediaFileName?: string;
  audioEnabled: boolean;
  adjustments: PhotoAdjustments;
  createdAt: string;
  exportedUrl?: string;
  thumbnailUrl?: string;
}
