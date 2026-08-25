import React from 'react';
import { OperaLogo } from './OperaLogo';
import { CheckCircle2, Loader2 } from 'lucide-react';

interface ProcessingModalProps {
  isOpen: boolean;
  progress: number;
  currentStepText: string;
  mediaType: 'image' | 'video';
}

const STEPS = [
  'Preparando mídia...',
  'Aplicando composição...',
  'Ajustando enquadramento...',
  'Aplicando identidade Opera...',
  'Finalizando...',
];

export const ProcessingModal: React.FC<ProcessingModalProps> = ({
  isOpen,
  progress,
  currentStepText,
  mediaType,
}) => {
  if (!isOpen) return null;

  return (
    <div
      id="processing-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-black/90 backdrop-blur-xl animate-fadeIn"
    >
      <div
        id="processing-modal-content"
        className="relative w-full max-w-md bg-[#101015] border-2 border-[#d4af37] rounded-3xl p-8 shadow-[0_0_80px_rgba(212,175,55,0.3)] text-center overflow-hidden flex flex-col items-center"
      >
        {/* Background glow flares */}
        <div className="absolute -top-20 -left-20 w-48 h-48 bg-[#d4af37]/20 rounded-full blur-3xl pointer-events-none" />
        <div className="absolute -bottom-20 -right-20 w-48 h-48 bg-[#d4af37]/15 rounded-full blur-3xl pointer-events-none" />

        {/* Animated Opera Logo Emblem */}
        <div className="relative mb-6">
          <div className="w-28 h-28 rounded-3xl bg-gradient-to-b from-[#22222c] to-[#0c0c10] border-2 border-[#d4af37] flex items-center justify-center p-3 shadow-xl relative z-10">
            <OperaLogo className="w-full h-full" glow={false} />
          </div>
          {/* Pulsing ring */}
          <div className="absolute inset-0 rounded-3xl border-2 border-[#d4af37] animate-ping opacity-30" />
        </div>

        {/* Title */}
        <h3 className="font-montserrat font-black text-xl sm:text-2xl text-white uppercase tracking-wider mb-1">
          CRIANDO SEU ENCERRAMENTO…
        </h3>
        <p className="text-xs text-[#f5d47a] font-medium tracking-wide mb-6">
          Processamento profissional em alta resolução ({mediaType === 'video' ? 'Vídeo HD' : 'Arte 1080×1350'})
        </p>

        {/* Progress Bar */}
        <div className="w-full bg-[#1e1e28] rounded-full h-3.5 p-0.5 border border-zinc-700 mb-6 overflow-hidden">
          <div
            className="h-full rounded-full bg-gradient-to-r from-[#d4af37] via-[#fff0a8] to-[#aa771c] transition-all duration-300 shadow-[0_0_12px_rgba(212,175,55,0.6)]"
            style={{ width: `${Math.max(8, progress)}%` }}
          />
        </div>

        {/* Current status text */}
        <div className="flex items-center gap-2 mb-6 text-white font-montserrat font-bold text-sm">
          <Loader2 className="w-4 h-4 text-[#d4af37] animate-spin" />
          <span>{currentStepText || 'Processando encerramento...'}</span>
        </div>

        {/* Step List Indicators */}
        <div className="w-full space-y-2 text-left bg-[#0c0c10] p-4 rounded-2xl border border-zinc-800/80">
          {STEPS.map((step, idx) => {
            const stepThreshold = (idx + 1) * 18;
            const isDone = progress >= stepThreshold;
            const isCurrent = progress < stepThreshold && progress >= idx * 18;

            return (
              <div
                key={step}
                className={`flex items-center gap-2.5 text-xs transition-colors ${
                  isDone
                    ? 'text-[#f5d47a] font-semibold'
                    : isCurrent
                    ? 'text-white font-bold'
                    : 'text-zinc-600'
                }`}
              >
                {isDone ? (
                  <CheckCircle2 className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
                ) : isCurrent ? (
                  <div className="w-3.5 h-3.5 rounded-full border-2 border-[#d4af37] border-t-transparent animate-spin shrink-0" />
                ) : (
                  <div className="w-3.5 h-3.5 rounded-full border border-zinc-700 shrink-0" />
                )}
                <span>{step}</span>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
