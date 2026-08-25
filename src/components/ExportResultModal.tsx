import React, { useState } from 'react';
import { Download, Edit3, CheckCircle, Share2, Copy, Check, Smartphone, Sparkles, Image as ImageIcon } from 'lucide-react';
import { EncerramentoData } from '../types';
import { SocialShareModal } from './SocialShareModal';
import {
  generateShareCaption,
  shareToWhatsAppWithAttachment,
  shareToInstagram,
  saveToDeviceGallery,
  copyImageToClipboard,
} from '../utils/socialShare';

interface ExportResultModalProps {
  isOpen: boolean;
  onClose: () => void;
  resultData: EncerramentoData | null;
  exportedBlobUrl: string;
  onEdit: () => void;
  onReset: () => void;
}

export const ExportResultModal: React.FC<ExportResultModalProps> = ({
  isOpen,
  onClose,
  resultData,
  exportedBlobUrl,
  onEdit,
  onReset,
}) => {
  const [isShareModalOpen, setIsShareModalOpen] = useState(false);
  const [toastMsg, setToastMsg] = useState<string | null>(null);

  if (!isOpen || !resultData) return null;

  const fileName = `Homenagem_Opera_${(resultData.cidadeNome || 'Turma').replace(/[^a-zA-Z0-9]/g, '_')}_${(resultData.displayDate || 'Data').replace('/', '-')}.${
    resultData.mediaType === 'video' ? 'mp4' : 'png'
  }`;

  const triggerToast = (msg: string) => {
    setToastMsg(msg);
    setTimeout(() => setToastMsg(null), 3500);
  };

  const handleDownloadOrSaveGallery = async () => {
    const res = await saveToDeviceGallery(exportedBlobUrl || resultData.mediaUrl, fileName);
    if (res.success) {
      triggerToast('💾 Salvo com sucesso na Galeria / Downloads!');
    } else {
      triggerToast('Download iniciado!');
    }
  };

  const handleWhatsAppShare = async () => {
    const caption = generateShareCaption({
      cidadeNome: resultData.cidadeNome,
      displayDate: resultData.displayDate,
      mediaType: resultData.mediaType,
    });

    const res = await shareToWhatsAppWithAttachment({
      blobUrl: exportedBlobUrl || resultData.mediaUrl,
      mediaType: resultData.mediaType,
      fileName,
      caption,
      cidadeNome: resultData.cidadeNome,
    });

    if (res.method === 'web_share') {
      triggerToast('Abrindo WhatsApp com a arte em anexo e texto!');
    } else {
      triggerToast('Arte copiada! Pressione Ctrl+V no WhatsApp para enviar com a imagem.');
    }
  };

  const handleInstagramShare = async () => {
    const caption = generateShareCaption({
      cidadeNome: resultData.cidadeNome,
      displayDate: resultData.displayDate,
      mediaType: resultData.mediaType,
    });

    const res = await shareToInstagram({
      blobUrl: exportedBlobUrl || resultData.mediaUrl,
      mediaType: resultData.mediaType,
      fileName,
      caption,
      cidadeNome: resultData.cidadeNome,
    });

    triggerToast(res.message);
  };

  const handleQuickCopyImage = async () => {
    if (resultData.mediaType === 'video') {
      setIsShareModalOpen(true);
      return;
    }
    const ok = await copyImageToClipboard(exportedBlobUrl || resultData.mediaUrl);
    if (ok) {
      triggerToast('Arte copiada! Cole no WhatsApp Web (Ctrl+V)');
    } else {
      triggerToast('Use o botão de salvar na galeria.');
    }
  };

  return (
    <>
      <div
        id="result-modal-backdrop"
        className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-6 bg-black/90 backdrop-blur-xl animate-fadeIn overflow-y-auto"
      >
        <div
          id="result-modal-content"
          className="relative w-full max-w-xl bg-zinc-950 border-2 border-amber-500/80 rounded-3xl p-5 sm:p-7 shadow-[0_0_80px_rgba(212,175,55,0.35)] text-center my-auto"
        >
          {/* Toast feedback */}
          {toastMsg && (
            <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-gradient-to-r from-amber-400 to-yellow-300 text-black px-5 py-2 rounded-full font-bold text-xs shadow-2xl flex items-center gap-2 animate-bounce border border-black/20">
              <Check className="w-4 h-4 stroke-[3]" />
              <span>{toastMsg}</span>
            </div>
          )}

          {/* Celebration Header */}
          <div className="flex flex-col items-center mb-4">
            <div className="w-13 h-13 rounded-full bg-gradient-to-br from-amber-400 to-amber-700 flex items-center justify-center shadow-lg shadow-amber-500/30 mb-2">
              <CheckCircle className="w-7 h-7 text-black stroke-[2.5]" />
            </div>
            <h2 className="font-montserrat font-black text-xl sm:text-2xl text-white uppercase tracking-wider">
              HOMENAGEM GERADA COM SUCESSO!
            </h2>
            <p className="text-xs sm:text-sm text-amber-300 font-semibold mt-0.5">
              {resultData.nomeFormando ? `${resultData.nomeFormando} • ` : ''}
              {resultData.cidadeNome} • {resultData.displayDate}
            </p>
          </div>

          {/* Media Preview Box */}
          <div className="relative w-full max-w-xs sm:max-w-sm mx-auto aspect-[4/5] rounded-2xl overflow-hidden shadow-2xl border border-amber-500/60 mb-5 bg-black">
            {resultData.mediaType === 'video' ? (
              <video
                src={exportedBlobUrl || resultData.mediaUrl}
                controls
                autoPlay
                loop
                playsInline
                className="w-full h-full object-cover"
              />
            ) : (
              <img
                src={exportedBlobUrl || resultData.mediaUrl}
                alt="Homenagem Ópera Formação"
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {/* Social Quick Share Ribbon */}
          <div className="mb-5 p-3.5 bg-zinc-900/90 rounded-2xl border border-zinc-800 space-y-2.5">
            <div className="flex items-center justify-between text-xs">
              <span className="font-montserrat font-bold text-zinc-300 uppercase tracking-wider flex items-center gap-1.5">
                <Share2 className="w-3.5 h-3.5 text-amber-400" />
                Ações Rápidas de Compartilhamento:
              </span>
              <button
                type="button"
                onClick={() => setIsShareModalOpen(true)}
                className="text-amber-300 font-bold hover:underline text-[11px]"
              >
                Personalizar legenda
              </button>
            </div>

            <div className="grid grid-cols-3 gap-2 pt-1">
              {/* WhatsApp Quick Share (with attachment and script) */}
              <button
                type="button"
                id="quick-whatsapp-btn"
                onClick={handleWhatsAppShare}
                className="py-3 px-2 rounded-xl bg-emerald-950/90 hover:bg-emerald-900 border border-emerald-500/50 text-emerald-300 font-bold text-xs flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm hover:scale-[1.02] active:scale-95"
                title="Enviar para WhatsApp com a foto/vídeo anexado e o script pronto"
              >
                <svg className="w-4 h-4 fill-emerald-400 shrink-0" viewBox="0 0 24 24">
                  <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zm5.79 14.16c-.24.68-1.4 1.25-1.92 1.33-.49.07-1.12.1-3.23-.78-2.69-1.12-4.42-3.87-4.56-4.05-.13-.19-1.09-1.45-1.09-2.77 0-1.32.69-1.97.94-2.24.25-.27.54-.34.72-.34.19 0 .37 0 .53.01.17.01.4.06.61.56.22.53.75 1.83.82 1.97.07.14.11.3.02.48-.09.19-.14.3-.27.46-.14.16-.29.35-.41.47-.14.13-.28.28-.12.56.16.27.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.13.43.11.59-.07.16-.19.69-.8 1.09-1.07.19-.13.37-.11.53-.05.16.06 1.02.48 1.2.56.17.09.29.13.33.2.04.08.04.47-.2 1.15z" />
                </svg>
                <span className="text-[11px] sm:text-xs">WhatsApp</span>
              </button>

              {/* Instagram Quick Share (Load as publication) */}
              <button
                type="button"
                id="quick-instagram-btn"
                onClick={handleInstagramShare}
                className="py-3 px-2 rounded-xl bg-pink-950/90 hover:bg-pink-900 border border-pink-500/50 text-pink-300 font-bold text-xs flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm hover:scale-[1.02] active:scale-95"
                title="Publicar foto/vídeo no Instagram com legenda copiada"
              >
                <svg className="w-4 h-4 fill-pink-400 shrink-0" viewBox="0 0 24 24">
                  <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                </svg>
                <span className="text-[11px] sm:text-xs">Instagram</span>
              </button>

              {/* Save to Mobile Gallery */}
              <button
                type="button"
                id="quick-save-gallery-btn"
                onClick={handleDownloadOrSaveGallery}
                className="py-3 px-2 rounded-xl bg-purple-950/90 hover:bg-purple-900 border border-purple-500/50 text-purple-300 font-bold text-xs flex flex-col sm:flex-row items-center justify-center gap-1.5 transition-all cursor-pointer shadow-sm hover:scale-[1.02] active:scale-95"
                title="Salvar direto na Galeria de Fotos do Celular"
              >
                <Smartphone className="w-4 h-4 text-purple-400 shrink-0" />
                <span className="text-[11px] sm:text-xs">Salvar Celular</span>
              </button>
            </div>
          </div>

          {/* Primary Action Buttons */}
          <div className="space-y-3">
            {/* Primary Save Button - SALVAR NA GALERIA / BAIXAR */}
            <button
              type="button"
              id="download-result-btn"
              onClick={handleDownloadOrSaveGallery}
              className="w-full py-4 px-6 rounded-2xl bg-gradient-to-r from-amber-400 via-yellow-200 to-amber-600 hover:brightness-110 text-black font-black text-base uppercase tracking-wider flex items-center justify-center gap-3 shadow-[0_0_30px_rgba(212,175,55,0.4)] transition-all cursor-pointer transform active:scale-98"
            >
              <Download className="w-6 h-6 stroke-[2.5]" />
              <span>SALVAR NA GALERIA / BAIXAR</span>
            </button>

            <div className="grid grid-cols-2 gap-3">
              {/* EDITAR button to return and tweak values */}
              <button
                type="button"
                id="edit-homenagem-btn"
                onClick={() => {
                  onClose();
                  onEdit();
                }}
                className="py-3.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-500 text-zinc-100 font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Edit3 className="w-4 h-4 text-amber-400" />
                <span>EDITAR</span>
              </button>

              {/* CRIAR OUTRA */}
              <button
                type="button"
                id="create-another-btn"
                onClick={() => {
                  onClose();
                  onReset();
                }}
                className="py-3.5 px-4 rounded-xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 hover:border-amber-500 text-zinc-100 font-bold text-sm flex items-center justify-center gap-2 transition-all cursor-pointer"
              >
                <Sparkles className="w-4 h-4 text-amber-400" />
                <span>NOVA HOMENAGEM</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Full Social Share Modal with Caption Customizer */}
      <SocialShareModal
        isOpen={isShareModalOpen}
        onClose={() => setIsShareModalOpen(false)}
        resultData={resultData}
        exportedBlobUrl={exportedBlobUrl}
      />
    </>
  );
};
