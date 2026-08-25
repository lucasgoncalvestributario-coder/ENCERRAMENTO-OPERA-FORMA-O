import React, { useState, useRef, useEffect, useCallback } from 'react';
import { PhotoAdjustments, TemplateCalibrationConfig } from '../types';
import {
  Crop,
  ZoomIn,
  ZoomOut,
  RotateCcw,
  Move,
  Check,
  X,
  Play,
  Pause,
  Users,
  UserCheck,
  Truck,
  Sparkles,
  Compass,
  Eye,
  Layers,
} from 'lucide-react';
import { DEFAULT_CALIBRATION_CONFIG, OFFICIAL_TEMPLATE_URL, LOCAL_TEMPLATE_FALLBACK } from '../data/templateConfig';

interface MediaFramingModalProps {
  isOpen: boolean;
  onClose: () => void;
  mediaUrl: string;
  mediaType: 'image' | 'video';
  mediaFileName?: string;
  initialAdjustments: PhotoAdjustments;
  calibrationConfig?: TemplateCalibrationConfig;
  cidadeNome?: string;
  displayDate?: string;
  nomeFormando?: string;
  onSaveAdjustments: (adjustments: PhotoAdjustments) => void;
}

export const MediaFramingModal: React.FC<MediaFramingModalProps> = ({
  isOpen,
  onClose,
  mediaUrl,
  mediaType,
  mediaFileName,
  initialAdjustments,
  calibrationConfig = DEFAULT_CALIBRATION_CONFIG,
  cidadeNome = 'ARAUCÁRIA - PR',
  displayDate = '25/08',
  nomeFormando,
  onSaveAdjustments,
}) => {
  const [draftAdjustments, setDraftAdjustments] = useState<PhotoAdjustments>(initialAdjustments);
  const [isDragging, setIsDragging] = useState(false);
  const [dragStart, setDragStart] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [initialPan, setInitialPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [duration, setDuration] = useState(0);
  const [mediaDimensions, setMediaDimensions] = useState<{ width: number; height: number }>({ width: 0, height: 0 });
  const [viewMode, setViewMode] = useState<'full_art' | 'slot_only'>('full_art');
  const [templateSrc, setTemplateSrc] = useState(calibrationConfig.template?.imageUrl || OFFICIAL_TEMPLATE_URL);

  const videoRef = useRef<HTMLVideoElement | null>(null);
  const imageRef = useRef<HTMLImageElement | null>(null);
  const viewportRef = useRef<HTMLDivElement | null>(null);

  // Sync initial adjustments on open
  useEffect(() => {
    if (isOpen) {
      setDraftAdjustments(initialAdjustments);
      if (calibrationConfig.template?.imageUrl) {
        setTemplateSrc(calibrationConfig.template.imageUrl);
      }
    }
  }, [isOpen, initialAdjustments, calibrationConfig]);

  // Load natural dimensions for images
  useEffect(() => {
    if (mediaType === 'image' && mediaUrl) {
      const img = new Image();
      img.onload = () => {
        setMediaDimensions({ width: img.naturalWidth, height: img.naturalHeight });
      };
      img.src = mediaUrl;
    }
  }, [mediaUrl, mediaType]);

  // Handle Video metadata
  const handleLoadedMetadata = () => {
    if (videoRef.current) {
      setDuration(videoRef.current.duration || 0);
      setMediaDimensions({
        width: videoRef.current.videoWidth || 0,
        height: videoRef.current.videoHeight || 0,
      });
    }
  };

  const handleTimeUpdate = () => {
    if (videoRef.current) {
      setCurrentTime(videoRef.current.currentTime || 0);
    }
  };

  const togglePlay = () => {
    if (videoRef.current) {
      if (videoRef.current.paused) {
        videoRef.current.play();
        setIsPlaying(true);
      } else {
        videoRef.current.pause();
        setIsPlaying(false);
      }
    }
  };

  // Zoom Handler
  const handleZoomChange = (newZoom: number) => {
    const clamped = Math.min(3.5, Math.max(0.5, Number(newZoom.toFixed(2))));
    setDraftAdjustments((prev) => ({ ...prev, zoom: clamped }));
  };

  // Pan Handlers
  const handlePanChange = (panX: number, panY: number) => {
    setDraftAdjustments((prev) => ({
      ...prev,
      panX: Math.min(180, Math.max(-180, Math.round(panX))),
      panY: Math.min(180, Math.max(-180, Math.round(panY))),
    }));
  };

  // Direct Mouse Drag
  const handleMouseDown = (e: React.MouseEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDragging(true);
    setDragStart({ x: e.clientX, y: e.clientY });
    setInitialPan({ x: draftAdjustments.panX, y: draftAdjustments.panY });
  };

  const handleMouseMove = useCallback(
    (e: MouseEvent) => {
      if (!isDragging) return;
      const dx = e.clientX - dragStart.x;
      const dy = e.clientY - dragStart.y;
      handlePanChange(initialPan.x + dx, initialPan.y + dy);
    },
    [isDragging, dragStart, initialPan]
  );

  const handleMouseUp = useCallback(() => {
    setIsDragging(false);
  }, []);

  // Direct Touch Drag
  const handleTouchStart = (e: React.TouchEvent<HTMLDivElement>) => {
    if (e.touches.length === 1) {
      setIsDragging(true);
      setDragStart({ x: e.touches[0].clientX, y: e.touches[0].clientY });
      setInitialPan({ x: draftAdjustments.panX, y: draftAdjustments.panY });
    }
  };

  const handleTouchMove = (e: React.TouchEvent<HTMLDivElement>) => {
    if (!isDragging || e.touches.length !== 1) return;
    const dx = e.touches[0].clientX - dragStart.x;
    const dy = e.touches[0].clientY - dragStart.y;
    handlePanChange(initialPan.x + dx, initialPan.y + dy);
  };

  const handleTouchEnd = () => {
    setIsDragging(false);
  };

  // Wheel Zoom on Viewport
  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.08 : -0.08;
    handleZoomChange(draftAdjustments.zoom + delta);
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

  // Presets
  const applyPreset = (preset: 'center' | 'faces' | 'machine' | 'fill' | 'full_class') => {
    switch (preset) {
      case 'center':
        setDraftAdjustments({
          zoom: calibrationConfig.media?.defaultZoom || 1.0,
          panX: 0,
          panY: 0,
        });
        break;
      case 'faces':
        setDraftAdjustments({
          zoom: 1.15,
          panX: 0,
          panY: 28,
        });
        break;
      case 'machine':
        setDraftAdjustments({
          zoom: 1.2,
          panX: 0,
          panY: -15,
        });
        break;
      case 'full_class':
        setDraftAdjustments({
          zoom: 1.0,
          panX: 0,
          panY: 10,
        });
        break;
      case 'fill':
        setDraftAdjustments({
          zoom: 1.35,
          panX: 0,
          panY: 0,
        });
        break;
    }
  };

  if (!isOpen) return null;

  const { date, media } = calibrationConfig;
  const cityConfig = calibrationConfig.city || calibrationConfig.cityCluster || DEFAULT_CALIBRATION_CONFIG.city;

  const mediaLeft = media.leftPercent;
  const mediaTop = media.topPercent;
  const mediaWidth = media.widthPercent;
  const mediaHeight = media.heightPercent;
  const borderRadius = media.borderRadiusPercent || 2.8;

  const cityX = cityConfig?.xPercent ?? 50.0;
  const cityY = cityConfig?.yPercent ?? 82.5;
  const cityFontSize = cityConfig?.fontSize ?? 26;
  const cityLetterSpacing = cityConfig?.letterSpacing ?? 1.5;
  const cityTextColor = cityConfig?.textColor ?? '#fef08a';
  const cityFontWeight = cityConfig?.fontWeight ?? '900';
  const showCityBg = cityConfig?.showBackground !== false;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/85 backdrop-blur-xl animate-fade-in overflow-y-auto">
      <div className="bg-zinc-950 border-2 border-amber-500/50 rounded-3xl w-full max-w-5xl max-h-[95vh] flex flex-col shadow-[0_0_60px_rgba(212,175,55,0.3)] overflow-hidden my-auto">
        {/* =========================================================
            MODAL HEADER
            ========================================================= */}
        <div className="p-4 sm:p-5 border-b border-zinc-800 bg-zinc-900/90 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/10 border border-amber-500/30 flex items-center justify-center text-amber-400">
              <Crop className="w-5 h-5" />
            </div>
            <div>
              <h2 className="text-sm sm:text-base font-black text-white uppercase tracking-wider font-montserrat flex items-center gap-2">
                Simulação e Enquadramento da Arte Oficial
              </h2>
              <p className="text-[11px] text-zinc-400">
                Veja a simulação exata de como a foto/vídeo vai ficar impressa e posicionada no modelo final
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* View Mode Toggle Button */}
            <div className="bg-zinc-900 border border-zinc-700 p-1 rounded-xl flex items-center gap-1">
              <button
                type="button"
                onClick={() => setViewMode('full_art')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'full_art'
                    ? 'bg-amber-400 text-black shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="Simulação completa da arte final"
              >
                <Eye className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Arte Completa</span>
              </button>
              <button
                type="button"
                onClick={() => setViewMode('slot_only')}
                className={`px-3 py-1.5 rounded-lg text-xs font-bold flex items-center gap-1.5 transition-all cursor-pointer ${
                  viewMode === 'slot_only'
                    ? 'bg-amber-400 text-black shadow-md'
                    : 'text-zinc-400 hover:text-white'
                }`}
                title="Foco apenas na caixa de recorte"
              >
                <Layers className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Somente Recorte</span>
              </button>
            </div>

            <button
              type="button"
              onClick={onClose}
              className="p-2 rounded-xl bg-zinc-800/80 hover:bg-zinc-800 text-zinc-400 hover:text-white border border-zinc-700 transition-colors cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* =========================================================
            MODAL BODY (SIMULATION ON THE LEFT + CONTROLS ON THE RIGHT)
            ========================================================= */}
        <div className="flex-1 overflow-y-auto grid grid-cols-1 lg:grid-cols-12 gap-6 p-4 sm:p-6 items-center">
          {/* LEFT: EXACT LIVE SIMULATION CANVAS (7 COLS) */}
          <div className="lg:col-span-7 flex flex-col items-center justify-center">
            {viewMode === 'full_art' ? (
              /* EXACT FULL ARTWORK SIMULATION */
              <div
                ref={viewportRef}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onWheel={handleWheel}
                className={`relative w-full max-w-[360px] sm:max-w-[400px] aspect-[4/5] bg-black rounded-2xl overflow-hidden border-2 border-amber-400/80 shadow-[0_20px_50px_rgba(0,0,0,0.9)] select-none transition-shadow ${
                  isDragging ? 'cursor-grabbing shadow-[0_0_35px_rgba(212,175,55,0.4)]' : 'cursor-grab hover:border-amber-300'
                }`}
              >
                {/* 1. Official Template Background */}
                <img
                  src={templateSrc}
                  alt="Template Oficial"
                  crossOrigin="anonymous"
                  onError={() => setTemplateSrc(LOCAL_TEMPLATE_FALLBACK)}
                  className="absolute inset-0 w-full h-full object-fill z-0 pointer-events-none select-none"
                />

                {/* 2. Live Media Slot (positioned with calibrated coordinates) */}
                <div
                  className="absolute z-10 overflow-hidden select-none ring-1 ring-amber-400/50"
                  style={{
                    left: `${mediaLeft}%`,
                    top: `${mediaTop}%`,
                    width: `${mediaWidth}%`,
                    height: `${mediaHeight}%`,
                    borderRadius: `${borderRadius}%`,
                  }}
                >
                  {mediaType === 'video' ? (
                    <video
                      ref={videoRef}
                      src={mediaUrl}
                      onLoadedMetadata={handleLoadedMetadata}
                      onTimeUpdate={handleTimeUpdate}
                      autoPlay
                      loop
                      playsInline
                      muted
                      className="w-full h-full object-cover pointer-events-none transition-transform duration-75 will-change-transform"
                      style={{
                        transform: `translate(${draftAdjustments.panX}px, ${draftAdjustments.panY}px) scale(${draftAdjustments.zoom})`,
                        transformOrigin: 'center center',
                      }}
                    />
                  ) : (
                    <img
                      ref={imageRef}
                      src={mediaUrl}
                      alt="Enquadramento da Foto"
                      className="w-full h-full object-cover pointer-events-none transition-transform duration-75 will-change-transform select-none"
                      style={{
                        transform: `translate(${draftAdjustments.panX}px, ${draftAdjustments.panY}px) scale(${draftAdjustments.zoom})`,
                        transformOrigin: 'center center',
                      }}
                    />
                  )}

                  {/* Grid / Thirds Guide lines */}
                  <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-30">
                    <div className="border-r border-b border-amber-300"></div>
                    <div className="border-r border-b border-amber-300"></div>
                    <div className="border-b border-amber-300"></div>
                    <div className="border-r border-b border-amber-300"></div>
                    <div className="border-r border-b border-amber-300"></div>
                    <div className="border-b border-amber-300"></div>
                    <div className="border-r border-b border-amber-300"></div>
                    <div className="border-r border-b border-amber-300"></div>
                    <div></div>
                  </div>
                </div>

                {/* 3. Live Date Typography Overlay */}
                <div
                  className="absolute z-20 flex items-center justify-center pointer-events-none select-none"
                  style={{
                    left: `${date.leftPercent}%`,
                    top: `${date.topPercent}%`,
                    width: `${date.widthPercent}%`,
                    height: `${date.heightPercent}%`,
                  }}
                >
                  <span
                    className="font-montserrat text-black tracking-tight select-none"
                    style={{
                      fontSize: 'clamp(14px, 4.5vw, 20px)',
                      fontWeight: date.fontWeight || '900',
                      letterSpacing: `${date.letterSpacing || -0.5}px`,
                      lineHeight: 1,
                    }}
                  >
                    {displayDate}
                  </span>
                </div>

                {/* 4. Live City Badge Typography Overlay */}
                <div
                  className="absolute z-20 pointer-events-none select-none -translate-x-1/2 -translate-y-1/2 flex items-center justify-center max-w-[90%]"
                  style={{
                    left: `${cityX}%`,
                    top: `${cityY}%`,
                  }}
                >
                  <div
                    className={
                      showCityBg
                        ? 'px-4 py-1 rounded-full bg-gradient-to-r from-black/90 via-zinc-950/95 to-black/90 border border-amber-400/70 shadow-[0_4px_16px_rgba(0,0,0,0.8),0_0_12px_rgba(212,175,55,0.3)] backdrop-blur-sm'
                        : ''
                    }
                  >
                    <span
                      className="font-montserrat uppercase whitespace-nowrap block text-center select-none"
                      style={{
                        fontSize: 'clamp(12px, 3.2vw, 15px)',
                        fontWeight: cityFontWeight,
                        letterSpacing: `${cityLetterSpacing}px`,
                        color: cityTextColor,
                        textShadow: showCityBg ? '0 1px 4px rgba(0,0,0,0.8)' : '0 2px 8px rgba(0,0,0,0.9)',
                      }}
                    >
                      {cidadeNome}
                    </span>
                  </div>
                </div>

                {/* Live Gesture Hint */}
                <div className="absolute bottom-2 left-1/2 -translate-x-1/2 bg-black/85 backdrop-blur-md px-3 py-1 rounded-full border border-amber-500/40 text-[10px] text-amber-300 font-semibold flex items-center gap-1.5 pointer-events-none shadow-lg z-30">
                  <Move className="w-3 h-3 text-amber-400" />
                  <span>Arraste diretamente sobre a arte para enquadrar</span>
                </div>
              </div>
            ) : (
              /* ISOLATED SLOT VIEW */
              <div
                ref={viewportRef}
                onMouseDown={handleMouseDown}
                onTouchStart={handleTouchStart}
                onTouchMove={handleTouchMove}
                onTouchEnd={handleTouchEnd}
                onWheel={handleWheel}
                className={`relative w-full max-w-[360px] sm:max-w-[400px] aspect-[1/0.92] bg-zinc-900 rounded-2xl overflow-hidden border-2 border-amber-400 shadow-2xl select-none transition-shadow ${
                  isDragging ? 'cursor-grabbing shadow-[0_0_30px_rgba(212,175,55,0.4)]' : 'cursor-grab hover:border-amber-300'
                }`}
              >
                {mediaType === 'video' ? (
                  <div className="w-full h-full relative overflow-hidden bg-black flex items-center justify-center">
                    <video
                      ref={videoRef}
                      src={mediaUrl}
                      onLoadedMetadata={handleLoadedMetadata}
                      onTimeUpdate={handleTimeUpdate}
                      autoPlay
                      loop
                      playsInline
                      muted
                      className="w-full h-full object-cover transition-transform duration-75 pointer-events-none will-change-transform"
                      style={{
                        transform: `translate(${draftAdjustments.panX}px, ${draftAdjustments.panY}px) scale(${draftAdjustments.zoom})`,
                        transformOrigin: 'center center',
                      }}
                    />
                  </div>
                ) : (
                  <div className="w-full h-full relative overflow-hidden bg-black flex items-center justify-center">
                    <img
                      ref={imageRef}
                      src={mediaUrl}
                      alt="Ajuste de enquadramento"
                      className="w-full h-full object-cover transition-transform duration-75 pointer-events-none will-change-transform"
                      style={{
                        transform: `translate(${draftAdjustments.panX}px, ${draftAdjustments.panY}px) scale(${draftAdjustments.zoom})`,
                        transformOrigin: 'center center',
                      }}
                    />
                  </div>
                )}

                {/* Grid Overlay */}
                <div className="absolute inset-0 pointer-events-none grid grid-cols-3 grid-rows-3 opacity-30">
                  <div className="border-r border-b border-amber-300"></div>
                  <div className="border-r border-b border-amber-300"></div>
                  <div className="border-b border-amber-300"></div>
                  <div className="border-r border-b border-amber-300"></div>
                  <div className="border-r border-b border-amber-300"></div>
                  <div className="border-b border-amber-300"></div>
                  <div className="border-r border-b border-amber-300"></div>
                  <div className="border-r border-b border-amber-300"></div>
                  <div></div>
                </div>
              </div>
            )}

            {/* Video Scrubber & Playback Controls */}
            {mediaType === 'video' && (
              <div className="w-full max-w-[360px] sm:max-w-[400px] mt-3 bg-zinc-900/90 border border-zinc-800 p-2.5 rounded-2xl flex items-center gap-3">
                <button
                  type="button"
                  onClick={togglePlay}
                  className="p-2 bg-amber-500 hover:bg-amber-400 text-black rounded-xl font-bold transition-transform active:scale-95 cursor-pointer"
                  title={isPlaying ? 'Pausar vídeo' : 'Reproduzir vídeo'}
                >
                  {isPlaying ? <Pause className="w-4 h-4" /> : <Play className="w-4 h-4 fill-current" />}
                </button>

                <div className="flex-1 space-y-1">
                  <div className="flex justify-between text-[10px] text-zinc-400 font-mono">
                    <span>{currentTime.toFixed(1)}s</span>
                    <span>{duration.toFixed(1)}s</span>
                  </div>
                  <input
                    type="range"
                    min="0"
                    max={duration || 10}
                    step="0.1"
                    value={currentTime}
                    onChange={(e) => {
                      const val = parseFloat(e.target.value);
                      setCurrentTime(val);
                      if (videoRef.current) {
                        videoRef.current.currentTime = val;
                      }
                    }}
                    className="w-full h-1.5 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                  />
                </div>
              </div>
            )}

            {/* Media Information Pill */}
            <div className="mt-3 flex items-center gap-2 text-[11px] text-zinc-400 bg-zinc-900/60 px-3 py-1 rounded-xl border border-zinc-800">
              <span className="font-semibold text-zinc-300 truncate max-w-[180px]">
                {mediaFileName || (mediaType === 'video' ? 'video_turma.mp4' : 'foto_turma.jpg')}
              </span>
              {mediaDimensions.width > 0 && (
                <>
                  <span className="text-zinc-600">•</span>
                  <span className="font-mono text-amber-300/80">
                    {mediaDimensions.width} × {mediaDimensions.height}px
                  </span>
                </>
              )}
            </div>
          </div>

          {/* RIGHT: ADJUSTMENT CONTROLS & PRESETS (5 COLS) */}
          <div className="lg:col-span-5 space-y-5 bg-zinc-900/60 p-4 sm:p-5 rounded-3xl border border-zinc-800">
            {/* Quick Presets */}
            <div>
              <label className="block text-xs font-black uppercase text-amber-400 tracking-wider mb-2.5 flex items-center gap-1.5">
                <Sparkles className="w-3.5 h-3.5" />
                <span>Enquadramentos Rápidos</span>
              </label>
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => applyPreset('center')}
                  className="p-2.5 bg-zinc-800 hover:bg-zinc-700 hover:text-amber-300 text-zinc-200 rounded-xl border border-zinc-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <RotateCcw className="w-3.5 h-3.5 text-amber-400" />
                  <span>Centralizar</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyPreset('full_class')}
                  className="p-2.5 bg-zinc-800 hover:bg-zinc-700 hover:text-amber-300 text-zinc-200 rounded-xl border border-zinc-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Users className="w-3.5 h-3.5 text-amber-400" />
                  <span>Turma Inteira</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyPreset('faces')}
                  className="p-2.5 bg-zinc-800 hover:bg-zinc-700 hover:text-amber-300 text-zinc-200 rounded-xl border border-zinc-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <UserCheck className="w-3.5 h-3.5 text-amber-400" />
                  <span>Foco nos Rostos</span>
                </button>

                <button
                  type="button"
                  onClick={() => applyPreset('machine')}
                  className="p-2.5 bg-zinc-800 hover:bg-zinc-700 hover:text-amber-300 text-zinc-200 rounded-xl border border-zinc-700 text-xs font-bold flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Truck className="w-3.5 h-3.5 text-amber-400" />
                  <span>Foco na Máquina</span>
                </button>
              </div>
            </div>

            {/* Zoom Slider */}
            <div className="space-y-2 pt-2 border-t border-zinc-800">
              <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                <span className="flex items-center gap-1.5 text-amber-300">
                  <ZoomIn className="w-3.5 h-3.5" />
                  Zoom / Escala
                </span>
                <span className="font-mono text-amber-400 font-black">
                  {Math.round(draftAdjustments.zoom * 100)}%
                </span>
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => handleZoomChange(draftAdjustments.zoom - 0.1)}
                  className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg border border-zinc-700 cursor-pointer"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min="0.5"
                  max="3.0"
                  step="0.05"
                  value={draftAdjustments.zoom}
                  onChange={(e) => handleZoomChange(parseFloat(e.target.value) || 1.0)}
                  className="flex-1 h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
                <button
                  type="button"
                  onClick={() => handleZoomChange(draftAdjustments.zoom + 0.1)}
                  className="p-2 bg-zinc-800 hover:bg-zinc-700 text-zinc-300 rounded-lg border border-zinc-700 cursor-pointer"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            {/* Horizontal & Vertical Pan Sliders */}
            <div className="space-y-3 pt-2 border-t border-zinc-800">
              {/* Pan X */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <Compass className="w-3.5 h-3.5 text-amber-400" />
                    Posição Horizontal (X)
                  </span>
                  <span className="font-mono text-amber-400 font-bold">
                    {draftAdjustments.panX > 0 ? `+${draftAdjustments.panX}` : draftAdjustments.panX}px
                  </span>
                </div>
                <input
                  type="range"
                  min="-150"
                  max="150"
                  step="2"
                  value={draftAdjustments.panX}
                  onChange={(e) => handlePanChange(parseInt(e.target.value) || 0, draftAdjustments.panY)}
                  className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>

              {/* Pan Y */}
              <div className="space-y-1">
                <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                  <span className="flex items-center gap-1.5">
                    <Move className="w-3.5 h-3.5 text-amber-400" />
                    Posição Vertical (Y)
                  </span>
                  <span className="font-mono text-amber-400 font-bold">
                    {draftAdjustments.panY > 0 ? `+${draftAdjustments.panY}` : draftAdjustments.panY}px
                  </span>
                </div>
                <input
                  type="range"
                  min="-150"
                  max="150"
                  step="2"
                  value={draftAdjustments.panY}
                  onChange={(e) => handlePanChange(draftAdjustments.panX, parseInt(e.target.value) || 0)}
                  className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                />
              </div>
            </div>
          </div>
        </div>

        {/* =========================================================
            MODAL FOOTER (CONFIRM & DISCARD)
            ========================================================= */}
        <div className="p-4 sm:p-5 border-t border-zinc-800 bg-zinc-900/90 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={() => {
              setDraftAdjustments({
                zoom: calibrationConfig.media?.defaultZoom || 1.0,
                panX: 0,
                panY: 0,
              });
            }}
            className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700 font-bold text-xs flex items-center gap-1.5 transition-all cursor-pointer"
          >
            <RotateCcw className="w-4 h-4" />
            <span>Restaurar Padrão</span>
          </button>

          <div className="flex items-center gap-2.5">
            <button
              type="button"
              onClick={onClose}
              className="px-4 py-2.5 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white border border-zinc-700 font-bold text-xs transition-all cursor-pointer"
            >
              Cancelar
            </button>

            <button
              type="button"
              id="confirm-media-framing-btn"
              onClick={() => {
                onSaveAdjustments(draftAdjustments);
                onClose();
              }}
              className="px-6 py-2.5 rounded-xl bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 hover:brightness-110 active:scale-95 text-black font-montserrat font-black text-xs uppercase tracking-wider flex items-center gap-2 shadow-lg shadow-amber-500/20 transition-all cursor-pointer"
            >
              <Check className="w-4 h-4 stroke-[3]" />
              <span>Aplicar Enquadramento</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
