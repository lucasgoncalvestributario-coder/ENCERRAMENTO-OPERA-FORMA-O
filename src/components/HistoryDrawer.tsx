import React, { useState } from 'react';
import { EncerramentoData } from '../types';
import { X, Trash2, Download, Eye, Calendar, MapPin, Video, Image as ImageIcon, Share2 } from 'lucide-react';
import { formatFullDate } from '../utils/dateFormatter';
import { SocialShareModal } from './SocialShareModal';

interface HistoryDrawerProps {
  isOpen: boolean;
  onClose: () => void;
  history: EncerramentoData[];
  onSelectHistoryItem: (item: EncerramentoData) => void;
  onDeleteItem: (id: string) => void;
}

export const HistoryDrawer: React.FC<HistoryDrawerProps> = ({
  isOpen,
  onClose,
  history,
  onSelectHistoryItem,
  onDeleteItem,
}) => {
  const [sharingItem, setSharingItem] = useState<EncerramentoData | null>(null);

  if (!isOpen) return null;

  return (
    <>
      <div
        id="history-drawer-backdrop"
        className="fixed inset-0 z-50 flex justify-end bg-black/80 backdrop-blur-md animate-fadeIn"
        onClick={onClose}
      >
        <div
          id="history-drawer-content"
          className="relative w-full max-w-md bg-[#101015] border-l border-[#d4af37]/40 h-full p-6 shadow-2xl flex flex-col justify-between overflow-hidden"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Header */}
          <div>
            <div className="flex items-center justify-between pb-4 border-b border-zinc-800">
              <div>
                <h3 className="font-montserrat font-black text-xl text-white uppercase tracking-wider">
                  MEUS ENCERRAMENTOS
                </h3>
                <p className="text-xs text-[#f5d47a] font-medium">Histórico de encerramentos gerados</p>
              </div>
              <button
                id="close-history-btn"
                onClick={onClose}
                className="w-9 h-9 rounded-full bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white flex items-center justify-center transition-colors cursor-pointer"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* List of items */}
            <div className="mt-4 space-y-3 overflow-y-auto max-h-[calc(100vh-140px)] pr-1">
              {history.length > 0 ? (
                history.map((item) => (
                  <div
                    key={item.id}
                    id={`history-item-${item.id}`}
                    className="bg-[#181822] border border-zinc-800 hover:border-[#d4af37]/60 rounded-2xl p-3.5 transition-all flex items-center justify-between gap-2.5 shadow-md"
                  >
                    <div className="flex items-center gap-3 overflow-hidden flex-1">
                      {/* Media Thumbnail or Icon */}
                      <div className="w-14 h-16 rounded-xl bg-black border border-[#d4af37]/40 overflow-hidden shrink-0 flex items-center justify-center relative">
                        {item.thumbnailUrl || item.exportedUrl || item.mediaUrl ? (
                          item.mediaType === 'video' ? (
                            <video
                              src={item.exportedUrl || item.mediaUrl}
                              className="w-full h-full object-cover"
                              muted
                            />
                          ) : (
                            <img
                              src={item.thumbnailUrl || item.exportedUrl || item.mediaUrl}
                              alt={item.cidadeNome}
                              className="w-full h-full object-cover"
                            />
                          )
                        ) : (
                          <div className="text-[#d4af37]">
                            {item.mediaType === 'video' ? <Video className="w-6 h-6" /> : <ImageIcon className="w-6 h-6" />}
                          </div>
                        )}
                        {/* Badge type */}
                        <span className="absolute bottom-1 right-1 px-1 py-0.5 rounded bg-black/80 text-[9px] font-bold text-[#f5d47a]">
                          {item.mediaType === 'video' ? 'VÍDEO' : 'FOTO'}
                        </span>
                      </div>

                      {/* Metadata */}
                      <div className="overflow-hidden">
                        <h4 className="font-montserrat font-bold text-sm text-white truncate flex items-center gap-1.5">
                          <MapPin className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
                          <span className="truncate">{item.cidadeNome}</span>
                        </h4>
                        <p className="text-xs text-zinc-400 flex items-center gap-1.5 mt-0.5">
                          <Calendar className="w-3 h-3 text-zinc-500 shrink-0" />
                          <span>Data: {formatFullDate(item.rawDate)}</span>
                        </p>
                        <p className="text-[10px] text-zinc-500 mt-0.5">
                          Arte: {item.displayDate}
                        </p>
                      </div>
                    </div>

                    {/* Actions */}
                    <div className="flex items-center gap-1 shrink-0">
                      {/* Social Share Button */}
                      <button
                        onClick={() => setSharingItem(item)}
                        title="Compartilhar nas Redes Sociais"
                        className="p-2 rounded-lg bg-[#221f14] hover:bg-[#d4af37] hover:text-black text-[#f5d47a] transition-all cursor-pointer"
                      >
                        <Share2 className="w-4 h-4" />
                      </button>

                      {/* Load to Preview */}
                      <button
                        onClick={() => {
                          onSelectHistoryItem(item);
                          onClose();
                        }}
                        title="Carregar no Painel"
                        className="p-2 rounded-lg bg-zinc-800 hover:bg-zinc-700 text-zinc-300 hover:text-white transition-all cursor-pointer"
                      >
                        <Eye className="w-4 h-4" />
                      </button>

                      {/* Delete */}
                      <button
                        onClick={() => onDeleteItem(item.id)}
                        title="Excluir"
                        className="p-2 rounded-lg bg-zinc-800/80 hover:bg-red-900/60 hover:text-red-300 text-zinc-400 transition-all cursor-pointer"
                      >
                        <Trash2 className="w-4 h-4" />
                      </button>
                    </div>
                  </div>
                ))
              ) : (
                <div className="text-center py-16 text-zinc-500 text-sm">
                  <p className="mb-2">Nenhum encerramento gerado ainda.</p>
                  <p className="text-xs text-zinc-600">Seus encerramentos criados aparecerão salvos aqui.</p>
                </div>
              )}
            </div>
          </div>

          {/* Footer */}
          <div className="pt-4 border-t border-zinc-800 text-center">
            <p className="text-[11px] text-zinc-500">
              Armazenamento seguro e offline da Opera Formação
            </p>
          </div>
        </div>
      </div>

      {/* History Share Modal */}
      {sharingItem && (
        <SocialShareModal
          isOpen={!!sharingItem}
          onClose={() => setSharingItem(null)}
          resultData={sharingItem}
          exportedBlobUrl={sharingItem.exportedUrl || sharingItem.mediaUrl}
        />
      )}
    </>
  );
};
