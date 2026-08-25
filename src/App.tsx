import React, { useState, useEffect, useRef } from 'react';
import { City, EncerramentoData, PhotoAdjustments, TemplateCalibrationConfig } from './types';
import { INITIAL_CITIES } from './data/initialCities';
import {
  DEFAULT_CALIBRATION_CONFIG,
  fetchGlobalCalibration,
  saveGlobalCalibration,
  resetGlobalCalibration,
} from './data/templateConfig';
import { loadAllCities, saveNewCity, deleteCity, loadHistory, saveToHistory, deleteHistoryItem } from './utils/storage';
import { formatToDisplayDate } from './utils/dateFormatter';
import { OperaLogo } from './components/OperaLogo';
import { TemplateArtCanvas } from './components/TemplateArtCanvas';
import { CitySelectorModal } from './components/CitySelectorModal';
import { ProcessingModal } from './components/ProcessingModal';
import { ExportResultModal } from './components/ExportResultModal';
import { HistoryDrawer } from './components/HistoryDrawer';
import { CalibrationModal } from './components/CalibrationModal';
import { SyncCalibrationModal } from './components/SyncCalibrationModal';
import { MediaFramingModal } from './components/MediaFramingModal';
import { SampleMediaTester } from './components/SampleMediaTester';
import { exportEncerramentoImage, exportEncerramentoVideo } from './utils/exportEngine';
import { generateSamplePhoto } from './data/sampleMedia';
import {
  Calendar,
  MapPin,
  Camera,
  Video as VideoIcon,
  Volume2,
  VolumeX,
  Sparkles,
  History,
  AlertCircle,
  CheckCircle2,
  UploadCloud,
  FileImage,
  Sliders,
  Crop,
  Share2,
} from 'lucide-react';

export default function App() {
  // Calibration state (Central Global Template Config)
  const [calibrationConfig, setCalibrationConfig] = useState<TemplateCalibrationConfig>(DEFAULT_CALIBRATION_CONFIG);
  const [isCalibrationOpen, setIsCalibrationOpen] = useState(false);
  const [isSyncModalOpen, setIsSyncModalOpen] = useState(false);
  const [isFramingModalOpen, setIsFramingModalOpen] = useState(false);

  // State: Cities & History
  const [cities, setCities] = useState<City[]>(INITIAL_CITIES);
  const [history, setHistory] = useState<EncerramentoData[]>([]);

  // State: Form inputs (ONLY: DATA, CIDADE, FOTO/VÍDEO)
  const [rawDate, setRawDate] = useState<string>('2026-08-25');
  const [selectedCity, setSelectedCity] = useState<City>(INITIAL_CITIES[0]); // Default: Araucária - PR
  const [mediaType, setMediaType] = useState<'image' | 'video'>('image');
  const [mediaUrl, setMediaUrl] = useState<string>('');
  const [mediaFileName, setMediaFileName] = useState<string>('');
  const [audioEnabled, setAudioEnabled] = useState<boolean>(true);
  const [adjustments, setAdjustments] = useState<PhotoAdjustments>({
    zoom: 1.0,
    panX: 0,
    panY: 0,
  });

  // UI Modals & State
  const [isCityModalOpen, setIsCityModalOpen] = useState(false);
  const [isHistoryDrawerOpen, setIsHistoryDrawerOpen] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [processProgress, setProcessProgress] = useState(0);
  const [processStepText, setProcessStepText] = useState('');
  const [isResultModalOpen, setIsResultModalOpen] = useState(false);
  const [exportedBlobUrl, setExportedBlobUrl] = useState<string>('');
  const [currentResultData, setCurrentResultData] = useState<EncerramentoData | null>(null);
  const [validationError, setValidationError] = useState<string>('');

  // Hidden file input refs
  const photoInputRef = useRef<HTMLInputElement | null>(null);
  const videoInputRef = useRef<HTMLInputElement | null>(null);
  const hiddenVideoRef = useRef<HTMLVideoElement | null>(null);

  // Initialize storage & central calibration
  useEffect(() => {
    // Load Global Calibration
    fetchGlobalCalibration().then((calib) => {
      setCalibrationConfig(calib);
      if (calib.media?.defaultZoom) {
        setAdjustments((prev) => ({ ...prev, zoom: calib.media.defaultZoom }));
      }
    });

    const loadedCities = loadAllCities();
    setCities(loadedCities);
    if (loadedCities.length > 0) {
      setSelectedCity(loadedCities[0]);
    }

    const loadedHist = loadHistory();
    setHistory(loadedHist);

    // Initial sample media so user immediately sees how the template looks
    const initialPhoto = generateSamplePhoto('horizontal', 'Turma de Formandos');
    setMediaUrl(initialPhoto);
    setMediaFileName('turma_formandos.jpg');
  }, []);

  const displayDate = formatToDisplayDate(rawDate);

  // Save new calibration from modal
  const handleSaveCalibration = async (newConfig: TemplateCalibrationConfig) => {
    await saveGlobalCalibration(newConfig);
    setCalibrationConfig(newConfig);
  };

  // Reset calibration to default
  const handleResetCalibration = async () => {
    const def = await resetGlobalCalibration();
    setCalibrationConfig(def);
  };

  // Media upload handlers
  const handlePhotoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValidationError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const validExtensions = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validExtensions.includes(file.type) && !file.name.match(/\.(jpg|jpeg|png|webp)$/i)) {
      setValidationError('Formato não suportado. Escolha uma foto JPG, PNG ou WEBP.');
      return;
    }

    const url = URL.createObjectURL(file);
    setMediaType('image');
    setMediaUrl(url);
    setMediaFileName(file.name);
    setAdjustments({ zoom: calibrationConfig.media.defaultZoom || 1.0, panX: 0, panY: 0 });
  };

  const handleVideoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setValidationError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const validVideoExtensions = ['video/mp4', 'video/quicktime', 'video/webm'];
    if (!validVideoExtensions.includes(file.type) && !file.name.match(/\.(mp4|mov|webm)$/i)) {
      setValidationError('Formato não suportado. Escolha um vídeo MP4, MOV ou WEBM.');
      return;
    }

    const url = URL.createObjectURL(file);
    setMediaType('video');
    setMediaUrl(url);
    setMediaFileName(file.name);
    setAdjustments({ zoom: calibrationConfig.media.defaultZoom || 1.0, panX: 0, panY: 0 });
  };

  // Drag and drop handler
  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setValidationError('');
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      const file = e.dataTransfer.files[0];
      const isVid = file.type.startsWith('video/') || file.name.match(/\.(mp4|mov|webm)$/i);
      const isImg = file.type.startsWith('image/') || file.name.match(/\.(jpg|jpeg|png|webp)$/i);

      if (isVid) {
        const url = URL.createObjectURL(file);
        setMediaType('video');
        setMediaUrl(url);
        setMediaFileName(file.name);
        setAdjustments({ zoom: calibrationConfig.media.defaultZoom || 1.0, panX: 0, panY: 0 });
      } else if (isImg) {
        const url = URL.createObjectURL(file);
        setMediaType('image');
        setMediaUrl(url);
        setMediaFileName(file.name);
        setAdjustments({ zoom: calibrationConfig.media.defaultZoom || 1.0, panX: 0, panY: 0 });
      } else {
        setValidationError('Por favor, envie um arquivo de imagem (JPG, PNG) ou vídeo (MP4, MOV).');
      }
    }
  };

  // Add new city
  const handleAddNewCity = (cidade: string, estado: string): City => {
    const created = saveNewCity(cidade, estado);
    const updated = loadAllCities();
    setCities(updated);
    setSelectedCity(created);
    return created;
  };

  // Delete city
  const handleDeleteCity = (cityId: string) => {
    const updated = deleteCity(cityId);
    setCities(updated);
    if (selectedCity?.id === cityId) {
      if (updated.length > 0) {
        setSelectedCity(updated[0]);
      }
    }
  };

  // Handle Export / Generation (Respects Calibration)
  const handleGenerate = async () => {
    setValidationError('');

    if (!rawDate) {
      setValidationError('Informe a data da formação.');
      return;
    }
    if (!selectedCity) {
      setValidationError('Selecione a cidade da formação.');
      return;
    }
    if (!mediaUrl) {
      setValidationError('Adicione uma foto ou vídeo para gerar a homenagem.');
      return;
    }

    setIsProcessing(true);
    setProcessProgress(10);
    setProcessStepText('Iniciando composição oficial...');

    try {
      let finalExportUrl = '';

      if (mediaType === 'image') {
        const imageResult = await exportEncerramentoImage({
          displayDate,
          cidadeNome: selectedCity.nomeCompleto,
          mediaUrl,
          mediaType: 'image',
          calibration: calibrationConfig,
          adjustments,
          onProgress: (progress, text) => {
            setProcessProgress(progress);
            setProcessStepText(text);
          },
        });
        finalExportUrl = imageResult.dataUrl;
      } else {
        // For video export
        const videoResult = await exportEncerramentoVideo({
          displayDate,
          cidadeNome: selectedCity.nomeCompleto,
          mediaUrl,
          mediaType: 'video',
          calibration: calibrationConfig,
          adjustments,
          videoElement: hiddenVideoRef.current,
          audioEnabled,
          onProgress: (progress, text) => {
            setProcessProgress(progress);
            setProcessStepText(text);
          },
        });
        finalExportUrl = videoResult.downloadUrl;
      }

      const newRecord: EncerramentoData = {
        id: 'enc_' + Date.now(),
        rawDate,
        displayDate,
        cidadeId: selectedCity.id,
        cidadeNome: selectedCity.nomeCompleto,
        mediaType,
        mediaUrl,
        mediaFileName,
        audioEnabled,
        adjustments,
        createdAt: new Date().toISOString(),
        exportedUrl: finalExportUrl,
      };

      saveToHistory(newRecord);
      setHistory(loadHistory());

      setCurrentResultData(newRecord);
      setExportedBlobUrl(finalExportUrl);

      setTimeout(() => {
        setIsProcessing(false);
        setIsResultModalOpen(true);
      }, 400);
    } catch (err: any) {
      console.error('Erro na exportação:', err);
      setIsProcessing(false);
      setValidationError('Ocorreu um erro ao gerar a homenagem. Tente novamente.');
    }
  };

  const handleResetForm = () => {
    setRawDate('2026-08-25');
    setMediaUrl('');
    setMediaFileName('');
    setAdjustments({ zoom: calibrationConfig.media.defaultZoom || 1.0, panX: 0, panY: 0 });
    setValidationError('');
  };

  // Apply Quick Test
  const handleApplyQuickTest = (testData: {
    rawDate?: string;
    cidadeNome?: string;
    mediaType?: 'image' | 'video';
    mediaUrl?: string;
  }) => {
    if (testData.rawDate) setRawDate(testData.rawDate);
    if (testData.cidadeNome) {
      const found = cities.find((c) => c.nomeCompleto === testData.cidadeNome);
      if (found) {
        setSelectedCity(found);
      } else {
        const [cidade, estado] = testData.cidadeNome.split(' - ');
        const newCity = handleAddNewCity(cidade || testData.cidadeNome, estado || 'PR');
        setSelectedCity(newCity);
      }
    }
    if (testData.mediaType) setMediaType(testData.mediaType);
    if (testData.mediaUrl) {
      setMediaUrl(testData.mediaUrl);
      setMediaFileName(`amostra_${testData.mediaType || 'foto'}`);
      setAdjustments({ zoom: calibrationConfig.media.defaultZoom || 1.0, panX: 0, panY: 0 });
    }
  };

  // Compile EncerramentoData for live preview
  const livePreviewData: EncerramentoData = {
    id: 'preview',
    rawDate,
    displayDate,
    cidadeId: selectedCity?.id || '1',
    cidadeNome: selectedCity?.nomeCompleto || 'ARAUCÁRIA - PR',
    mediaType,
    mediaUrl,
    mediaFileName,
    audioEnabled,
    adjustments,
    createdAt: new Date().toISOString(),
  };

  return (
    <div className="min-h-screen bg-[#09090d] text-zinc-100 flex flex-col selection:bg-amber-500 selection:text-black">
      {/* =========================================================
          TOP HEADER BAR WITH ADMIN CALIBRATION ACCESS
          ========================================================= */}
      <header className="sticky top-0 z-40 bg-zinc-950/95 backdrop-blur-xl border-b border-amber-500/20 px-4 sm:px-8 py-3">
        <div className="max-w-7xl mx-auto flex items-center justify-between">
          <div className="flex items-center">
            <OperaLogo className="h-10 sm:h-12 w-auto" />
          </div>

          <div className="flex items-center gap-2 sm:gap-3">
            {/* Sync / Transfer Calibration Button */}
            <button
              type="button"
              id="header-sync-calibration-btn"
              onClick={() => setIsSyncModalOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-400/60 text-zinc-300 hover:text-amber-300 font-bold text-xs transition-all cursor-pointer shadow-sm"
              title="Copiar calibração deste aparelho ou colar calibração de outro aparelho"
            >
              <Share2 className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden lg:inline">Copiar / Colar Calibração</span>
              <span className="lg:hidden hidden sm:inline">Transferir</span>
            </button>

            {/* Admin Calibration Button */}
            <button
              type="button"
              id="open-calibration-btn"
              onClick={() => setIsCalibrationOpen(true)}
              className="flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-400/60 text-zinc-300 hover:text-amber-300 font-bold text-xs transition-all cursor-pointer shadow-sm"
              title="Ajuste fino de coordenadas e limites do template oficial"
            >
              <Sliders className="w-3.5 h-3.5 text-amber-400" />
              <span className="hidden md:inline">Calibração do Template</span>
              <span className="md:hidden">Calibrar</span>
            </button>

            {/* History Button */}
            <button
              type="button"
              id="open-history-btn"
              onClick={() => setIsHistoryDrawerOpen(true)}
              className="flex items-center gap-2 px-3 py-1.5 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-amber-500/30 text-amber-300 font-bold text-xs transition-all cursor-pointer shadow-sm"
            >
              <History className="w-4 h-4" />
              <span className="hidden sm:inline">Histórico</span>
              {history.length > 0 && (
                <span className="px-1.5 py-0.2 bg-amber-400 text-black font-black rounded-full text-[10px]">
                  {history.length}
                </span>
              )}
            </button>
          </div>
        </div>
      </header>

      {/* =========================================================
          MAIN WORKSPACE (SPLIT LAYOUT: CONTROLS & LIVE PREVIEW)
          ========================================================= */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {/* Validation error banner */}
        {validationError && (
          <div
            id="validation-error-banner"
            className="mb-6 p-4 rounded-2xl bg-red-950/80 border border-red-500/50 text-red-200 flex items-center gap-3 animate-shake"
          >
            <AlertCircle className="w-5 h-5 text-red-400 shrink-0" />
            <span className="text-sm font-semibold">{validationError}</span>
          </div>
        )}

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* =======================================================
              LEFT COLUMN: HOMENAGEM USER FORM (6 COLS)
              Strictly contains: DATA, CIDADE/LOCALIZAÇÃO, FOTO OU VÍDEO
              ======================================================= */}
          <div className="lg:col-span-6 space-y-6">
            <div className="bg-zinc-900/80 border border-amber-500/30 rounded-3xl p-5 sm:p-7 shadow-xl space-y-5">
              <div className="border-b border-zinc-800 pb-3 flex items-center justify-between">
                <div>
                  <h2 className="font-montserrat font-black text-lg text-white tracking-wide uppercase flex items-center gap-2">
                    <Sparkles className="w-5 h-5 text-amber-400" />
                    Criar Homenagem
                  </h2>
                  <p className="text-xs text-zinc-400 mt-0.5">
                    Insira a data, cidade e mídia da turma para composição no template oficial
                  </p>
                </div>
              </div>

              {/* 1. DATA DA TURMA */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Calendar className="w-3.5 h-3.5" />
                    Data da Formação
                  </span>
                  <span className="text-zinc-400 font-mono text-[11px] font-normal">
                    Exibição na arte: <strong className="text-white font-bold">{displayDate}</strong>
                  </span>
                </label>
                <div className="relative">
                  <input
                    type="date"
                    id="input-date"
                    value={rawDate}
                    onChange={(e) => setRawDate(e.target.value)}
                    className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl px-4 py-3 text-white font-mono text-sm outline-none transition-all cursor-pointer"
                  />
                </div>
              </div>

              {/* 2. LOCALIZAÇÃO / CIDADE */}
              <div className="space-y-1.5">
                <label className="block text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5" />
                    Cidade da Formação
                  </span>
                  <button
                    type="button"
                    onClick={() => setIsCityModalOpen(true)}
                    className="text-amber-400 hover:text-amber-300 font-semibold text-xs transition-colors cursor-pointer"
                  >
                    + Nova Cidade
                  </button>
                </label>

                <div className="flex gap-2">
                  <select
                    id="select-city"
                    value={selectedCity?.id || ''}
                    onChange={(e) => {
                      const found = cities.find((c) => c.id === e.target.value);
                      if (found) setSelectedCity(found);
                    }}
                    className="flex-1 bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl px-4 py-3 text-white text-sm outline-none transition-all cursor-pointer"
                  >
                    {cities.map((city) => (
                      <option key={city.id} value={city.id} className="bg-zinc-900 text-white">
                        {city.nomeCompleto}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    id="open-city-modal-btn"
                    onClick={() => setIsCityModalOpen(true)}
                    className="px-3.5 bg-zinc-800 hover:bg-zinc-700 text-amber-300 rounded-xl border border-zinc-700 transition-all font-bold text-xs cursor-pointer shrink-0"
                    title="Adicionar ou pesquisar cidades cadastradas"
                  >
                    Buscar / Adicionar
                  </button>
                </div>
              </div>

              {/* 3. SELEÇÃO DE MÍDIA (FOTO OU VÍDEO) */}
              <div className="space-y-2 pt-2 border-t border-zinc-800/80">
                <label className="block text-xs font-bold uppercase tracking-wider text-amber-300 flex items-center justify-between">
                  <span>Mídia da Formação (Foto ou Vídeo)</span>
                  <span className="text-zinc-400 text-[11px] font-normal">
                    {mediaType === 'video' ? 'Vídeo (MP4, MOV)' : 'Foto (JPG, PNG, WEBP)'}
                  </span>
                </label>

                {/* Drag & Drop Upload Box */}
                <div
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={handleDrop}
                  className="border-2 border-dashed border-zinc-700 hover:border-amber-400/80 rounded-2xl p-4 bg-zinc-950/60 text-center transition-all group"
                >
                  <div className="flex flex-col items-center justify-center">
                    <UploadCloud className="w-8 h-8 text-amber-400/80 mb-2 group-hover:scale-110 transition-transform" />
                    <p className="text-xs text-zinc-300 font-semibold mb-1">
                      Arraste a foto ou vídeo aqui ou utilize os botões
                    </p>
                    {mediaFileName && (
                      <div className="mt-2 inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-amber-500/10 border border-amber-500/30 text-amber-300 text-xs font-mono">
                        <FileImage className="w-3.5 h-3.5" />
                        <span className="truncate max-w-[200px]">{mediaFileName}</span>
                      </div>
                    )}
                  </div>

                  <div className="grid grid-cols-2 gap-3 mt-3">
                    <button
                      type="button"
                      id="upload-photo-btn"
                      onClick={() => photoInputRef.current?.click()}
                      className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                        mediaType === 'image' && mediaUrl
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-md'
                          : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-300'
                      }`}
                    >
                      <Camera className="w-4 h-4 text-amber-400" />
                      <span>📸 Adicionar Foto</span>
                    </button>

                    <button
                      type="button"
                      id="upload-video-btn"
                      onClick={() => videoInputRef.current?.click()}
                      className={`py-2.5 px-3 rounded-xl border flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer ${
                        mediaType === 'video' && mediaUrl
                          ? 'bg-amber-500/20 border-amber-400 text-amber-200 shadow-md'
                          : 'bg-zinc-900 hover:bg-zinc-800 border-zinc-700 text-zinc-300'
                      }`}
                    >
                      <VideoIcon className="w-4 h-4 text-amber-400" />
                      <span>🎥 Adicionar Vídeo</span>
                    </button>
                  </div>

                  {/* Audio toggle for video */}
                  {mediaType === 'video' && (
                    <div className="mt-3 flex items-center justify-center gap-3 pt-2 border-t border-zinc-800">
                      <button
                        type="button"
                        onClick={() => setAudioEnabled(!audioEnabled)}
                        className="flex items-center gap-2 text-xs font-semibold text-zinc-300 hover:text-white cursor-pointer"
                      >
                        {audioEnabled ? (
                          <Volume2 className="w-4 h-4 text-emerald-400" />
                        ) : (
                          <VolumeX className="w-4 h-4 text-zinc-500" />
                        )}
                        <span>Áudio do vídeo: {audioEnabled ? 'Ativado' : 'Mudo'}</span>
                      </button>
                    </div>
                  )}

                  {/* Framing / Crop Trigger Button */}
                  {mediaUrl && (
                    <div className="mt-3 pt-3 border-t border-zinc-800/80">
                      <button
                        type="button"
                        id="open-media-framing-btn"
                        onClick={() => setIsFramingModalOpen(true)}
                        className="w-full py-2.5 px-3 rounded-xl bg-gradient-to-r from-amber-500/20 via-amber-500/10 to-yellow-500/20 hover:from-amber-500/30 hover:to-yellow-500/30 border border-amber-500/40 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm active:scale-98"
                      >
                        <Crop className="w-4 h-4 text-amber-400" />
                        <span>🎯 Enquadrar {mediaType === 'video' ? 'Vídeo' : 'Foto'} (Recorte & Posição)</span>
                      </button>
                    </div>
                  )}
                </div>

                {/* Hidden File Inputs */}
                <input
                  ref={photoInputRef}
                  type="file"
                  accept="image/jpeg,image/png,image/webp,image/jpg"
                  onChange={handlePhotoUpload}
                  className="hidden"
                />
                <input
                  ref={videoInputRef}
                  type="file"
                  accept="video/mp4,video/quicktime,video/webm"
                  onChange={handleVideoUpload}
                  className="hidden"
                />
              </div>

              {/* PRIMARY ACTION BUTTON: GERAR HOMENAGEM */}
              <div className="pt-3">
                <button
                  type="button"
                  id="gerar-homenagem-btn"
                  onClick={handleGenerate}
                  disabled={isProcessing}
                  className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-600 hover:brightness-110 active:scale-98 text-black font-montserrat font-black text-base uppercase tracking-wider flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all cursor-pointer"
                >
                  <Sparkles className="w-6 h-6 stroke-[2.5]" />
                  <span>GERAR HOMENAGEM</span>
                </button>
              </div>
            </div>

            {/* Quick Test Panel (9 required test cases) */}
            <SampleMediaTester onApplyTest={handleApplyQuickTest} />
          </div>

          {/* =======================================================
              RIGHT COLUMN: REAL-TIME TEMPLATE PREVIEW (6 COLS)
              ======================================================= */}
          <div className="lg:col-span-6 flex flex-col items-center">
            <div className="w-full flex items-center justify-between mb-2 px-1">
              <span className="text-xs font-montserrat font-bold text-amber-300 uppercase tracking-wider flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-amber-400" />
                Pré-visualização Oficial
              </span>
              <span className="text-[11px] text-zinc-400">
                Proporção 4:5 (1080 × 1350)
              </span>
            </div>

            {/* The Live Composite Canvas with Official Template */}
            <TemplateArtCanvas
              data={livePreviewData}
              calibration={calibrationConfig}
              onUpdateAdjustments={setAdjustments}
              onOpenFramingModal={() => setIsFramingModalOpen(true)}
              className="w-full"
            />
          </div>
        </div>
      </main>

      {/* Hidden Video element for audio/video rendering pipeline */}
      {mediaType === 'video' && mediaUrl && (
        <video
          ref={hiddenVideoRef}
          src={mediaUrl}
          playsInline
          muted={!audioEnabled}
          className="hidden"
          crossOrigin="anonymous"
        />
      )}

      {/* =========================================================
          MODALS & DRAWERS
          ========================================================= */}

      {/* Media Framing Modal */}
      {mediaUrl && (
        <MediaFramingModal
          isOpen={isFramingModalOpen}
          onClose={() => setIsFramingModalOpen(false)}
          mediaUrl={mediaUrl}
          mediaType={mediaType}
          mediaFileName={mediaFileName}
          initialAdjustments={adjustments}
          calibrationConfig={calibrationConfig}
          cidadeNome={selectedCity ? selectedCity.nomeCompleto : 'ARAUCÁRIA - PR'}
          displayDate={displayDate}
          onSaveAdjustments={(newAdj) => setAdjustments(newAdj)}
        />
      )}

      {/* Admin Calibration Modal */}
      <CalibrationModal
        isOpen={isCalibrationOpen}
        onClose={() => setIsCalibrationOpen(false)}
        currentConfig={calibrationConfig}
        onSaveCalibration={handleSaveCalibration}
        onResetToDefault={handleResetCalibration}
      />

      {/* Sync / Transfer Modal */}
      <SyncCalibrationModal
        isOpen={isSyncModalOpen}
        onClose={() => setIsSyncModalOpen(false)}
        currentConfig={calibrationConfig}
        onApplyConfig={handleSaveCalibration}
      />

      {/* City Selector Modal */}
      <CitySelectorModal
        isOpen={isCityModalOpen}
        onClose={() => setIsCityModalOpen(false)}
        cities={cities}
        selectedCity={selectedCity}
        onSelectCity={(city) => {
          setSelectedCity(city);
          setIsCityModalOpen(false);
        }}
        onAddNewCity={handleAddNewCity}
        onDeleteCity={handleDeleteCity}
      />

      {/* Processing Animation Modal */}
      <ProcessingModal
        isOpen={isProcessing}
        progress={processProgress}
        currentStepText={processStepText}
        mediaType={mediaType}
      />

      {/* Export Result Modal with "BAIXAR HOMENAGEM" and "EDITAR" */}
      <ExportResultModal
        isOpen={isResultModalOpen}
        onClose={() => setIsResultModalOpen(false)}
        resultData={currentResultData}
        exportedBlobUrl={exportedBlobUrl}
        onEdit={() => setIsResultModalOpen(false)}
        onReset={handleResetForm}
      />

      {/* History Drawer */}
      <HistoryDrawer
        isOpen={isHistoryDrawerOpen}
        onClose={() => setIsHistoryDrawerOpen(false)}
        history={history}
        onSelectHistoryItem={(item) => {
          setRawDate(item.rawDate);
          const found = cities.find((c) => c.nomeCompleto === item.cidadeNome);
          if (found) setSelectedCity(found);
          setMediaType(item.mediaType);
          setMediaUrl(item.mediaUrl);
          setMediaFileName(item.mediaFileName || '');
          if (item.adjustments) setAdjustments(item.adjustments);
          setIsHistoryDrawerOpen(false);
        }}
        onDeleteItem={(id) => {
          deleteHistoryItem(id);
          setHistory(loadHistory());
        }}
      />
    </div>
  );
}
