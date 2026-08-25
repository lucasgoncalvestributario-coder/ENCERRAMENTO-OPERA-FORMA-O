import React, { useRef, useState, useEffect, useCallback } from 'react';
import { EncerramentoData, TemplateCalibrationConfig } from '../types';
import {
  OFFICIAL_TEMPLATE_URL,
  LOCAL_TEMPLATE_FALLBACK,
  DEFAULT_CALIBRATION_CONFIG,
} from '../data/templateConfig';
import {
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Volume2,
  VolumeX,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Crop,
  Move,
} from 'lucide-react';

interface TemplateArtCanvasProps {
  data: EncerramentoData;
  calibration?: TemplateCalibrationConfig;
  onUpdateAdjustments?: (adjustments: EncerramentoData['adjustments']) => void;
  onOpenFramingModal?: () => void;
  className?: string;
  isInteractive?: boolean;
  showCalibrationGuides?: boolean;
  selectedGuide?: 'date' | 'city' | 'cityCluster' | 'media' | null;
  onSelectGuide?: (guide: any) => void;
  forceBlackBoxMode?: boolean;
}

export const TemplateArtCanvas: React.FC<TemplateArtCanvasProps> = ({
  data,
  calibration = DEFAULT_CALIBRATION_CONFIG,
  onUpdateAdjustments,
  onOpenFramingModal,
  className = '',
  isInteractive = true,
  showCalibrationGuides = false,
  selectedGuide = null,
  onSelectGuide,
  forceBlackBoxMode = false,
}) => {
  const [templateSrc, setTemplateSrc] = useState(calibration.template?.imageUrl || OFFICIAL_TEMPLATE_URL);
  const [isMuted, setIsMuted] = useState(!data.audioEnabled);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [initialPan, setInitialPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });

  const videoRef = useRef<HTMLVideoElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);

  // Sync template url if config changes
  useEffect(() => {
    if (calibration.template?.imageUrl) {
      setTemplateSrc(calibration.template.imageUrl);
    }
  }, [calibration.template?.imageUrl]);

  const handleTemplateError = () => {
    if (templateSrc !== LOCAL_TEMPLATE_FALLBACK) {
      console.warn('Fallback to local template image');
      setTemplateSrc(LOCAL_TEMPLATE_FALLBACK);
    }
  };

  const handleZoom = (delta: number) => {
    if (!onUpdateAdjustments) return;
    const newZoom = Math.min(3.5, Math.max(0.5, Number((data.adjustments.zoom + delta).toFixed(2))));
    onUpdateAdjustments({
      ...data.adjustments,
      zoom: newZoom,
    });
  };

  const handlePan = (dx: number, dy: number) => {
    if (!onUpdateAdjustments) return;
    onUpdateAdjustments({
      ...data.adjustments,
      panX: Math.min(180, Math.max(-180, data.adjustments.panX + dx)),
      panY: Math.min(180, Math.max(-180, data.adjustments.panY + dy)),
    });
  };

  const handleReset = () => {
    if (!onUpdateAdjustments) return;
    onUpdateAdjustments({
      zoom: calibration.media.defaultZoom || 1.0,
      panX: 0,
      panY: 0,
    });
  };

  // Direct Mouse Drag on Media
  const handleMediaMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    if (!isInteractive || showCalibrationGuides || !data.mediaUrl) return;
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialPan({ x: data.adjustments.panX, y: data.adjustments.panY });
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging || !onUpdateAdjustments) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      onUpdateAdjustments({
        ...data.adjustments,
        panX: Math.min(180, Math.max(-180, Math.round(initialPan.x + dx))),
        panY: Math.min(180, Math.max(-180, Math.round(initialPan.y + dy))),
      });
    },
    [isDragging, dragStart, initialPan, data.adjustments, onUpdateAdjustments]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Direct Touch Drag on Media
  const handleMediaTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isInteractive || showCalibrationGuides || !data.mediaUrl || e.touches.length !== 1) return;
    setIsDragging(true);
    setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
    setInitialPan({ x: data.adjustments.panX, y: data.adjustments.panY });
  };

  const handleMediaTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isDragging || !onUpdateAdjustments || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStart.x;
    const dy = e.touches[0].clientY - dragStart.y;
    onUpdateAdjustments({
      ...data.adjustments,
      panX: Math.min(180, Math.max(-180, Math.round(initialPan.x + dx))),
      panY: Math.min(180, Math.max(-180, Math.round(initialPan.y + dy))),
    });
  };

  const handleMediaTouchEnd = () => {
    setIsDragging(false);
  };

  // Mouse Wheel Zoom
  const handleMediaWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!isInteractive || showCalibrationGuides || !data.mediaUrl) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    handleZoom(delta);
  };

  useEffect(() => {
    if (isDragging) {
      window.addEventListener('mousemove', handleMouseMove);
      window.addEventListener('mouseup', handleMouseUp);
    } else {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    }
    return () => {
      window.removeEventListener('mousemove', handleMouseMove);
      window.removeEventListener('mouseup', handleMouseUp);
    };
  }, [isDragging, handleMouseMove, handleMouseUp]);

  useEffect(() => {
    setIsMuted(!data.audioEnabled);
  }, [data.audioEnabled]);

  const { date, media } = calibration;
  const cityConfig = calibration.city || calibration.cityCluster || DEFAULT_CALIBRATION_CONFIG.city;

  // Media (Video Slot) positioning inside the white box
  const mediaLeft = media.leftPercent;
  const mediaTop = media.topPercent;
  const mediaWidth = media.widthPercent;
  const mediaHeight = media.heightPercent;
  const borderRadius = media.borderRadiusPercent || 2.8;

  // City calculations with luxury theme background
  const cityX = cityConfig?.xPercent ?? 50.0;
  const cityY = cityConfig?.yPercent ?? 82.5;
  const cityFontSize = cityConfig?.fontSize ?? 26;
  const cityLetterSpacing = cityConfig?.letterSpacing ?? 1.5;
  const cityTextColor = cityConfig?.textColor ?? '#fef08a';
  const cityFontWeight = cityConfig?.fontWeight ?? '900';
  const showCityBg = cityConfig?.showBackground !== false;

  return (
    <div className={`relative flex flex-col items-center select-none ${className}`}>
      {/* 
        MAIN COMPOSITE CANVAS
        Proportion: 4:5 aspect ratio (Official Opera Formação 1080x1350)
      */}
      <div
        ref={containerRef}
        className="relative w-full max-w-[500px] aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl bg-black border border-amber-500/30 group"
        style={{
          boxShadow: '0 25px 60px rgba(0,0,0,0.9), 0 0 35px rgba(212,175,55,0.2)',
        }}
      >
        {/* =========================================================
            CAMADA 1: IMAGEM MODELO PRINCIPAL (FUNDO FIXO 100% INTACTO)
            Whole, unbroken image in the background.
            ========================================================= */}
        <img
          src={templateSrc}
          alt="Template Oficial Opera Formação"
          crossOrigin="anonymous"
          onError={handleTemplateError}
          className="absolute inset-0 w-full h-full object-fill z-0 pointer-events-none select-none"
        />

        {/* =========================================================
            CAMADA 2: VÍDEO / FOTO SOBRE O QUADRADO BRANCO
            Positioned exactly within the calibrated white square.
            ========================================================= */}
        <div
          onMouseDown={handleMediaMouseDown}
          onTouchStart={handleMediaTouchStart}
          onTouchMove={handleMediaTouchMove}
          onTouchEnd={handleMediaTouchEnd}
          onWheel={handleMediaWheel}
          className={`absolute z-10 overflow-hidden transition-all select-none ${
            showCalibrationGuides && selectedGuide === 'media'
              ? 'ring-2 ring-cyan-400'
              : ''
          } ${
            isInteractive && !showCalibrationGuides && data.mediaUrl
              ? isDragging
                ? 'cursor-grabbing'
                : 'cursor-grab hover:ring-2 hover:ring-amber-400/80'
              : ''
          }`}
          style={{
            left: `${mediaLeft}%`,
            top: `${mediaTop}%`,
            width: `${mediaWidth}%`,
            height: `${mediaHeight}%`,
            borderRadius: `${borderRadius}%`,
          }}
          onClick={() => onSelectGuide?.('media')}
        >
          {forceBlackBoxMode ? (
            <div className="w-full h-full bg-black relative flex flex-col items-center justify-center text-center p-2 select-none shadow-2xl">
              {/* Alignment Crosshairs */}
              <div className="absolute inset-0 pointer-events-none flex items-center justify-center opacity-30">
                <div className="w-full h-[1px] bg-cyan-400"></div>
                <div className="h-full w-[1px] bg-cyan-400 absolute"></div>
              </div>

              {/* Corner brackets */}
              <div className="absolute top-1.5 left-1.5 w-3 h-3 border-t-2 border-l-2 border-cyan-400"></div>
              <div className="absolute top-1.5 right-1.5 w-3 h-3 border-t-2 border-r-2 border-cyan-400"></div>
              <div className="absolute bottom-1.5 left-1.5 w-3 h-3 border-b-2 border-l-2 border-cyan-400"></div>
              <div className="absolute bottom-1.5 right-1.5 w-3 h-3 border-b-2 border-r-2 border-cyan-400"></div>

              {/* Central Info Badge */}
              <div className="relative z-10 bg-black/95 border border-cyan-500/60 rounded-lg px-2.5 py-1.5 shadow-xl">
                <p className="text-[11px] font-black text-cyan-300 uppercase tracking-wider flex items-center justify-center gap-1.5">
                  <span className="w-2 h-2 rounded-sm bg-cyan-400 inline-block animate-pulse"></span>
                  Gabarito do Vídeo
                </p>
                <p className="text-[9px] text-zinc-300 font-mono mt-0.5">
                  L: {mediaLeft.toFixed(1)}% | T: {mediaTop.toFixed(1)}% | W: {mediaWidth.toFixed(1)}% | H: {mediaHeight.toFixed(1)}%
                </p>
              </div>
            </div>
          ) : data.mediaUrl ? (
            data.mediaType === 'video' ? (
              <div className="relative w-full h-full bg-black flex items-center justify-center overflow-hidden">
                <video
                  ref={videoRef}
                  src={data.mediaUrl}
                  className="w-full h-full object-cover pointer-events-none transition-transform duration-75 will-change-transform"
                  style={{
                    transform: `translate(${data.adjustments.panX}px, ${data.adjustments.panY}px) scale(${data.adjustments.zoom})`,
                    transformOrigin: 'center center',
                  }}
                  autoPlay
                  loop
                  playsInline
                  muted={isMuted}
                />

                {/* Audio badge */}
                <div className="absolute bottom-2 right-2 z-30 flex items-center gap-1 bg-black/80 px-2 py-0.5 rounded-full border border-amber-500/40 text-amber-300 text-[10px]">
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setIsMuted(!isMuted);
                      if (videoRef.current) {
                        videoRef.current.muted = !isMuted;
                      }
                    }}
                    className="hover:text-white transition-colors cursor-pointer"
                  >
                    {isMuted ? <VolumeX className="w-3 h-3" /> : <Volume2 className="w-3 h-3" />}
                  </button>
                  <span className="font-semibold uppercase tracking-wider">
                    {isMuted ? 'Mudo' : 'Som'}
                  </span>
                </div>
              </div>
            ) : (
              <div className="w-full h-full relative overflow-hidden bg-black flex items-center justify-center">
                <img
                  src={data.mediaUrl}
                  alt="Formando Opera"
                  className="w-full h-full object-cover pointer-events-none transition-transform duration-75 will-change-transform select-none"
                  style={{
                    transform: `translate(${data.adjustments.panX}px, ${data.adjustments.panY}px) scale(${data.adjustments.zoom})`,
                    transformOrigin: 'center center',
                  }}
                />
              </div>
            )
          ) : (
            <div className="w-full h-full flex flex-col items-center justify-center p-4 text-center bg-black text-zinc-400">
              <div className="w-10 h-10 rounded-full bg-zinc-900 border border-amber-500/40 flex items-center justify-center mb-1.5">
                <span className="text-base">🎥</span>
              </div>
              <p className="text-xs font-bold text-amber-300 uppercase tracking-wider">
                Área do Vídeo / Foto
              </p>
              <p className="text-[10px] text-zinc-400 mt-0.5">
                Posicionado exatamente sobre o quadrado branco
              </p>
            </div>
          )}
        </div>

        {/* =========================================================
            CAMADA 3: NOME DA CIDADE COM FUNDO TEMÁTICO (ÓPERA NOBRE)
            Positioned in the lower section with gold-trimmed dark badge
            ========================================================= */}
        <div
          className={`absolute z-30 flex items-center justify-center transition-all ${
            showCalibrationGuides
              ? 'cursor-pointer hover:ring-2 hover:ring-emerald-400 bg-emerald-400/10 rounded-full p-1'
              : 'pointer-events-none'
          } ${
            showCalibrationGuides && (selectedGuide === 'city' || selectedGuide === 'cityCluster')
              ? 'ring-2 ring-emerald-400 bg-emerald-400/20'
              : ''
          }`}
          style={{
            left: `${cityX}%`,
            top: `${cityY}%`,
            transform: 'translate(-50%, -50%)',
            maxWidth: '92%',
          }}
          onClick={() => onSelectGuide?.('city')}
        >
          {showCityBg ? (
            <div
              className="flex items-center justify-center gap-2 px-5 py-1.5 sm:px-6 sm:py-2 rounded-full border border-amber-400/80 shadow-2xl backdrop-blur-md select-none transition-transform"
              style={{
                background: 'linear-gradient(180deg, rgba(28, 24, 18, 0.94) 0%, rgba(10, 10, 12, 0.98) 100%)',
                boxShadow:
                  '0 8px 24px rgba(0, 0, 0, 0.9), 0 0 16px rgba(212, 175, 55, 0.4), inset 0 1px 1px rgba(254, 240, 138, 0.3)',
                borderColor: 'rgba(212, 175, 55, 0.85)',
              }}
            >
              <span className="text-[9px] sm:text-[11px] text-amber-400/90 font-serif">◆</span>
              <span
                className="font-black tracking-wider uppercase truncate select-none"
                style={{
                  fontFamily: 'Montserrat, system-ui, sans-serif',
                  color: cityTextColor,
                  fontSize: `clamp(11px, ${(cityFontSize / 1080) * 100}vw, ${cityFontSize}px)`,
                  letterSpacing: `${cityLetterSpacing}px`,
                  fontWeight: cityFontWeight,
                  textShadow: '0 2px 4px #000, 0 0 8px rgba(212,175,55,0.7)',
                }}
              >
                {data.cidadeNome || 'ARAUCÁRIA - PR'}
              </span>
              <span className="text-[9px] sm:text-[11px] text-amber-400/90 font-serif">◆</span>
            </div>
          ) : (
            <span
              className="font-black tracking-wider uppercase drop-shadow-[0_2px_4px_rgba(0,0,0,0.95)] truncate select-none"
              style={{
                fontFamily: 'Montserrat, system-ui, sans-serif',
                color: cityTextColor,
                fontSize: `clamp(12px, ${(cityFontSize / 1080) * 100}vw, ${cityFontSize}px)`,
                letterSpacing: `${cityLetterSpacing}px`,
                fontWeight: cityFontWeight,
                textShadow: '0 2px 4px #000, 0 0 10px rgba(212,175,55,0.7)',
              }}
            >
              {data.cidadeNome || 'ARAUCÁRIA - PR'}
            </span>
          )}
        </div>

        {/* =========================================================
            DATA DA FORMAÇÃO (Selo superior esquerdo)
            ========================================================= */}
        <div
          className={`absolute z-30 flex items-center justify-center transition-all ${
            showCalibrationGuides
              ? 'cursor-pointer hover:ring-2 hover:ring-amber-400 bg-amber-400/10 rounded'
              : 'pointer-events-none'
          } ${
            showCalibrationGuides && selectedGuide === 'date'
              ? 'ring-2 ring-amber-400 bg-amber-400/20'
              : ''
          }`}
          style={{
            left: `${date.leftPercent}%`,
            top: `${date.topPercent}%`,
            width: `${date.widthPercent}%`,
            height: `${date.heightPercent}%`,
          }}
          onClick={() => onSelectGuide?.('date')}
        >
          <span
            className="text-amber-100 font-black tracking-widest drop-shadow-[0_2px_4px_rgba(0,0,0,0.9)]"
            style={{
              fontFamily: 'system-ui, -apple-system, sans-serif',
              fontSize: `clamp(11px, ${(date.fontSize / 1080) * 100}vw, ${date.fontSize}px)`,
              letterSpacing: `${date.letterSpacing || 1}px`,
              textAlign: date.textAlign || 'center',
              textShadow: '0 2px 4px #000, 0 0 8px rgba(212,175,55,0.6)',
            }}
          >
            {data.displayDate || '25/08'}
          </span>
        </div>
      </div>

      {/* =========================================================
          CONTROLS TOOLBAR (ZOOM / PAN / CENTER / ENQUADRAR MODAL)
          ========================================================= */}
      {isInteractive && !showCalibrationGuides && data.mediaUrl && (
        <div className="w-full max-w-[500px] mt-3 bg-zinc-900/95 backdrop-blur-md p-3 rounded-2xl border border-amber-500/30 shadow-xl flex flex-wrap items-center justify-between gap-2">
          {/* Zoom controls */}
          <div className="flex items-center gap-1">
            <span className="text-xs font-bold text-amber-400 mr-1">Zoom:</span>
            <button
              type="button"
              onClick={() => handleZoom(-0.1)}
              className="p-1.5 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-amber-200 rounded-lg border border-amber-500/20 transition-all cursor-pointer"
              title="Diminuir Zoom"
            >
              <ZoomOut className="w-4 h-4" />
            </button>
            <span className="text-xs font-mono text-zinc-200 w-10 text-center font-bold">
              {Math.round(data.adjustments.zoom * 100)}%
            </span>
            <button
              type="button"
              onClick={() => handleZoom(0.1)}
              className="p-1.5 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-amber-200 rounded-lg border border-amber-500/20 transition-all cursor-pointer"
              title="Aumentar Zoom"
            >
              <ZoomIn className="w-4 h-4" />
            </button>
          </div>

          {/* Directional Pad */}
          <div className="flex items-center gap-1">
            <span className="text-xs font-bold text-amber-400 mr-1">Posição:</span>
            <div className="flex items-center gap-0.5 bg-zinc-800/90 p-0.5 rounded-lg border border-amber-500/20">
              <button
                type="button"
                onClick={() => handlePan(-10, 0)}
                className="p-1 hover:bg-zinc-700 active:scale-90 text-amber-200 rounded transition-all cursor-pointer"
                title="Mover para esquerda"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePan(0, -10)}
                className="p-1 hover:bg-zinc-700 active:scale-90 text-amber-200 rounded transition-all cursor-pointer"
                title="Mover para cima"
              >
                <ArrowUp className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePan(0, 10)}
                className="p-1 hover:bg-zinc-700 active:scale-90 text-amber-200 rounded transition-all cursor-pointer"
                title="Mover para baixo"
              >
                <ArrowDown className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={() => handlePan(10, 0)}
                className="p-1 hover:bg-zinc-700 active:scale-90 text-amber-200 rounded transition-all cursor-pointer"
                title="Mover para direita"
              >
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          </div>

          {/* Action buttons (Enquadrar Modal & Reset) */}
          <div className="flex items-center gap-1.5 ml-auto">
            {onOpenFramingModal && (
              <button
                type="button"
                id="open-framing-modal-from-canvas-btn"
                onClick={onOpenFramingModal}
                className="flex items-center gap-1 px-3 py-1.5 bg-amber-500/20 hover:bg-amber-500/30 text-amber-300 font-bold text-xs rounded-lg border border-amber-500/50 transition-all cursor-pointer"
                title="Abrir modal avançado de enquadramento"
              >
                <Crop className="w-3.5 h-3.5 text-amber-400" />
                <span>Enquadrar</span>
              </button>
            )}

            <button
              type="button"
              onClick={handleReset}
              className="flex items-center gap-1 px-2.5 py-1.5 bg-zinc-800 hover:bg-zinc-700 active:scale-95 text-xs text-zinc-300 hover:text-amber-300 rounded-lg border border-zinc-700 transition-all cursor-pointer"
              title="Centralizar enquadramento padrão"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Centralizar</span>
            </button>
          </div>
        </div>
      )}
    </div>
  );
};

