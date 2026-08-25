import React, { useState, useRef, useEffect, useCallback } from 'react';
import { TemplateCalibrationConfig, EncerramentoData } from '../types';
import {
  DEFAULT_CALIBRATION_CONFIG,
  exportCalibrationToString,
  importCalibrationFromString,
} from '../data/templateConfig';
import { TemplateArtCanvas } from './TemplateArtCanvas';
import { SyncCalibrationModal } from './SyncCalibrationModal';
import {
  Sliders,
  Save,
  RotateCcw,
  AlertTriangle,
  Calendar,
  MapPin,
  Image as ImageIcon,
  Video as VideoIcon,
  Check,
  X,
  Eye,
  EyeOff,
  Square,
  Move,
  ZoomIn,
  ZoomOut,
  ArrowUp,
  ArrowDown,
  ArrowLeft,
  ArrowRight,
  Shield,
  Layers,
  Crosshair,
  Sparkles,
  CheckCircle2,
  Upload,
  Type,
  Share2,
  Copy,
  ClipboardPaste,
  Download,
  Smartphone,
  Laptop,
} from 'lucide-react';

interface CalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig: TemplateCalibrationConfig;
  onSaveCalibration: (newConfig: TemplateCalibrationConfig) => Promise<void>;
  onResetToDefault: () => Promise<void>;
}

type CalibrationTab = 'media' | 'city' | 'cityCluster' | 'date' | 'transfer';
type PreviewMediaMode = 'sample_photo' | 'sample_video' | 'black_box';

export const CalibrationModal: React.FC<CalibrationModalProps> = ({
  isOpen,
  onClose,
  currentConfig,
  onSaveCalibration,
  onResetToDefault,
}) => {
  const [draftConfig, setDraftConfig] = useState<TemplateCalibrationConfig>(currentConfig);
  const [activeTab, setActiveTab] = useState<CalibrationTab>('media');
  const [previewMediaMode, setPreviewMediaMode] = useState<PreviewMediaMode>('sample_photo');
  const [calibrationZoom, setCalibrationZoom] = useState<number>(100);
  const [showGuides, setShowGuides] = useState<boolean>(true);
  const [validationWarning, setValidationWarning] = useState<string | null>(null);

  // Modals & Feedback
  const [isSaving, setIsSaving] = useState(false);
  const [saveSuccessToast, setSaveSuccessToast] = useState(false);
  const [showConfirmSave, setShowConfirmSave] = useState(false);
  const [showConfirmReset, setShowConfirmReset] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [copySuccessToast, setCopySuccessToast] = useState(false);

  // Embedded Transfer State
  const [pastedCodeDirect, setPastedCodeDirect] = useState('');
  const [directImportError, setDirectImportError] = useState<string | null>(null);
  const [directImportSuccess, setDirectImportSuccess] = useState(false);

  // Test media
  const [customTestPhotoUrl, setCustomTestPhotoUrl] = useState<string>(
    'https://images.unsplash.com/photo-1541888946425-d0fbb186156f?w=1000&auto=format&fit=crop&q=80'
  );
  const [customTestVideoUrl, setCustomTestVideoUrl] = useState<string>(
    'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4'
  );
  const testPhotoInputRef = useRef<HTMLInputElement>(null);
  const testVideoInputRef = useRef<HTMLInputElement>(null);

  // Sync draft when opened
  useEffect(() => {
    if (isOpen) {
      setDraftConfig(JSON.parse(JSON.stringify(currentConfig)));
      setValidationWarning(null);
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen, currentConfig]);

  // Calculations in pixels (based on 1080 x 1350)
  const templateW = 1080;
  const templateH = 1350;

  const mediaTopPx = Math.round((draftConfig.media.topPercent / 100) * templateH);
  const mediaBottomPx = Math.round((draftConfig.media.bottomPercent / 100) * templateH);
  const mediaLeftPx = Math.round((draftConfig.media.leftPercent / 100) * templateW);
  const mediaRightPx = Math.round((draftConfig.media.rightPercent / 100) * templateW);
  const mediaWidthPx = Math.round((draftConfig.media.widthPercent / 100) * templateW);
  const mediaHeightPx = Math.round((draftConfig.media.heightPercent / 100) * templateH);

  // City calculations
  const city = draftConfig.city || draftConfig.cityCluster || DEFAULT_CALIBRATION_CONFIG.city;
  const cityX_px = Math.round(((city?.xPercent ?? 50) / 100) * templateW);
  const cityY_px = Math.round(((city?.yPercent ?? 82.5) / 100) * templateH);

  // Safe setter for Media position
  const handleUpdateMediaBounds = (field: 'top' | 'bottom' | 'left' | 'right', value: number) => {
    setDraftConfig((prev) => {
      let top = prev.media.topPercent;
      let bottom = prev.media.bottomPercent;
      let left = prev.media.leftPercent;
      let right = prev.media.rightPercent;

      if (field === 'top') top = Math.max(0, Math.min(bottom - 5, Number(value.toFixed(1))));
      if (field === 'bottom') bottom = Math.max(top + 5, Math.min(100, Number(value.toFixed(1))));
      if (field === 'left') left = Math.max(0, Math.min(right - 5, Number(value.toFixed(1))));
      if (field === 'right') right = Math.max(left + 5, Math.min(100, Number(value.toFixed(1))));

      const widthPercent = Number((right - left).toFixed(2));
      const heightPercent = Number((bottom - top).toFixed(2));

      return {
        ...prev,
        media: {
          ...prev.media,
          topPercent: top,
          bottomPercent: bottom,
          leftPercent: left,
          rightPercent: right,
          widthPercent,
          heightPercent,
        },
      };
    });
  };

  // Safe setter for City
  const handleUpdateCity = (patch: Partial<typeof city>) => {
    setDraftConfig((prev) => {
      const currentCity = prev.city || prev.cityCluster || DEFAULT_CALIBRATION_CONFIG.city;
      const updated = {
        ...currentCity,
        ...patch,
      };
      return {
        ...prev,
        city: updated,
        cityCluster: updated,
      };
    });
  };

  // Custom photo upload for testing
  const handleUploadTestPhoto = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setCustomTestPhotoUrl(url);
      setPreviewMediaMode('sample_photo');
    }
  };

  // Custom video upload for testing
  const handleUploadTestVideo = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      const url = URL.createObjectURL(file);
      setCustomTestVideoUrl(url);
      setPreviewMediaMode('sample_video');
    }
  };

  const handleSave = async () => {
    setIsSaving(true);
    try {
      await onSaveCalibration(draftConfig);
      setSaveSuccessToast(true);
      setShowConfirmSave(false);
      setTimeout(() => {
        setSaveSuccessToast(false);
        onClose();
      }, 1400);
    } catch (err) {
      console.error(err);
      alert('Erro ao salvar calibração.');
    } finally {
      setIsSaving(false);
    }
  };

  const handleReset = async () => {
    try {
      await onResetToDefault();
      setDraftConfig(DEFAULT_CALIBRATION_CONFIG);
      setShowConfirmReset(false);
      setSaveSuccessToast(true);
      setTimeout(() => setSaveSuccessToast(false), 1400);
    } catch (err) {
      console.error(err);
    }
  };

  // Quick Copy calibration to clipboard
  const handleQuickCopyCalibration = async () => {
    try {
      const code = exportCalibrationToString(draftConfig);
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(code);
      } else {
        const textArea = document.createElement('textarea');
        textArea.value = code;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopySuccessToast(true);
      setTimeout(() => setCopySuccessToast(false), 2500);
    } catch (e) {
      setCopySuccessToast(true);
      setTimeout(() => setCopySuccessToast(false), 2500);
    }
  };

  // Apply imported calibration
  const handleApplySyncedConfig = async (newConfig: TemplateCalibrationConfig) => {
    setDraftConfig(newConfig);
    try {
      await onSaveCalibration(newConfig);
      setSaveSuccessToast(true);
      setTimeout(() => setSaveSuccessToast(false), 2000);
    } catch (e) {
      console.warn('Could not auto-save, draft updated:', e);
    }
  };

  // Direct paste in tab
  const handleDirectImportFromPasted = async () => {
    setDirectImportError(null);
    setDirectImportSuccess(false);
    try {
      const validated = importCalibrationFromString(pastedCodeDirect);
      await handleApplySyncedConfig(validated);
      setDirectImportSuccess(true);
      setTimeout(() => setDirectImportSuccess(false), 2500);
    } catch (err: any) {
      setDirectImportError(err.message || 'Código inválido.');
    }
  };

  // Create preview homage data for the canvas
  const previewData: EncerramentoData = {
    id: 'calib-preview',
    rawDate: '2026-08-25',
    displayDate: '25/08',
    cidadeId: 'preview-cid',
    cidadeNome: 'ARAUCÁRIA - PR',
    mediaType: previewMediaMode === 'sample_video' ? 'video' : 'image',
    mediaUrl: previewMediaMode === 'sample_video' ? customTestVideoUrl : customTestPhotoUrl,
    audioEnabled: false,
    adjustments: {
      zoom: 1.0,
      panX: 0,
      panY: 0,
    },
    createdAt: new Date().toISOString(),
  };

  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-2 sm:p-4 bg-black/90 backdrop-blur-xl animate-in fade-in duration-200 overflow-y-auto overscroll-contain">
      {/* Toast Notification: Saved */}
      {saveSuccessToast && (
        <div className="fixed top-6 z-[100] flex items-center gap-3 bg-emerald-500 text-black px-6 py-3 rounded-2xl shadow-2xl font-black text-sm tracking-wide animate-in slide-in-from-top-4 duration-200">
          <CheckCircle2 className="w-5 h-5 stroke-[3]" />
          <span>Calibração salva como padrão oficial com sucesso!</span>
        </div>
      )}

      {/* Toast Notification: Copied */}
      {copySuccessToast && (
        <div className="fixed top-6 z-[100] flex items-center gap-3 bg-amber-400 text-black px-6 py-3 rounded-2xl shadow-2xl font-black text-sm tracking-wide animate-in slide-in-from-top-4 duration-200">
          <Check className="w-5 h-5 stroke-[3]" />
          <span>Código de calibração copiado! Pronto para colar no outro aparelho.</span>
        </div>
      )}

      {/* Main Modal Card */}
      <div className="relative w-full max-w-7xl h-[94vh] bg-zinc-950 border border-amber-500/30 rounded-3xl shadow-2xl flex flex-col overflow-hidden text-zinc-100">
        {/* =================================================================
            HEADER: TITLE & ACTIONS
            ================================================================= */}
        <div className="flex items-center justify-between px-6 py-4 border-b border-zinc-800 bg-zinc-900/80 backdrop-blur-md">
          <div className="flex items-center gap-3">
            <div className="w-10 h-10 rounded-2xl bg-amber-500/20 border border-amber-500/40 flex items-center justify-center text-amber-400">
              <Sliders className="w-5 h-5" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h2 className="text-lg font-black text-amber-100 tracking-wide">
                  Calibração da Composição Oficial
                </h2>
                <span className="text-[10px] uppercase font-black px-2 py-0.5 rounded-full bg-amber-500/20 text-amber-300 border border-amber-500/40">
                  Modelo Fixo + Ícone Transparente
                </span>
              </div>
              <p className="text-xs text-zinc-400">
                Ajuste a posição do vídeo sobre o quadrado branco e a posição conjunta do Nome da Cidade + Ícone.
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2">
            {/* Transfer / Sync Button between devices */}
            <button
              type="button"
              id="open-sync-calibration-btn"
              onClick={() => setIsSyncModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-bold text-amber-300 bg-amber-500/10 hover:bg-amber-500/20 rounded-xl border border-amber-500/40 hover:border-amber-400 transition-all cursor-pointer shadow-sm"
              title="Copiar calibração deste aparelho ou colar calibração de outro aparelho"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden sm:inline">Copiar / Colar (Outro Aparelho)</span>
              <span className="sm:hidden">Transferir</span>
            </button>

            <button
              type="button"
              onClick={() => setShowConfirmReset(true)}
              className="flex items-center gap-1.5 px-3 py-2 text-xs font-semibold text-zinc-400 hover:text-red-300 bg-zinc-900 hover:bg-red-950/40 rounded-xl border border-zinc-800 hover:border-red-500/30 transition-all cursor-pointer"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Restaurar Fábrica</span>
            </button>

            <button
              type="button"
              onClick={() => setShowConfirmSave(true)}
              className="flex items-center gap-2 px-5 py-2 text-xs font-black uppercase tracking-wider text-black bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 rounded-xl shadow-lg shadow-amber-500/20 hover:scale-105 active:scale-95 transition-all cursor-pointer"
            >
              <Save className="w-4 h-4" />
              <span>Salvar Como Padrão Oficial</span>
            </button>

            <button
              type="button"
              onClick={onClose}
              className="p-2 text-zinc-400 hover:text-white bg-zinc-900 hover:bg-zinc-800 rounded-xl border border-zinc-800 transition-all ml-2 cursor-pointer"
            >
              <X className="w-5 h-5" />
            </button>
          </div>
        </div>

        {/* =================================================================
            MAIN CONTENT (SPLIT VIEW)
            Left: Live Canvas Preview
            Right: Precision Controls Panel
            ================================================================= */}
        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden">
          {/* ===============================================================
              LEFT: VISUAL WORKSPACE & LIVE CANVAS
              =============================================================== */}
          <div className="flex-1 bg-zinc-900/50 p-4 flex flex-col items-center justify-center overflow-auto border-r border-zinc-800 relative">
            {/* Top Toolbar over Canvas */}
            <div className="w-full max-w-[540px] flex items-center justify-between gap-2 mb-2 px-2">
              {/* Media Selection for Testing */}
              <div className="flex items-center gap-1 bg-zinc-900/90 p-1 rounded-xl border border-zinc-800">
                <button
                  type="button"
                  onClick={() => setPreviewMediaMode('sample_photo')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewMediaMode === 'sample_photo'
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  <span>Foto</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewMediaMode('sample_video')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewMediaMode === 'sample_video'
                      ? 'bg-amber-500 text-black shadow-md'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <VideoIcon className="w-3.5 h-3.5" />
                  <span>Vídeo</span>
                </button>

                <button
                  type="button"
                  onClick={() => setPreviewMediaMode('black_box')}
                  className={`flex items-center gap-1.5 px-2.5 py-1 rounded-lg text-xs font-bold transition-all cursor-pointer ${
                    previewMediaMode === 'black_box'
                      ? 'bg-cyan-500 text-black shadow-md'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  <Square className="w-3.5 h-3.5" />
                  <span>Gabarito</span>
                </button>
              </div>

              {/* View Tools: Zoom & Toggle Guides */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => setShowGuides(!showGuides)}
                  className={`flex items-center gap-1 px-2.5 py-1 rounded-xl text-xs font-black uppercase tracking-wider border transition-all cursor-pointer ${
                    showGuides
                      ? 'bg-amber-500/20 text-amber-300 border-amber-500/40'
                      : 'bg-zinc-800 text-zinc-400 border-zinc-700'
                  }`}
                >
                  {showGuides ? <Eye className="w-3.5 h-3.5" /> : <EyeOff className="w-3.5 h-3.5" />}
                  <span>{showGuides ? 'Guias Ativas' : 'Ocultar Guias'}</span>
                </button>

                {/* Zoom Select */}
                <div className="flex items-center gap-1 bg-zinc-800 px-2 py-1 rounded-xl border border-zinc-700 text-xs font-bold">
                  <span className="text-zinc-400">Zoom:</span>
                  <select
                    value={calibrationZoom}
                    onChange={(e) => setCalibrationZoom(Number(e.target.value))}
                    className="bg-transparent text-amber-300 font-mono focus:outline-none cursor-pointer"
                  >
                    <option value={50}>50%</option>
                    <option value={75}>75%</option>
                    <option value={100}>100%</option>
                    <option value={150}>150%</option>
                    <option value={200}>200%</option>
                  </select>
                </div>
              </div>
            </div>

            {/* Validation warning if any */}
            {validationWarning && (
              <div className="mb-2 px-4 py-1.5 bg-red-950/80 border border-red-500/50 rounded-xl text-red-300 text-xs font-bold flex items-center gap-2 animate-bounce">
                <AlertTriangle className="w-4 h-4 text-red-400 flex-shrink-0" />
                <span>{validationWarning}</span>
              </div>
            )}

            {/* Canvas Container */}
            <div
              className="relative transition-transform duration-100 flex items-center justify-center select-none"
              style={{
                transform: `scale(${calibrationZoom / 100})`,
                transformOrigin: 'center center',
              }}
            >
              <TemplateArtCanvas
                data={previewData}
                calibration={draftConfig}
                isInteractive={false}
                showCalibrationGuides={showGuides}
                selectedGuide={activeTab === 'transfer' ? undefined : activeTab}
                onSelectGuide={(guide) => {
                  if (guide === 'media') setActiveTab('media');
                  if (guide === 'city' || guide === 'cityCluster') setActiveTab('city');
                  if (guide === 'date') setActiveTab('date');
                }}
                forceBlackBoxMode={previewMediaMode === 'black_box'}
                className="w-[360px] sm:w-[420px]"
              />
            </div>

            {/* Hint bar under canvas */}
            <div className="mt-3 text-[11px] text-zinc-400 bg-zinc-900/80 px-4 py-1.5 rounded-xl border border-zinc-800 flex items-center gap-2">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              <span>
                Ajuste os valores ao lado com precisão milimétrica para calibrar a arte oficial da Ópera Formação.
              </span>
            </div>
          </div>

          {/* ===============================================================
              RIGHT: NUMERIC PRECISION CONTROLS PANEL
              =============================================================== */}
          <div className="w-full lg:w-[460px] bg-zinc-950 p-4 sm:p-6 flex flex-col justify-between overflow-y-auto overscroll-contain touch-pan-y border-t lg:border-t-0 lg:border-l border-zinc-800">
            <div>
              {/* Tab Navigation (Media Cut, City, Date, Transfer) */}
              <div className="flex items-center p-1 bg-zinc-900 rounded-2xl border border-zinc-800 mb-6">
                <button
                  type="button"
                  onClick={() => setActiveTab('media')}
                  className={`flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === 'media'
                      ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <VideoIcon className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Vídeo</span>
                  <span className="sm:hidden">Vídeo</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('city')}
                  className={`flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === 'city' || activeTab === 'cityCluster'
                      ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <MapPin className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cidade</span>
                  <span className="sm:hidden">Cidade</span>
                </button>

                <button
                  type="button"
                  onClick={() => setActiveTab('date')}
                  className={`flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === 'date'
                      ? 'bg-amber-500 text-black shadow-lg shadow-amber-500/20'
                      : 'text-zinc-400 hover:text-white'
                  }`}
                >
                  <Calendar className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Data</span>
                  <span className="sm:hidden">Data</span>
                </button>

                <button
                  type="button"
                  id="tab-transfer-btn"
                  onClick={() => setActiveTab('transfer')}
                  className={`flex-1 py-2 rounded-xl text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 transition-all cursor-pointer ${
                    activeTab === 'transfer'
                      ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-black shadow-lg shadow-amber-500/20'
                      : 'text-amber-300/80 hover:text-amber-200'
                  }`}
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Copiar/Colar</span>
                  <span className="sm:hidden">Copiar</span>
                </button>
              </div>

              {/* =======================================================
                  TAB 1: ENQUADRAMENTO DO VÍDEO / QUADRADO BRANCO
                  ======================================================= */}
              {activeTab === 'media' && (
                <div className="space-y-5">
                  <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl">
                    <p className="text-xs text-amber-200 font-bold leading-relaxed">
                      Posicione a área do vídeo perfeitamente sobre o quadrado branco da imagem de fundo fixa.
                    </p>
                  </div>

                  {/* Summary Metric Strip */}
                  <div className="grid grid-cols-2 gap-2 bg-zinc-900/90 p-3 rounded-2xl border border-zinc-800 text-center">
                    <div>
                      <p className="text-[10px] text-zinc-400 font-bold uppercase">Largura × Altura (%)</p>
                      <p className="text-sm font-black text-amber-300 font-mono">
                        {draftConfig.media.widthPercent.toFixed(1)}% × {draftConfig.media.heightPercent.toFixed(1)}%
                      </p>
                    </div>

                    <div className="border-l border-zinc-800">
                      <p className="text-[10px] text-zinc-400 font-bold uppercase">Dimensões (1080×1350)</p>
                      <p className="text-sm font-black text-zinc-100 font-mono">
                        {mediaWidthPx} × {mediaHeightPx} px
                      </p>
                    </div>
                  </div>

                  {/* Top & Bottom Controls */}
                  <div className="bg-zinc-900/80 p-4 rounded-2xl border border-zinc-800 space-y-4">
                    {/* Top Boundary */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                        <span>Topo do Quadrado (Y Superior)</span>
                        <span className="font-mono text-amber-300">
                          {draftConfig.media.topPercent.toFixed(1)}% ({mediaTopPx}px)
                        </span>
                      </div>
                      <input
                        type="range"
                        min="15"
                        max="50"
                        step="0.1"
                        value={draftConfig.media.topPercent}
                        onChange={(e) => handleUpdateMediaBounds('top', parseFloat(e.target.value) || 0)}
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>

                    {/* Bottom Boundary */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                        <span>Base do Quadrado (Y Inferior)</span>
                        <span className="font-mono text-amber-300">
                          {draftConfig.media.bottomPercent.toFixed(1)}% ({mediaBottomPx}px)
                        </span>
                      </div>
                      <input
                        type="range"
                        min="60"
                        max="90"
                        step="0.1"
                        value={draftConfig.media.bottomPercent}
                        onChange={(e) => handleUpdateMediaBounds('bottom', parseFloat(e.target.value) || 0)}
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>

                    {/* Left Boundary */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                        <span>Margem Esquerda (X)</span>
                        <span className="font-mono text-amber-300">
                          {draftConfig.media.leftPercent.toFixed(1)}% ({mediaLeftPx}px)
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="25"
                        step="0.1"
                        value={draftConfig.media.leftPercent}
                        onChange={(e) => handleUpdateMediaBounds('left', parseFloat(e.target.value) || 0)}
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>

                    {/* Right Boundary */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                        <span>Margem Direita (X)</span>
                        <span className="font-mono text-amber-300">
                          {draftConfig.media.rightPercent.toFixed(1)}% ({mediaRightPx}px)
                        </span>
                      </div>
                      <input
                        type="range"
                        min="75"
                        max="100"
                        step="0.1"
                        value={draftConfig.media.rightPercent}
                        onChange={(e) => handleUpdateMediaBounds('right', parseFloat(e.target.value) || 0)}
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>

                    {/* Border Radius */}
                    <div className="space-y-1.5 pt-2 border-t border-zinc-800">
                      <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                        <span>Arredondamento dos Cantos</span>
                        <span className="font-mono text-amber-300">
                          {draftConfig.media.borderRadiusPercent.toFixed(1)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="8"
                        step="0.1"
                        value={draftConfig.media.borderRadiusPercent}
                        onChange={(e) =>
                          setDraftConfig((prev) => ({
                            ...prev,
                            media: {
                              ...prev.media,
                              borderRadiusPercent: parseFloat(e.target.value) || 0,
                            },
                          }))
                        }
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* =======================================================
                  TAB 2: POSICIONAMENTO, FUNDO TEMÁTICO E TIPOGRAFIA
                  ======================================================= */}
              {(activeTab === 'city' || activeTab === 'cityCluster') && (
                <div className="space-y-5">
                  <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl">
                    <p className="text-xs text-amber-200 font-bold leading-relaxed">
                      Ajuste a posição da Cidade na parte inferior da arte, com o fundo temático oficial da Ópera Formação (badge escuro com borda dourada).
                    </p>
                  </div>

                  {/* Fundo Temático Toggle */}
                  <div className="bg-zinc-900/80 p-4 rounded-2xl border border-zinc-800 space-y-3">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2">
                        <Sparkles className="w-4 h-4 text-amber-400" />
                        <div>
                          <p className="text-xs font-black text-white uppercase tracking-wider">
                            Fundo Temático (Ópera Nobre)
                          </p>
                          <p className="text-[11px] text-zinc-400">
                            Badge em degradê escuro com borda dourada e detalhes em diamante
                          </p>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() =>
                          handleUpdateCity({
                            showBackground: city?.showBackground === false ? true : false,
                          })
                        }
                        className={`w-12 h-6 flex items-center rounded-full p-1 cursor-pointer transition-colors duration-200 ease-in-out ${
                          city?.showBackground !== false ? 'bg-amber-500' : 'bg-zinc-700'
                        }`}
                      >
                        <div
                          className={`bg-white w-4 h-4 rounded-full shadow-md transform transition-transform duration-200 ease-in-out ${
                            city?.showBackground !== false ? 'translate-x-6' : 'translate-x-0'
                          }`}
                        />
                      </button>
                    </div>
                  </div>

                  {/* City Master Position */}
                  <div className="bg-zinc-900/80 p-4 rounded-2xl border border-zinc-800 space-y-4">
                    <div className="flex items-center justify-between">
                      <h3 className="text-xs font-black uppercase text-amber-400 tracking-wider flex items-center gap-1.5">
                        <Move className="w-3.5 h-3.5" />
                        <span>Posicionamento da Cidade</span>
                      </h3>
                    </div>

                    {/* Quick Position Presets */}
                    <div className="grid grid-cols-2 gap-2">
                      <button
                        type="button"
                        onClick={() => handleUpdateCity({ xPercent: 50, yPercent: 82.5 })}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                          Math.abs((city?.yPercent ?? 82.5) - 82.5) < 0.5
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800'
                        }`}
                      >
                        Parte Inferior (82.5% Padrão)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateCity({ xPercent: 50, yPercent: 79.0 })}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                          Math.abs((city?.yPercent ?? 82.5) - 79.0) < 0.5
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800'
                        }`}
                      >
                        Logo Abaixo do Vídeo (79.0%)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateCity({ xPercent: 50, yPercent: 86.0 })}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                          Math.abs((city?.yPercent ?? 82.5) - 86.0) < 0.5
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800'
                        }`}
                      >
                        Rodapé Inferior (86.0%)
                      </button>
                      <button
                        type="button"
                        onClick={() => handleUpdateCity({ xPercent: 50, yPercent: 17.5 })}
                        className={`py-1.5 px-2 rounded-xl text-[11px] font-bold border transition-all cursor-pointer ${
                          Math.abs((city?.yPercent ?? 82.5) - 17.5) < 0.5
                            ? 'bg-amber-500/20 border-amber-500 text-amber-300'
                            : 'bg-zinc-800/80 border-zinc-700 text-zinc-300 hover:text-white hover:bg-zinc-800'
                        }`}
                      >
                        Parte Superior (17.5%)
                      </button>
                    </div>

                    {/* Master Y */}
                    <div className="space-y-1.5 pt-1">
                      <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                        <span>Posição Vertical (Y)</span>
                        <span className="font-mono text-amber-300">
                          {(city?.yPercent ?? 82.5).toFixed(1)}% ({cityY_px}px)
                        </span>
                      </div>
                      <input
                        type="range"
                        min="5"
                        max="95"
                        step="0.1"
                        value={city?.yPercent ?? 82.5}
                        onChange={(e) => handleUpdateCity({ yPercent: parseFloat(e.target.value) || 82.5 })}
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>

                    {/* Master X */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                        <span>Posição Horizontal (X)</span>
                        <span className="font-mono text-amber-300">
                          {(city?.xPercent ?? 50).toFixed(1)}% ({cityX_px}px)
                        </span>
                      </div>
                      <input
                        type="range"
                        min="10"
                        max="90"
                        step="0.1"
                        value={city?.xPercent ?? 50}
                        onChange={(e) => handleUpdateCity({ xPercent: parseFloat(e.target.value) || 50 })}
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>
                  </div>

                  {/* City Typography Controls */}
                  <div className="bg-zinc-900/80 p-4 rounded-2xl border border-zinc-800 space-y-4">
                    <h3 className="text-xs font-black uppercase text-amber-400 tracking-wider flex items-center gap-1.5">
                      <Type className="w-3.5 h-3.5" />
                      <span>Tipografia do Nome da Cidade</span>
                    </h3>

                    {/* City Font Size */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                        <span>Tamanho da Fonte</span>
                        <span className="font-mono text-amber-300">{city?.fontSize ?? 26} px</span>
                      </div>
                      <input
                        type="range"
                        min="16"
                        max="52"
                        step="1"
                        value={city?.fontSize ?? 26}
                        onChange={(e) => handleUpdateCity({ fontSize: parseInt(e.target.value) || 26 })}
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>

                    {/* City Letter Spacing */}
                    <div className="space-y-1.5">
                      <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                        <span>Espaçamento entre Letras (Letter Spacing)</span>
                        <span className="font-mono text-amber-300">{(city?.letterSpacing ?? 1.5).toFixed(1)} px</span>
                      </div>
                      <input
                        type="range"
                        min="0"
                        max="8"
                        step="0.2"
                        value={city?.letterSpacing ?? 1.5}
                        onChange={(e) =>
                          handleUpdateCity({ letterSpacing: parseFloat(e.target.value) || 1.5 })
                        }
                        className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                      />
                    </div>
                  </div>
                </div>
              )}

              {/* =======================================================
                  TAB 3: POSIÇÃO DA DATA (CALENDÁRIO)
                  ======================================================= */}
              {activeTab === 'date' && (
                <div className="space-y-4">
                  <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl">
                    <p className="text-xs text-amber-200 font-bold">
                      Ajuste a posição exata da data oficial (Ex: "25/08") sobre o selo superior da arte.
                    </p>
                  </div>

                  <div className="space-y-3 bg-zinc-900/80 p-4 rounded-2xl border border-zinc-800">
                    <div className="flex justify-between items-center text-xs font-bold text-zinc-300">
                      <span>Posição Vertical (Y)</span>
                      <span className="font-mono text-amber-300">{draftConfig.date.topPercent.toFixed(1)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="15"
                      step="0.1"
                      value={draftConfig.date.topPercent}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          date: { ...prev.date, topPercent: parseFloat(e.target.value) || 0 },
                        }))
                      }
                      className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />

                    <div className="flex justify-between items-center text-xs font-bold text-zinc-300 pt-2">
                      <span>Posição Horizontal (X)</span>
                      <span className="font-mono text-amber-300">{draftConfig.date.leftPercent.toFixed(1)}%</span>
                    </div>
                    <input
                      type="range"
                      min="0"
                      max="20"
                      step="0.1"
                      value={draftConfig.date.leftPercent}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          date: { ...prev.date, leftPercent: parseFloat(e.target.value) || 0 },
                        }))
                      }
                      className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />

                    <div className="flex justify-between items-center text-xs font-bold text-zinc-300 pt-2">
                      <span>Tamanho da Fonte</span>
                      <span className="font-mono text-amber-300">{draftConfig.date.fontSize} px</span>
                    </div>
                    <input
                      type="range"
                      min="16"
                      max="40"
                      step="1"
                      value={draftConfig.date.fontSize}
                      onChange={(e) =>
                        setDraftConfig((prev) => ({
                          ...prev,
                          date: { ...prev.date, fontSize: parseInt(e.target.value) || 26 },
                        }))
                      }
                      className="w-full h-2 bg-zinc-800 rounded-lg appearance-none cursor-pointer accent-amber-500"
                    />
                  </div>
                </div>
              )}

              {/* =======================================================
                  TAB 4: TRANSFERÊNCIA / COPIAR E COLAR ENTRE APARELHOS
                  ======================================================= */}
              {activeTab === 'transfer' && (
                <div className="space-y-5 animate-fadeIn">
                  <div className="p-3.5 bg-gradient-to-r from-amber-500/20 via-yellow-500/10 to-amber-500/20 border border-amber-500/40 rounded-2xl">
                    <div className="flex items-center gap-2 text-amber-300 font-bold text-xs mb-1">
                      <Share2 className="w-4 h-4" />
                      <span>Copiar & Colar entre Celular e Computador</span>
                    </div>
                    <p className="text-[11px] text-zinc-300 leading-relaxed">
                      Transfira a calibração perfeita deste aparelho para qualquer outro dispositivo sem precisar calibrar tudo de novo.
                    </p>
                  </div>

                  {/* SECTION 1: COPIAR */}
                  <div className="bg-zinc-900/90 p-4 rounded-2xl border border-zinc-800 space-y-3">
                    <div className="flex items-center justify-between text-xs">
                      <span className="font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                        <Copy className="w-3.5 h-3.5" />
                        1. Copiar Deste Aparelho
                      </span>
                      <button
                        type="button"
                        onClick={() => setIsSyncModalOpen(true)}
                        className="text-[11px] text-amber-400 hover:text-amber-300 underline font-semibold cursor-pointer"
                      >
                        Abrir Assistente Completo
                      </button>
                    </div>

                    <button
                      type="button"
                      id="tab-copy-code-btn"
                      onClick={handleQuickCopyCalibration}
                      className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 shadow-md transition-all cursor-pointer"
                    >
                      <Copy className="w-4 h-4" />
                      <span>COPIAR CÓDIGO DE CALIBRAÇÃO</span>
                    </button>
                    <p className="text-[10px] text-zinc-400 text-center">
                      Após copiar, envie pelo WhatsApp ou e-mail e cole no outro aparelho.
                    </p>
                  </div>

                  {/* SECTION 2: COLAR */}
                  <div className="bg-zinc-900/90 p-4 rounded-2xl border border-zinc-800 space-y-3">
                    <span className="block text-xs font-bold text-blue-400 uppercase tracking-wider flex items-center gap-1.5">
                      <ClipboardPaste className="w-3.5 h-3.5" />
                      2. Colar Código de Outro Aparelho
                    </span>

                    <textarea
                      value={pastedCodeDirect}
                      onChange={(e) => {
                        setPastedCodeDirect(e.target.value);
                        setDirectImportError(null);
                        setDirectImportSuccess(false);
                      }}
                      placeholder="Cole aqui o código que você copiou do outro aparelho..."
                      rows={3}
                      className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl p-3 text-xs font-mono text-zinc-200 placeholder-zinc-500 outline-none"
                    />

                    {directImportError && (
                      <div className="p-2.5 bg-red-950/80 border border-red-500/50 rounded-xl text-[11px] text-red-300 flex items-center gap-2">
                        <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                        <span>{directImportError}</span>
                      </div>
                    )}

                    {directImportSuccess && (
                      <div className="p-2.5 bg-emerald-950/80 border border-emerald-500/50 rounded-xl text-[11px] text-emerald-300 flex items-center gap-2">
                        <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0" />
                        <span>Calibração importada e salva com sucesso!</span>
                      </div>
                    )}

                    <button
                      type="button"
                      id="tab-apply-pasted-btn"
                      disabled={!pastedCodeDirect.trim()}
                      onClick={handleDirectImportFromPasted}
                      className={`w-full py-3 px-4 rounded-xl font-black text-xs uppercase tracking-wider flex items-center justify-center gap-2 transition-all cursor-pointer ${
                        !pastedCodeDirect.trim()
                          ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                          : 'bg-emerald-500 hover:bg-emerald-400 text-black shadow-md'
                      }`}
                    >
                      <Check className="w-4 h-4 stroke-[3]" />
                      <span>APLICAR E SALVAR NESTE APARELHO</span>
                    </button>
                  </div>
                </div>
              )}

              {/* Upload custom test files */}
              <div className="mt-6 p-4 bg-zinc-900/60 rounded-2xl border border-zinc-800 space-y-2">
                <p className="text-xs font-bold text-zinc-300">Testar com Suas Próprias Mídias:</p>
                <div className="flex items-center gap-2">
                  <input
                    ref={testPhotoInputRef}
                    type="file"
                    accept="image/*"
                    onChange={handleUploadTestPhoto}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => testPhotoInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 rounded-xl border border-zinc-700 transition-all cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Carregar Foto Teste</span>
                  </button>

                  <input
                    ref={testVideoInputRef}
                    type="file"
                    accept="video/*"
                    onChange={handleUploadTestVideo}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => testVideoInputRef.current?.click()}
                    className="flex-1 flex items-center justify-center gap-1.5 py-2 px-3 bg-zinc-800 hover:bg-zinc-700 text-xs font-semibold text-zinc-200 rounded-xl border border-zinc-700 transition-all cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>Carregar Vídeo Teste</span>
                  </button>
                </div>
              </div>
            </div>

            {/* Bottom Actions inside Panel */}
            <div className="mt-6 pt-4 border-t border-zinc-800 flex items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => setShowConfirmReset(true)}
                className="px-4 py-2.5 bg-zinc-900 hover:bg-zinc-800 text-zinc-400 hover:text-white rounded-xl border border-zinc-800 text-xs font-bold transition-all cursor-pointer"
              >
                Restaurar Padrão
              </button>

              <button
                type="button"
                onClick={() => setShowConfirmSave(true)}
                disabled={isSaving}
                className="flex-1 py-2.5 px-4 bg-gradient-to-r from-amber-400 to-amber-500 hover:from-amber-300 hover:to-amber-400 text-black rounded-xl font-black text-xs uppercase tracking-wider transition-all shadow-md cursor-pointer"
              >
                {isSaving ? 'Salvando...' : 'Salvar Alterações'}
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Confirmation Modal: Save */}
      {showConfirmSave && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="max-w-md w-full bg-zinc-900 border border-amber-500/40 rounded-3xl p-6 shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-amber-500/20 text-amber-400 flex items-center justify-center mx-auto border border-amber-500/30">
              <Save className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Salvar Como Padrão Oficial?</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Essas coordenadas serão aplicadas em todas as homenagens geradas no sistema.
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmSave(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold hover:bg-zinc-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleSave}
                className="flex-1 py-2.5 rounded-xl bg-amber-400 text-black text-xs font-black uppercase tracking-wider hover:bg-amber-300 cursor-pointer"
              >
                Confirmar e Salvar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Confirmation Modal: Reset */}
      {showConfirmReset && (
        <div className="fixed inset-0 z-[110] flex items-center justify-center p-4 bg-black/80 backdrop-blur-sm animate-in fade-in duration-150">
          <div className="max-w-md w-full bg-zinc-900 border border-red-500/40 rounded-3xl p-6 shadow-2xl text-center space-y-4">
            <div className="w-12 h-12 rounded-2xl bg-red-500/20 text-red-400 flex items-center justify-center mx-auto border border-red-500/30">
              <RotateCcw className="w-6 h-6" />
            </div>
            <div>
              <h3 className="text-base font-black text-white">Restaurar Padrão de Fábrica?</h3>
              <p className="text-xs text-zinc-400 mt-1">
                Todas as coordenadas personalizadas serão redefinidas para a configuração original.
              </p>
            </div>
            <div className="flex gap-3 pt-2">
              <button
                type="button"
                onClick={() => setShowConfirmReset(false)}
                className="flex-1 py-2.5 rounded-xl bg-zinc-800 text-zinc-300 text-xs font-bold hover:bg-zinc-700 cursor-pointer"
              >
                Cancelar
              </button>
              <button
                type="button"
                onClick={handleReset}
                className="flex-1 py-2.5 rounded-xl bg-red-500 text-white text-xs font-black uppercase tracking-wider hover:bg-red-400 cursor-pointer"
              >
                Sim, Restaurar
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Sync / Transfer Modal */}
      <SyncCalibrationModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        currentConfig={draftConfig}
        onApplyConfig={handleApplySyncedConfig}
      />
    </div>
  );
};
