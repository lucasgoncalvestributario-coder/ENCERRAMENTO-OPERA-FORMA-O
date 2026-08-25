import {
  OFFICIAL_TEMPLATE_URL,
  LOCAL_TEMPLATE_FALLBACK,
  DEFAULT_CALIBRATION_CONFIG,
} from '../data/templateConfig';
import { PhotoAdjustments, TemplateCalibrationConfig } from '../types';

/**
 * High-Resolution Deterministic Rendering and Export Engine for Opera Formação
 * Canvas Resolution: 1080 x 1350 px (Exact 4:5 Template Proportion)
 * 
 * Layer Hierarchy:
 * Layer 1 (Base): Fixed Background Model Image (100% Intact)
 * Layer 2 (Media): Video / Photo placed over the designated white box
 * Layer 3 (Overlays): Date + City Name
 */

interface RenderOptions {
  displayDate: string;
  cidadeNome: string;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  calibration?: TemplateCalibrationConfig;
  adjustments?: PhotoAdjustments;
  videoElement?: HTMLVideoElement | null;
  audioEnabled?: boolean;
  onProgress?: (progress: number, stepText: string) => void;
}

// Helper to load template image with fallback
async function loadTemplateImage(customUrl?: string): Promise<HTMLImageElement> {
  const urlToTry = customUrl || OFFICIAL_TEMPLATE_URL;
  const tryLoad = (src: string): Promise<HTMLImageElement> => {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = () => reject(new Error(`Failed to load ${src}`));
      img.src = src;
    });
  };

  try {
    return await tryLoad(urlToTry);
  } catch (err) {
    console.warn('Template URL failed in canvas, trying fallback...', err);
    return await tryLoad(LOCAL_TEMPLATE_FALLBACK);
  }
}

// Helper to load user image
async function loadUserImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('Falha ao carregar a mídia do formando.'));
    img.src = url;
  });
}

function roundRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  width: number,
  height: number,
  radius: number
) {
  const r = Math.max(0, Math.min(radius, width / 2, height / 2));
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.lineTo(x + width - r, y);
  ctx.quadraticCurveTo(x + width, y, x + width, y + r);
  ctx.lineTo(x + width, y + height - r);
  ctx.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  ctx.lineTo(x + r, y + height);
  ctx.quadraticCurveTo(x, y + height, x, y + height - r);
  ctx.lineTo(x, y + r);
  ctx.quadraticCurveTo(x, y, x + r, y);
  ctx.closePath();
}

/**
 * Draws the complete composite frame onto canvas:
 * 1. Fixed Base Template (1080x1350)
 * 2. Media in White Box
 * 3. Date & City Name
 */
function renderCalibratedFrame(
  ctx: CanvasRenderingContext2D,
  templateImg: HTMLImageElement,
  mediaSource: HTMLImageElement | HTMLVideoElement,
  options: {
    displayDate: string;
    cidadeNome: string;
    calibration?: TemplateCalibrationConfig;
    adjustments?: PhotoAdjustments;
  }
) {
  const canvasWidth = 1080;
  const canvasHeight = 1350;
  const calib = options.calibration || DEFAULT_CALIBRATION_CONFIG;
  const { date, media } = calib;
  const cityConfig = calib.city || calib.cityCluster || DEFAULT_CALIBRATION_CONFIG.city;

  // =========================================================
  // CAMADA 1: FUNDO MODELO FIXO (100% INTACTO)
  // =========================================================
  ctx.drawImage(templateImg, 0, 0, canvasWidth, canvasHeight);

  // =========================================================
  // CAMADA 2: VÍDEO / FOTO NO QUADRADO BRANCO
  // =========================================================
  const mediaLeftPx = (media.leftPercent / 100) * canvasWidth;
  const mediaTopPx = (media.topPercent / 100) * canvasHeight;
  const mediaWidthPx = (media.widthPercent / 100) * canvasWidth;
  const mediaHeightPx = (media.heightPercent / 100) * canvasHeight;
  const mediaRadiusPx = ((media.borderRadiusPercent || 2.8) / 100) * canvasWidth;

  ctx.save();
  // Clip to calibrated white box boundary
  roundRect(ctx, mediaLeftPx, mediaTopPx, mediaWidthPx, mediaHeightPx, mediaRadiusPx);
  ctx.clip();

  // Draw media with user zoom and pan
  const zoom = options.adjustments?.zoom || media.defaultZoom || 1.0;
  const panX = (options.adjustments?.panX || 0) * (canvasWidth / 500);
  const panY = (options.adjustments?.panY || 0) * (canvasHeight / 625);

  const srcWidth = mediaSource instanceof HTMLVideoElement ? mediaSource.videoWidth || 1080 : mediaSource.naturalWidth || 1080;
  const srcHeight = mediaSource instanceof HTMLVideoElement ? mediaSource.videoHeight || 1350 : mediaSource.naturalHeight || 1350;

  const hRatio = mediaWidthPx / srcWidth;
  const vRatio = mediaHeightPx / srcHeight;
  const coverRatio = Math.max(hRatio, vRatio) * zoom;

  const renderW = srcWidth * coverRatio;
  const renderH = srcHeight * coverRatio;
  const renderX = mediaLeftPx + (mediaWidthPx - renderW) / 2 + panX;
  const renderY = mediaTopPx + (mediaHeightPx - renderH) / 2 + panY;

  ctx.drawImage(mediaSource, renderX, renderY, renderW, renderH);
  ctx.restore();

  // =========================================================
  // CAMADA 3: NOME DA CIDADE COM FUNDO TEMÁTICO (ÓPERA NOBRE)
  // =========================================================
  const cityX = ((cityConfig?.xPercent ?? 50.0) / 100) * canvasWidth;
  const cityY = ((cityConfig?.yPercent ?? 82.5) / 100) * canvasHeight;
  const cityFontSize = cityConfig?.fontSize ?? 26;
  const cityLetterSpacing = cityConfig?.letterSpacing ?? 1.5;
  const cityTextColor = cityConfig?.textColor ?? '#fef08a';
  const showCityBg = cityConfig?.showBackground !== false;
  const cityNameText = (options.cidadeNome || 'ARAUCÁRIA - PR').toUpperCase();

  ctx.save();
  ctx.font = `${cityConfig?.fontWeight || '900'} ${cityFontSize}px Montserrat, system-ui, -apple-system, sans-serif`;
  ctx.letterSpacing = `${cityLetterSpacing}px`;

  if (showCityBg) {
    // Measure text width for badge background
    const metrics = ctx.measureText(cityNameText);
    const textW = metrics.width;
    const padX = 42; // px
    const padY = 14; // px
    const badgeW = Math.max(textW + padX * 2 + 36, 260);
    const badgeH = cityFontSize + padY * 2;
    const badgeX = cityX - badgeW / 2;
    const badgeY = cityY - badgeH / 2;
    const radius = badgeH / 2;

    // Helper for rounded pill
    ctx.save();
    ctx.beginPath();
    if (typeof ctx.roundRect === 'function') {
      ctx.roundRect(badgeX, badgeY, badgeW, badgeH, radius);
    } else {
      ctx.moveTo(badgeX + radius, badgeY);
      ctx.lineTo(badgeX + badgeW - radius, badgeY);
      ctx.quadraticCurveTo(badgeX + badgeW, badgeY, badgeX + badgeW, badgeY + radius);
      ctx.lineTo(badgeX + badgeW, badgeY + badgeH - radius);
      ctx.quadraticCurveTo(badgeX + badgeW, badgeY + badgeH, badgeX + badgeW - radius, badgeY + badgeH);
      ctx.lineTo(badgeX + radius, badgeY + badgeH);
      ctx.quadraticCurveTo(badgeX, badgeY + badgeH, badgeX, badgeY + badgeH - radius);
      ctx.lineTo(badgeX, badgeY + radius);
      ctx.quadraticCurveTo(badgeX, badgeY, badgeX + radius, badgeY);
      ctx.closePath();
    }

    // Shadow & Outer Glow
    ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
    ctx.shadowBlur = 20;
    ctx.shadowOffsetX = 0;
    ctx.shadowOffsetY = 6;

    // Fill with rich dark-gold gradient
    const bgGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX, badgeY + badgeH);
    bgGrad.addColorStop(0, 'rgba(28, 24, 18, 0.96)');
    bgGrad.addColorStop(0.5, 'rgba(16, 14, 12, 0.98)');
    bgGrad.addColorStop(1, 'rgba(8, 8, 10, 0.99)');
    ctx.fillStyle = bgGrad;
    ctx.fill();

    // Gold border stroke
    const borderGrad = ctx.createLinearGradient(badgeX, badgeY, badgeX + badgeW, badgeY + badgeH);
    borderGrad.addColorStop(0, '#b8860b');
    borderGrad.addColorStop(0.5, '#fef08a');
    borderGrad.addColorStop(1, '#b8860b');
    ctx.lineWidth = 2.5;
    ctx.strokeStyle = borderGrad;
    ctx.stroke();
    ctx.restore();

    // Side diamond decorations
    ctx.save();
    ctx.fillStyle = '#fde047';
    ctx.font = `900 ${cityFontSize * 0.45}px Montserrat, sans-serif`;
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.shadowColor = 'rgba(0, 0, 0, 0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText('◆', cityX - textW / 2 - 18, cityY);
    ctx.fillText('◆', cityX + textW / 2 + 18, cityY);
    ctx.restore();
  }

  // Draw City Name Text
  ctx.fillStyle = cityTextColor;
  ctx.textAlign = 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;
  ctx.fillText(cityNameText, cityX, cityY);
  ctx.restore();

  // =========================================================
  // DATA DA FORMAÇÃO (Selo superior esquerdo)
  // =========================================================
  const dateX = (date.leftPercent / 100) * canvasWidth;
  const dateY = (date.topPercent / 100) * canvasHeight;
  const dateW = (date.widthPercent / 100) * canvasWidth;
  const dateH = (date.heightPercent / 100) * canvasHeight;

  ctx.save();
  ctx.fillStyle = '#ffffff';
  ctx.font = `${date.fontWeight || '900'} ${date.fontSize || 28}px Montserrat, system-ui, -apple-system, sans-serif`;
  ctx.textAlign = date.textAlign || 'center';
  ctx.textBaseline = 'middle';
  ctx.shadowColor = 'rgba(0, 0, 0, 0.95)';
  ctx.shadowBlur = 8;
  ctx.shadowOffsetX = 0;
  ctx.shadowOffsetY = 2;

  const dateCenterX = dateX + dateW / 2;
  const dateCenterY = dateY + dateH / 2;
  ctx.fillText(options.displayDate || '25/08', dateCenterX, dateCenterY);
  ctx.restore();
}

/**
 * Export Static Image in High Resolution 1080x1350 JPG
 */
export async function exportEncerramentoImage(options: RenderOptions): Promise<{ dataUrl: string; blob: Blob }> {
  options.onProgress?.(20, 'Carregando template oficial da Ópera...');
  const templateImg = await loadTemplateImage(options.calibration?.template?.imageUrl);

  options.onProgress?.(50, 'Carregando foto do formando...');
  const userImg = await loadUserImage(options.mediaUrl);

  options.onProgress?.(75, 'Renderizando composição em alta resolução...');
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Não foi possível inicializar o canvas 2D.');

  renderCalibratedFrame(ctx, templateImg, userImg, {
    displayDate: options.displayDate,
    cidadeNome: options.cidadeNome,
    calibration: options.calibration,
    adjustments: options.adjustments,
  });

  options.onProgress?.(90, 'Gerando arquivo JPG oficial...');

  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (!blob) return reject(new Error('Erro ao converter canvas em imagem.'));
        const dataUrl = URL.createObjectURL(blob);
        options.onProgress?.(100, 'Arte oficial pronta para download!');
        resolve({ dataUrl, blob });
      },
      'image/jpeg',
      0.95
    );
  });
}

/**
 * Export Video in 1080x1350 MP4/WebM using Canvas Stream & MediaRecorder
 */
export async function exportEncerramentoVideo(options: RenderOptions): Promise<{ videoBlob: Blob; downloadUrl: string }> {
  options.onProgress?.(15, 'Carregando template oficial...');
  const templateImg = await loadTemplateImage(options.calibration?.template?.imageUrl);

  options.onProgress?.(40, 'Preparando vídeo do formando...');

  const video = document.createElement('video');
  video.src = options.mediaUrl;
  video.crossOrigin = 'anonymous';
  video.muted = !options.audioEnabled;
  video.playsInline = true;

  await new Promise<void>((resolve, reject) => {
    video.onloadeddata = () => resolve();
    video.onerror = () => reject(new Error('Falha ao carregar vídeo do formando.'));
    video.load();
  });

  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  canvas.height = 1350;
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('Canvas 2D não disponível.');

  const stream = canvas.captureStream(30); // 30 FPS

  // Handle audio stream if requested
  if (options.audioEnabled) {
    try {
      const audioCtx = new (window.AudioContext || (window as any).webkitAudioContext)();
      const source = audioCtx.createMediaElementSource(video);
      const dest = audioCtx.createMediaStreamDestination();
      source.connect(dest);
      source.connect(audioCtx.destination);
      const audioTrack = dest.stream.getAudioTracks()[0];
      if (audioTrack) stream.addTrack(audioTrack);
    } catch (err) {
      console.warn('Áudio WebContext fallback:', err);
    }
  }

  const mimeType = MediaRecorder.isTypeSupported('video/mp4')
    ? 'video/mp4'
    : MediaRecorder.isTypeSupported('video/webm;codecs=vp9')
    ? 'video/webm;codecs=vp9'
    : 'video/webm';

  const mediaRecorder = new MediaRecorder(stream, {
    mimeType,
    videoBitsPerSecond: 6000000, // 6 Mbps
  });

  const chunks: Blob[] = [];
  mediaRecorder.ondataavailable = (e) => {
    if (e.data.size > 0) chunks.push(e.data);
  };

  return new Promise(async (resolve, reject) => {
    mediaRecorder.onstop = () => {
      const videoBlob = new Blob(chunks, { type: mimeType });
      const downloadUrl = URL.createObjectURL(videoBlob);
      options.onProgress?.(100, 'Vídeo oficial finalizado com sucesso!');
      resolve({ videoBlob, downloadUrl });
    };

    mediaRecorder.onerror = (e) => reject(e);

    video.currentTime = 0;
    await video.play();
    mediaRecorder.start();

    const duration = video.duration || 5;

    const renderLoop = () => {
      if (video.paused || video.ended) {
        if (mediaRecorder.state === 'recording') {
          mediaRecorder.stop();
        }
        return;
      }

      renderCalibratedFrame(ctx, templateImg, video, {
        displayDate: options.displayDate,
        cidadeNome: options.cidadeNome,
        calibration: options.calibration,
        adjustments: options.adjustments,
      });

      const currentProgress = Math.min(95, 20 + Math.round((video.currentTime / duration) * 75));
      options.onProgress?.(currentProgress, `Renderizando vídeo: ${video.currentTime.toFixed(1)}s / ${duration.toFixed(1)}s`);

      requestAnimationFrame(renderLoop);
    };

    requestAnimationFrame(renderLoop);
  });
}
