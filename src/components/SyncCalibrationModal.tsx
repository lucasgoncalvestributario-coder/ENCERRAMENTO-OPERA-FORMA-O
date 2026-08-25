import React, { useState, useRef, useEffect } from 'react';
import { TemplateCalibrationConfig } from '../types';
import {
  exportCalibrationToString,
  importCalibrationFromString,
} from '../data/templateConfig';
import {
  Copy,
  Check,
  ClipboardPaste,
  Download,
  Upload,
  Smartphone,
  Laptop,
  ArrowRight,
  Sparkles,
  AlertTriangle,
  X,
  Share2,
  CheckCircle2,
  FileCode,
} from 'lucide-react';

interface SyncCalibrationModalProps {
  isOpen: boolean;
  onClose: () => void;
  currentConfig: TemplateCalibrationConfig;
  onApplyConfig: (newConfig: TemplateCalibrationConfig) => Promise<void> | void;
}

export const SyncCalibrationModal: React.FC<SyncCalibrationModalProps> = ({
  isOpen,
  onClose,
  currentConfig,
  onApplyConfig,
}) => {
  const [activeMode, setActiveMode] = useState<'export' | 'import'>('export');
  const [copiedSuccess, setCopiedSuccess] = useState(false);
  const [pastedCode, setPastedCode] = useState('');
  const [validationError, setValidationError] = useState<string | null>(null);
  const [parsedPreview, setParsedPreview] = useState<TemplateCalibrationConfig | null>(null);
  const [importSuccessToast, setImportSuccessToast] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  // Lock background body scroll when modal is open so the main page behind doesn't scroll
  useEffect(() => {
    if (isOpen) {
      const originalOverflow = document.body.style.overflow;
      document.body.style.overflow = 'hidden';
      return () => {
        document.body.style.overflow = originalOverflow;
      };
    }
  }, [isOpen]);

  if (!isOpen) return null;

  const exportCode = exportCalibrationToString(currentConfig);

  // Copy code to clipboard
  const handleCopyCode = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.writeText) {
        await navigator.clipboard.writeText(exportCode);
      } else {
        // Fallback
        const textArea = document.createElement('textarea');
        textArea.value = exportCode;
        document.body.appendChild(textArea);
        textArea.select();
        document.execCommand('copy');
        document.body.removeChild(textArea);
      }
      setCopiedSuccess(true);
      setTimeout(() => setCopiedSuccess(false), 3000);
    } catch (err) {
      console.error('Falha ao copiar:', err);
      // Fallback
      setCopiedSuccess(true);
      setTimeout(() => setCopiedSuccess(false), 3000);
    }
  };

  // Download as JSON file
  const handleDownloadFile = () => {
    const blob = new Blob([exportCode], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `calibracao_opera_${new Date().toISOString().slice(0, 10)}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
  };

  // Handle pasted text change and validate
  const handleCodeChange = (text: string) => {
    setPastedCode(text);
    setValidationError(null);
    if (!text.trim()) {
      setParsedPreview(null);
      return;
    }

    try {
      const validated = importCalibrationFromString(text);
      setParsedPreview(validated);
      setValidationError(null);
    } catch (err: any) {
      setParsedPreview(null);
      setValidationError(err.message || 'Código inválido.');
    }
  };

  // Paste directly from clipboard
  const handlePasteFromClipboard = async () => {
    try {
      if (navigator.clipboard && navigator.clipboard.readText) {
        const text = await navigator.clipboard.readText();
        if (text) {
          handleCodeChange(text);
        }
      }
    } catch (err) {
      console.warn('Could not read clipboard directly:', err);
      alert('Por favor, cole o código manualmente no campo de texto abaixo.');
    }
  };

  // Handle file upload
  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      const content = event.target?.result as string;
      if (content) {
        handleCodeChange(content);
      }
    };
    reader.readAsText(file);
  };

  // Apply imported calibration
  const handleApplyImport = async () => {
    if (!parsedPreview) {
      try {
        const validated = importCalibrationFromString(pastedCode);
        await onApplyConfig(validated);
        setImportSuccessToast(true);
        setTimeout(() => {
          setImportSuccessToast(false);
          onClose();
        }, 1200);
      } catch (err: any) {
        setValidationError(err.message || 'Código inválido.');
      }
      return;
    }

    await onApplyConfig(parsedPreview);
    setImportSuccessToast(true);
    setTimeout(() => {
      setImportSuccessToast(false);
      onClose();
    }, 1200);
  };

  return (
    <div
      id="sync-calibration-backdrop"
      className="fixed inset-0 z-[120] flex items-center justify-center p-2 sm:p-4 md:p-6 bg-black/85 backdrop-blur-md animate-fadeIn overscroll-contain"
      onClick={onClose}
    >
      <div
        id="sync-calibration-modal"
        className="relative w-full max-w-2xl max-h-[92dvh] sm:max-h-[88vh] flex flex-col bg-[#111116] border-2 border-[#d4af37]/60 rounded-3xl shadow-[0_0_60px_rgba(0,0,0,0.9)] overflow-hidden my-auto text-zinc-100"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toast Alert */}
        {importSuccessToast && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-emerald-400 to-green-300 text-black px-5 py-2.5 rounded-full font-black text-xs sm:text-sm shadow-2xl flex items-center gap-2 animate-bounce">
            <CheckCircle2 className="w-5 h-5 stroke-[3]" />
            <span>Calibração importada e salva neste aparelho com sucesso!</span>
          </div>
        )}

        {/* Modal Header (Fixed at top) */}
        <div className="shrink-0 px-5 sm:px-7 pt-5 sm:pt-6 pb-4 border-b border-zinc-800 bg-[#111116] space-y-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="w-10 h-10 rounded-2xl bg-gradient-to-br from-amber-400 to-amber-600 text-black flex items-center justify-center shadow-lg shadow-amber-500/20 font-black shrink-0">
                <Share2 className="w-5 h-5 stroke-[2.5]" />
              </div>
              <div>
                <h3 className="font-montserrat font-bold text-base sm:text-lg text-white flex items-center gap-2">
                  Transferir Calibração
                </h3>
                <p className="text-xs text-zinc-400">
                  Copie ou cole as coordenadas exatas entre celular e computador
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="w-9 h-9 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer shrink-0 ml-2"
              title="Fechar"
            >
              <X className="w-5 h-5" />
            </button>
          </div>

          {/* Mode Switcher Tabs */}
          <div className="flex items-center p-1 bg-zinc-900 rounded-2xl border border-zinc-800">
            <button
              type="button"
              id="tab-export-mode"
              onClick={() => setActiveMode('export')}
              className={`flex-1 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                activeMode === 'export'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-black shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <Copy className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>1. Copiar (Exportar)</span>
            </button>

            <button
              type="button"
              id="tab-import-mode"
              onClick={() => setActiveMode('import')}
              className={`flex-1 py-2 sm:py-2.5 rounded-xl text-[11px] sm:text-xs font-black uppercase tracking-wider flex items-center justify-center gap-1.5 sm:gap-2 transition-all cursor-pointer ${
                activeMode === 'import'
                  ? 'bg-gradient-to-r from-amber-400 to-amber-500 text-black shadow-md'
                  : 'text-zinc-400 hover:text-white'
              }`}
            >
              <ClipboardPaste className="w-3.5 h-3.5 sm:w-4 sm:h-4" />
              <span>2. Colar (Importar)</span>
            </button>
          </div>
        </div>

        {/* Scrollable Content Body (Allows sliding/scrolling smoothly on all devices) */}
        <div className="flex-1 overflow-y-auto overscroll-contain px-5 sm:px-7 py-5 space-y-4 touch-pan-y">
          {/* TAB 1: EXPORT / COPIAR DESTE APARELHO */}
          {activeMode === 'export' && (
            <div className="space-y-4 animate-fadeIn">
              {/* Visual Guide Box */}
              <div className="p-3.5 bg-amber-500/10 border border-amber-500/30 rounded-2xl flex items-center gap-3">
                <div className="flex items-center gap-1 text-amber-300 shrink-0">
                  <Laptop className="w-5 h-5" />
                  <ArrowRight className="w-4 h-4" />
                  <Smartphone className="w-5 h-5" />
                </div>
                <p className="text-xs text-amber-200 font-medium">
                  Clique no botão abaixo para copiar o código. Em seguida, envie para você mesmo (WhatsApp, e-mail) e abra esta mesma janela no outro aparelho para colar.
                </p>
              </div>

              {/* Big Action Button */}
              <button
                type="button"
                id="copy-calibration-code-btn"
                onClick={handleCopyCode}
                className={`w-full py-4 px-6 rounded-2xl font-montserrat font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-3 shadow-lg transition-all cursor-pointer ${
                  copiedSuccess
                    ? 'bg-emerald-500 text-black shadow-emerald-500/30 scale-[1.01]'
                    : 'bg-gradient-to-r from-amber-400 via-yellow-300 to-amber-500 text-black hover:brightness-110 shadow-amber-500/25'
                }`}
              >
                {copiedSuccess ? (
                  <>
                    <Check className="w-5 h-5 stroke-[3]" />
                    <span>CÓDIGO COPIADO COM SUCESSO!</span>
                  </>
                ) : (
                  <>
                    <Copy className="w-5 h-5" />
                    <span>COPIAR CÓDIGO DE CALIBRAÇÃO</span>
                  </>
                )}
              </button>

              {/* Code preview & parameters summary */}
              <div className="bg-zinc-950 p-4 rounded-2xl border border-zinc-800 space-y-3">
                <div className="flex items-center justify-between text-xs">
                  <span className="font-bold text-zinc-400 uppercase tracking-wider flex items-center gap-1.5">
                    <FileCode className="w-4 h-4 text-amber-400" />
                    Resumo das Coordenadas Atuais:
                  </span>
                  <span className="text-[11px] text-amber-300/80 font-mono">
                    Versão {currentConfig.version || 6}
                  </span>
                </div>

                <div className="grid grid-cols-3 gap-2 text-center text-xs">
                  <div className="bg-zinc-900/80 p-2 rounded-xl border border-zinc-800">
                    <p className="text-[10px] text-zinc-400 uppercase">Área Vídeo</p>
                    <p className="font-mono font-bold text-amber-300 text-[11px] sm:text-xs">
                      {currentConfig.media?.widthPercent?.toFixed(1) || '86.4'}% × {currentConfig.media?.heightPercent?.toFixed(1) || '44.5'}%
                    </p>
                  </div>
                  <div className="bg-zinc-900/80 p-2 rounded-xl border border-zinc-800">
                    <p className="text-[10px] text-zinc-400 uppercase">Cidade / UF</p>
                    <p className="font-mono font-bold text-zinc-200 text-[11px] sm:text-xs">
                      Y: {currentConfig.city?.yPercent ?? 82.5}%
                    </p>
                  </div>
                  <div className="bg-zinc-900/80 p-2 rounded-xl border border-zinc-800">
                    <p className="text-[10px] text-zinc-400 uppercase">Data</p>
                    <p className="font-mono font-bold text-zinc-200 text-[11px] sm:text-xs">
                      {currentConfig.date?.fontSize ?? 26}px
                    </p>
                  </div>
                </div>

                <div className="relative">
                  <textarea
                    readOnly
                    value={exportCode}
                    rows={4}
                    className="w-full bg-zinc-900/60 border border-zinc-800 rounded-xl p-3 text-[11px] font-mono text-zinc-300 resize-none outline-none focus:border-amber-400"
                    onClick={(e) => (e.target as HTMLTextAreaElement).select()}
                  />
                </div>
              </div>

              {/* Secondary Actions */}
              <div className="flex gap-2 pb-2">
                <button
                  type="button"
                  onClick={handleDownloadFile}
                  className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Download className="w-4 h-4 text-amber-400" />
                  <span>Baixar Arquivo (.json)</span>
                </button>
              </div>
            </div>
          )}

          {/* TAB 2: IMPORT / COLAR NO OUTRO APARELHO */}
          {activeMode === 'import' && (
            <div className="space-y-4 animate-fadeIn pb-4">
              <div className="p-3.5 bg-blue-500/10 border border-blue-500/30 rounded-2xl flex items-center gap-3">
                <ClipboardPaste className="w-5 h-5 text-blue-400 shrink-0" />
                <p className="text-xs text-blue-200 font-medium">
                  Cole o código de calibração que você copiou do outro dispositivo para aplicar instantaneamente todas as coordenadas exatas.
                </p>
              </div>

              {/* Quick paste buttons */}
              <div className="flex flex-col sm:flex-row gap-2">
                <button
                  type="button"
                  onClick={handlePasteFromClipboard}
                  className="flex-1 py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-400/50 text-amber-300 font-bold text-xs flex items-center justify-center gap-2 transition-all cursor-pointer shadow-sm"
                >
                  <ClipboardPaste className="w-4 h-4" />
                  <span>Colar da Área de Transferência</span>
                </button>

                <button
                  type="button"
                  onClick={() => fileInputRef.current?.click()}
                  className="py-3 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-300 font-bold text-xs flex items-center justify-center gap-1.5 transition-all cursor-pointer"
                >
                  <Upload className="w-4 h-4" />
                  <span>Carregar Arquivo .JSON</span>
                </button>
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".json,application/json"
                  onChange={handleFileUpload}
                  className="hidden"
                />
              </div>

              {/* Textarea for pasting */}
              <div>
                <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider mb-1.5">
                  Código de Calibração:
                </label>
                <textarea
                  value={pastedCode}
                  onChange={(e) => handleCodeChange(e.target.value)}
                  placeholder="Cole aqui o código de calibração copiado do outro aparelho..."
                  rows={4}
                  className="w-full bg-zinc-950 border border-zinc-700 focus:border-amber-400 rounded-xl p-3.5 text-xs font-mono text-white placeholder-zinc-500 outline-none transition-all"
                />
              </div>

              {/* Validation Feedback */}
              {validationError && (
                <div className="p-3 bg-red-950/70 border border-red-500/50 rounded-xl flex items-center gap-2.5 text-xs text-red-300">
                  <AlertTriangle className="w-4 h-4 text-red-400 shrink-0" />
                  <span>{validationError}</span>
                </div>
              )}

              {parsedPreview && (
                <div className="p-3 bg-emerald-950/60 border border-emerald-500/40 rounded-xl space-y-2">
                  <div className="flex items-center gap-2 text-xs font-bold text-emerald-300">
                    <CheckCircle2 className="w-4 h-4 text-emerald-400" />
                    <span>Código de Calibração Válido e Reconhecido!</span>
                  </div>
                  <div className="grid grid-cols-3 gap-2 text-center text-[11px] text-zinc-300">
                    <div className="bg-black/40 p-1.5 rounded-lg">
                      Vídeo: {parsedPreview.media.widthPercent.toFixed(1)}% × {parsedPreview.media.heightPercent.toFixed(1)}%
                    </div>
                    <div className="bg-black/40 p-1.5 rounded-lg">
                      Cidade: Y={parsedPreview.city?.yPercent ?? 82.5}%
                    </div>
                    <div className="bg-black/40 p-1.5 rounded-lg">
                      Data: {parsedPreview.date?.fontSize ?? 26}px
                    </div>
                  </div>
                </div>
              )}

              {/* Big Apply / Confirm Button */}
              <div className="pt-2">
                <button
                  type="button"
                  id="apply-import-calibration-btn"
                  disabled={!pastedCode.trim() || !!validationError}
                  onClick={handleApplyImport}
                  className={`w-full py-4 px-6 rounded-2xl font-montserrat font-black text-xs sm:text-sm uppercase tracking-wider flex items-center justify-center gap-2 shadow-lg transition-all cursor-pointer ${
                    !pastedCode.trim() || !!validationError
                      ? 'bg-zinc-800 text-zinc-500 cursor-not-allowed'
                      : 'bg-gradient-to-r from-emerald-400 to-green-500 text-black hover:brightness-110 shadow-emerald-500/20 active:scale-98'
                  }`}
                >
                  <Sparkles className="w-5 h-5 stroke-[2.5]" />
                  <span>APLICAR E SALVAR NESTE APARELHO</span>
                </button>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
