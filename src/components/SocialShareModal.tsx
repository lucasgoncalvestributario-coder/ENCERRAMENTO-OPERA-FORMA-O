import React, { useState } from 'react';
import { EncerramentoData } from '../types';
import {
  generateShareCaption,
  shareToWhatsAppWithAttachment,
  shareToInstagram,
  openTelegramShare,
  openFacebookShare,
  openLinkedInShare,
  openXShare,
  saveToDeviceGallery,
  copyImageToClipboard,
  copyTextToClipboard,
} from '../utils/socialShare';
import {
  X,
  Share2,
  Copy,
  Check,
  Download,
  Sparkles,
  Smartphone,
  Edit3,
} from 'lucide-react';

interface SocialShareModalProps {
  isOpen: boolean;
  onClose: () => void;
  resultData: EncerramentoData | null;
  exportedBlobUrl: string;
}

export const SocialShareModal: React.FC<SocialShareModalProps> = ({
  isOpen,
  onClose,
  resultData,
  exportedBlobUrl,
}) => {
  if (!isOpen || !resultData) return null;

  const defaultCaption = generateShareCaption({
    cidadeNome: resultData.cidadeNome,
    displayDate: resultData.displayDate,
    mediaType: resultData.mediaType,
  });

  const [caption, setCaption] = useState(defaultCaption);
  const [isEditingCaption, setIsEditingCaption] = useState(false);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isNativeSharing, setIsNativeSharing] = useState(false);

  const fileName = `Encerramento_Opera_${resultData.cidadeNome.replace(/[^a-zA-Z0-9]/g, '_')}_${resultData.displayDate.replace('/', '-')}.${
    resultData.mediaType === 'video' ? 'mp4' : 'png'
  }`;

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3500);
  };

  const handleCopyCaption = async () => {
    const ok = await copyTextToClipboard(caption);
    if (ok) {
      showToast('Legenda copiada para a área de transferência!');
    } else {
      showToast('Não foi possível copiar o texto.');
    }
  };

  const handleCopyImage = async () => {
    if (resultData.mediaType === 'video') {
      showToast('Cópia direta para clipboard suportada para imagens.');
      return;
    }
    const ok = await copyImageToClipboard(exportedBlobUrl || resultData.mediaUrl);
    if (ok) {
      showToast('Arte copiada! Pressione Ctrl+V no WhatsApp Web ou editor.');
    } else {
      showToast('Use o botão de salvar na galeria.');
    }
  };

  const handleNativeShare = async () => {
    setIsNativeSharing(true);
    const res = await shareToWhatsAppWithAttachment({
      blobUrl: exportedBlobUrl || resultData.mediaUrl,
      mediaType: resultData.mediaType,
      fileName,
      caption,
      cidadeNome: resultData.cidadeNome,
    });
    setIsNativeSharing(false);

    if (res.method === 'web_share') {
      showToast('Compartilhado com sucesso!');
    } else {
      showToast('Arte copiada! Pressione Ctrl+V no WhatsApp.');
    }
  };

  const handleWhatsApp = async () => {
    const res = await shareToWhatsAppWithAttachment({
      blobUrl: exportedBlobUrl || resultData.mediaUrl,
      mediaType: resultData.mediaType,
      fileName,
      caption,
      cidadeNome: resultData.cidadeNome,
    });
    if (res.method === 'web_share') {
      showToast('Abrindo WhatsApp com a imagem anexada!');
    } else {
      showToast('Arte copiada! Pressione Ctrl+V no WhatsApp Web.');
    }
  };

  const handleInstagram = async () => {
    const res = await shareToInstagram({
      blobUrl: exportedBlobUrl || resultData.mediaUrl,
      mediaType: resultData.mediaType,
      fileName,
      caption,
      cidadeNome: resultData.cidadeNome,
    });
    showToast(res.message);
  };

  const handleTelegram = () => {
    openTelegramShare(caption);
  };

  const handleFacebook = () => {
    openFacebookShare(window.location.href, caption);
  };

  const handleLinkedIn = () => {
    openLinkedInShare(window.location.href);
  };

  const handleX = () => {
    openXShare(caption, window.location.href);
  };

  const handleDownload = async () => {
    await saveToDeviceGallery(exportedBlobUrl || resultData.mediaUrl, fileName);
    showToast('Salvo na Galeria / Downloads!');
  };

  return (
    <div
      id="social-share-modal-backdrop"
      className="fixed inset-0 z-50 flex items-center justify-center p-3 sm:p-5 bg-black/85 backdrop-blur-md animate-fadeIn overflow-y-auto"
      onClick={onClose}
    >
      <div
        id="social-share-modal-content"
        className="relative w-full max-w-2xl bg-[#111118] border-2 border-[#d4af37]/60 rounded-3xl p-5 sm:p-7 shadow-[0_0_70px_rgba(0,0,0,0.9)] overflow-hidden my-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Toast alert banner */}
        {toastMessage && (
          <div className="absolute top-4 left-1/2 -translate-x-1/2 z-50 bg-[#d4af37] text-black px-4 py-2 rounded-full font-bold text-xs shadow-xl flex items-center gap-2 animate-bounce">
            <Check className="w-4 h-4 stroke-[3]" />
            <span>{toastMessage}</span>
          </div>
        )}

        {/* Modal Header */}
        <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
          <div className="flex items-center gap-3">
            <div className="w-11 h-11 rounded-2xl bg-gradient-to-br from-[#d4af37] to-[#8a6117] flex items-center justify-center shadow-lg shadow-[#d4af37]/20">
              <Share2 className="w-5 h-5 text-black stroke-[2.5]" />
            </div>
            <div>
              <h3 className="font-montserrat font-black text-lg sm:text-xl text-white uppercase tracking-wider">
                Compartilhar Encerramento
              </h3>
              <p className="text-xs text-[#f5d47a] font-medium">
                {resultData.cidadeNome} • {resultData.displayDate} ({resultData.mediaType === 'video' ? 'Vídeo' : 'Foto'})
              </p>
            </div>
          </div>
          <button
            id="close-share-modal-btn"
            onClick={onClose}
            className="w-9 h-9 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Content Body */}
        <div className="mt-5 space-y-5">
          {/* Main Action: Native App Share (Mobile / Multi-app) */}
          <button
            id="native-device-share-btn"
            onClick={handleNativeShare}
            disabled={isNativeSharing}
            className="w-full py-3.5 px-4 rounded-2xl bg-gradient-to-r from-[#d4af37] via-[#fff0a8] to-[#aa771c] hover:brightness-110 active:scale-98 text-black font-black text-sm tracking-wide uppercase flex items-center justify-center gap-2.5 shadow-lg shadow-[#d4af37]/25 transition-all cursor-pointer"
          >
            <Smartphone className="w-5 h-5 stroke-[2.5]" />
            <span>
              {isNativeSharing
                ? 'Abrindo compartilhamento...'
                : 'Enviar com Anexo no Celular (WhatsApp, Instagram, etc.)'}
            </span>
          </button>

          {/* Social Platforms Grid */}
          <div>
            <h4 className="text-xs font-bold text-zinc-300 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-[#d4af37]" />
              <span>Redes Sociais e Mensageiros</span>
            </h4>

            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {/* WhatsApp */}
              <button
                id="share-whatsapp-btn"
                onClick={handleWhatsApp}
                className="p-3 rounded-2xl bg-[#0e271a] hover:bg-[#133825] border border-emerald-500/40 hover:border-emerald-400 text-white flex flex-col items-center justify-center gap-2 transition-all cursor-pointer group shadow-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-emerald-500 flex items-center justify-center text-black font-black group-hover:scale-105 transition-transform">
                  <svg className="w-6 h-6 fill-white" viewBox="0 0 24 24">
                    <path d="M12.04 2c-5.46 0-9.91 4.45-9.91 9.91 0 1.75.46 3.45 1.32 4.95L2.05 22l5.25-1.38c1.45.79 3.08 1.21 4.74 1.21 5.46 0 9.91-4.45 9.91-9.91 0-2.65-1.03-5.14-2.9-7.01A9.816 9.816 0 0012.04 2zm5.79 14.16c-.24.68-1.4 1.25-1.92 1.33-.49.07-1.12.1-3.23-.78-2.69-1.12-4.42-3.87-4.56-4.05-.13-.19-1.09-1.45-1.09-2.77 0-1.32.69-1.97.94-2.24.25-.27.54-.34.72-.34.19 0 .37 0 .53.01.17.01.4.06.61.56.22.53.75 1.83.82 1.97.07.14.11.3.02.48-.09.19-.14.3-.27.46-.14.16-.29.35-.41.47-.14.13-.28.28-.12.56.16.27.7 1.15 1.5 1.86 1.03.92 1.9 1.2 2.17 1.34.27.13.43.11.59-.07.16-.19.69-.8 1.09-1.07.19-.13.37-.11.53-.05.16.06 1.02.48 1.2.56.17.09.29.13.33.2.04.08.04.47-.2 1.15z" />
                  </svg>
                </div>
                <span className="font-montserrat font-bold text-xs text-emerald-300">WhatsApp</span>
                <span className="text-[10px] text-zinc-400">Anexo + Script</span>
              </button>

              {/* Instagram Stories / Feed */}
              <button
                id="share-instagram-btn"
                onClick={handleInstagram}
                className="p-3 rounded-2xl bg-[#2a1320] hover:bg-[#3d1a2e] border border-pink-500/40 hover:border-pink-400 text-white flex flex-col items-center justify-center gap-2 transition-all cursor-pointer group shadow-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-gradient-to-tr from-[#f09433] via-[#dc2743] to-[#bc1888] flex items-center justify-center text-white font-black group-hover:scale-105 transition-transform">
                  <svg className="w-6 h-6 fill-white" viewBox="0 0 24 24">
                    <path d="M12 2.163c3.204 0 3.584.012 4.85.07 3.252.148 4.771 1.691 4.919 4.919.058 1.265.069 1.645.069 4.849 0 3.205-.012 3.584-.069 4.849-.149 3.225-1.664 4.771-4.919 4.919-1.266.058-1.644.07-4.85.07-3.204 0-3.584-.012-4.849-.07-3.26-.149-4.771-1.699-4.919-4.92-.058-1.265-.07-1.644-.07-4.849 0-3.204.013-3.583.07-4.849.149-3.227 1.664-4.771 4.919-4.919 1.266-.057 1.645-.069 4.849-.069zm0-2.163c-3.259 0-3.667.014-4.947.072-4.358.2-6.78 2.618-6.98 6.98-.059 1.281-.073 1.689-.073 4.948 0 3.259.014 3.668.072 4.948.2 4.358 2.618 6.78 6.98 6.98 1.281.058 1.689.072 4.948.072 3.259 0 3.668-.014 4.948-.072 4.354-.2 6.782-2.618 6.979-6.98.059-1.28.073-1.689.073-4.948 0-3.259-.014-3.667-.072-4.947-.196-4.354-2.617-6.78-6.979-6.98-1.281-.059-1.69-.073-4.949-.073zm0 5.838c-3.403 0-6.162 2.759-6.162 6.162s2.759 6.163 6.162 6.163 6.162-2.759 6.162-6.163c0-3.403-2.759-6.162-6.162-6.162zm0 10.162c-2.209 0-4-1.79-4-4 0-2.209 1.791-4 4-4s4 1.791 4 4c0 2.21-1.791 4-4 4zm6.406-11.845c-.796 0-1.441.645-1.441 1.44s.645 1.44 1.441 1.44c.795 0 1.439-.645 1.439-1.44s-.644-1.44-1.439-1.44z" />
                  </svg>
                </div>
                <span className="font-montserrat font-bold text-xs text-pink-300">Instagram</span>
                <span className="text-[10px] text-zinc-400">Publicar Foto</span>
              </button>

              {/* Telegram */}
              <button
                id="share-telegram-btn"
                onClick={handleTelegram}
                className="p-3 rounded-2xl bg-[#0f2438] hover:bg-[#163450] border border-sky-500/40 hover:border-sky-400 text-white flex flex-col items-center justify-center gap-2 transition-all cursor-pointer group shadow-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-[#229ED9] flex items-center justify-center text-white font-black group-hover:scale-105 transition-transform">
                  <svg className="w-6 h-6 fill-white" viewBox="0 0 24 24">
                    <path d="M12 2C6.48 2 2 6.48 2 12s4.48 10 10 10 10-4.48 10-10S17.52 2 12 2zm4.64 6.8c-.15 1.58-.8 5.42-1.13 7.19-.14.75-.42 1-.68 1.03-.58.05-1.02-.38-1.58-.75-.88-.58-1.38-.94-2.23-1.5-.99-.65-.35-1.01.22-1.59.15-.15 2.71-2.48 2.76-2.69a.2.2 0 00-.05-.18c-.06-.05-.14-.03-.21-.02-.09.02-1.49.95-4.22 2.79-.4.27-.76.41-1.08.4-.36-.01-1.04-.2-1.55-.37-.63-.2-1.12-.31-1.08-.66.02-.18.27-.36.74-.55 2.92-1.27 4.86-2.11 5.83-2.51 2.78-1.16 3.35-1.36 3.73-1.36.08 0 .27.02.39.12.1.08.13.19.14.27-.01.06.01.24 0 .38z" />
                  </svg>
                </div>
                <span className="font-montserrat font-bold text-xs text-sky-300">Telegram</span>
                <span className="text-[10px] text-zinc-400">Canais & Grupos</span>
              </button>

              {/* Facebook */}
              <button
                id="share-facebook-btn"
                onClick={handleFacebook}
                className="p-3 rounded-2xl bg-[#111f38] hover:bg-[#1a2d4f] border border-blue-600/40 hover:border-blue-500 text-white flex flex-col items-center justify-center gap-2 transition-all cursor-pointer group shadow-sm"
              >
                <div className="w-10 h-10 rounded-xl bg-[#1877F2] flex items-center justify-center text-white font-black group-hover:scale-105 transition-transform">
                  <svg className="w-6 h-6 fill-white" viewBox="0 0 24 24">
                    <path d="M24 12.073c0-6.627-5.373-12-12-12s-12 5.373-12 12c0 5.99 4.388 10.954 10.125 11.854v-8.385H7.078v-3.47h3.047V9.43c0-3.007 1.792-4.669 4.533-4.669 1.312 0 2.686.235 2.686.235v2.953H15.83c-1.491 0-1.956.925-1.956 1.874v2.25h3.328l-.532 3.47h-2.796v8.385C19.612 23.027 24 18.062 24 12.073z" />
                  </svg>
                </div>
                <span className="font-montserrat font-bold text-xs text-blue-300">Facebook</span>
                <span className="text-[10px] text-zinc-400">Feed & Página</span>
              </button>
            </div>

            <div className="grid grid-cols-2 sm:grid-cols-2 gap-2.5 mt-2.5">
              {/* LinkedIn */}
              <button
                id="share-linkedin-btn"
                onClick={handleLinkedIn}
                className="p-2.5 rounded-xl bg-[#142332] hover:bg-[#1c3044] border border-blue-400/30 text-white flex items-center justify-center gap-2.5 transition-all cursor-pointer"
              >
                <div className="w-6 h-6 rounded-lg bg-[#0A66C2] flex items-center justify-center text-white font-black shrink-0">
                  <span className="text-[11px] font-bold">in</span>
                </div>
                <span className="font-montserrat font-bold text-xs text-blue-200">Publicar no LinkedIn</span>
              </button>

              {/* X (Twitter) */}
              <button
                id="share-x-btn"
                onClick={handleX}
                className="p-2.5 rounded-xl bg-[#181822] hover:bg-[#232330] border border-zinc-700 text-white flex items-center justify-center gap-2.5 transition-all cursor-pointer"
              >
                <div className="w-6 h-6 rounded-lg bg-black border border-zinc-700 flex items-center justify-center text-white font-black shrink-0">
                  <span className="text-[11px] font-black">𝕏</span>
                </div>
                <span className="font-montserrat font-bold text-xs text-zinc-200">Publicar no 𝕏</span>
              </button>
            </div>
          </div>

          {/* Quick Copy Utilities */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-1">
            {/* Copy image/media */}
            {resultData.mediaType === 'image' && (
              <button
                id="copy-image-clipboard-btn"
                onClick={handleCopyImage}
                className="p-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer shadow-sm"
              >
                <Copy className="w-4 h-4 text-[#d4af37]" />
                <span>Copiar Arte (Ctrl+V)</span>
              </button>
            )}

            {/* Save to Device Gallery */}
            <button
              id="save-gallery-share-modal-btn"
              onClick={handleDownload}
              className={`p-3 rounded-2xl bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-zinc-200 flex items-center justify-center gap-2 text-xs font-bold transition-all cursor-pointer shadow-sm ${
                resultData.mediaType === 'video' ? 'col-span-2' : ''
              }`}
            >
              <Download className="w-4 h-4 text-[#d4af37]" />
              <span>Salvar na Galeria do Celular</span>
            </button>
          </div>

          {/* Caption Editor Box */}
          <div className="p-4 bg-black/60 rounded-2xl border border-zinc-800 space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#d4af37] uppercase tracking-wider flex items-center gap-1.5">
                <Edit3 className="w-3.5 h-3.5" />
                Script / Legenda Automática:
              </span>
              <button
                type="button"
                onClick={() => setIsEditingCaption(!isEditingCaption)}
                className="text-xs text-zinc-400 hover:text-white underline cursor-pointer"
              >
                {isEditingCaption ? 'Fechar Edição' : 'Editar Legenda'}
              </button>
            </div>

            {isEditingCaption ? (
              <textarea
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                rows={5}
                className="w-full p-3 bg-zinc-900 border border-zinc-700 rounded-xl text-xs text-zinc-200 font-mono focus:outline-none focus:border-[#d4af37]"
              />
            ) : (
              <p className="text-xs text-zinc-300 whitespace-pre-line max-h-28 overflow-y-auto font-sans leading-relaxed bg-zinc-900/50 p-2.5 rounded-xl border border-zinc-800/80">
                {caption}
              </p>
            )}

            <button
              id="copy-caption-btn"
              onClick={handleCopyCaption}
              className="w-full py-2.5 px-3 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-[#d4af37] font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
            >
              <Copy className="w-3.5 h-3.5" />
              <span>Copiar Texto do Script</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
