import { EncerramentoData } from '../types';

export interface ShareCaptionOptions {
  cidadeNome: string;
  displayDate: string;
  mediaType: 'image' | 'video';
  includeHashtags?: boolean;
}

/**
 * Generate standard celebratory captions for Opera Formação graduation
 */
export function generateShareCaption(opts: ShareCaptionOptions): string {
  const { cidadeNome, displayDate, mediaType } = opts;

  return `🚜🎓 ENCERRAMENTO OFICIAL — OPERA FORMAÇÃO
Turma de Formandos em Operador de Máquinas Pesadas
📍 Cidade: ${cidadeNome}
📅 Data: ${displayDate}

Parabéns a todos os novos operadores e concluintes por essa grande conquista! O mercado de trabalho ganha profissionais qualificados e dedicados. 🏆💪

#OperaFormação #MáquinasPesadas #Formatura #Operadores #ConstruçãoCivil #SucessoProfissional`;
}

/**
 * Generate short caption for WhatsApp status / Instagram Stories
 */
export function generateShortCaption(opts: ShareCaptionOptions): string {
  const { cidadeNome, displayDate } = opts;
  return `🚜🎓 Encerramento Oficial Opera Formação — ${cidadeNome} (${displayDate})! Parabéns aos novos operadores de Máquinas Pesadas! 🏆`;
}

/**
 * Helper to convert Blob URL to File object
 */
export async function blobUrlToFile(blobUrl: string, fileName: string, mimeType: string): Promise<File> {
  const res = await fetch(blobUrl);
  const blob = await res.blob();
  return new File([blob], fileName, { type: blob.type || mimeType });
}

/**
 * Save file directly to device gallery / downloads
 */
export async function saveToDeviceGallery(blobUrl: string, fileName: string): Promise<{ success: boolean; error?: string }> {
  try {
    const a = document.createElement('a');
    a.href = blobUrl;
    a.download = fileName;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    return { success: true };
  } catch (err: unknown) {
    const error = err as Error;
    return { success: false, error: error.message };
  }
}

/**
 * Share via WhatsApp attaching image/video file when supported, plus the script text.
 * Uses Web Share API file-sharing on mobile/tablets, or auto-copies file & downloads for WhatsApp Web.
 */
export async function shareToWhatsAppWithAttachment(params: {
  blobUrl: string;
  mediaType: 'image' | 'video';
  fileName: string;
  caption: string;
  cidadeNome: string;
}): Promise<{ success: boolean; method: 'web_share' | 'clipboard_and_whatsapp' | 'whatsapp_link'; error?: string }> {
  const { blobUrl, mediaType, fileName, caption, cidadeNome } = params;

  // 1. If Native Web Share is available and supports files (Mobile devices / Chrome / Safari):
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      const mimeType = mediaType === 'video' ? 'video/mp4' : 'image/png';
      const file = await blobUrlToFile(blobUrl, fileName, mimeType);

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Homenagem Ópera Formação - ${cidadeNome}`,
          text: caption,
          files: [file],
        });
        return { success: true, method: 'web_share' };
      }
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name === 'AbortError') {
        return { success: false, method: 'web_share', error: 'Compartilhamento cancelado pelo usuário' };
      }
      console.warn('Native share failed, falling back:', err);
    }
  }

  // 2. Desktop fallback: Copy image to clipboard so user can press Ctrl+V directly on WhatsApp Web
  if (mediaType === 'image') {
    await copyImageToClipboard(blobUrl);
  }

  // Open WhatsApp with pre-filled caption
  const whatsappUrl = `https://api.whatsapp.com/send?text=${encodeURIComponent(caption)}`;
  window.open(whatsappUrl, '_blank', 'noopener,noreferrer');

  return { success: true, method: 'clipboard_and_whatsapp' };
}

/**
 * Share to Instagram:
 * - On Mobile: Uses Native Share to open Instagram Stories/Feed with the photo/video attached and caption copied.
 * - On Desktop/Fallback: Copies caption, downloads the photo and opens instagram.com/create/style.
 */
export async function shareToInstagram(params: {
  blobUrl: string;
  mediaType: 'image' | 'video';
  fileName: string;
  caption: string;
  cidadeNome: string;
}): Promise<{ success: boolean; method: 'native_instagram' | 'instagram_web'; message: string }> {
  const { blobUrl, mediaType, fileName, caption, cidadeNome } = params;

  // Always copy caption to clipboard so user can paste into the Instagram caption field
  await copyTextToClipboard(caption);

  // 1. If mobile native share is available
  if (typeof navigator !== 'undefined' && navigator.share) {
    try {
      const mimeType = mediaType === 'video' ? 'video/mp4' : 'image/png';
      const file = await blobUrlToFile(blobUrl, fileName, mimeType);

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `Homenagem Ópera Formação - ${cidadeNome}`,
          text: caption,
          files: [file],
        });
        return {
          success: true,
          method: 'native_instagram',
          message: 'Selecione o Instagram para publicar no Feed ou Stories! A legenda foi copiada.',
        };
      }
    } catch (err: unknown) {
      const error = err as Error;
      if (error.name === 'AbortError') {
        return { success: false, method: 'native_instagram', message: 'Cancelado pelo usuário' };
      }
      console.warn('Instagram native share fallback:', err);
    }
  }

  // 2. Desktop Fallback: Download file automatically and open Instagram Create
  saveToDeviceGallery(blobUrl, fileName);
  window.open('https://www.instagram.com/', '_blank', 'noopener,noreferrer');

  return {
    success: true,
    method: 'instagram_web',
    message: 'Foto baixada e legenda copiada! Abra o Instagram e crie a publicação com a foto.',
  };
}

/**
 * Direct Telegram Share
 */
export function openTelegramShare(caption: string, url?: string): void {
  const targetUrl = url || window.location.href;
  const telegramUrl = `https://t.me/share/url?url=${encodeURIComponent(targetUrl)}&text=${encodeURIComponent(caption)}`;
  window.open(telegramUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Direct Facebook Share
 */
export function openFacebookShare(url?: string, quote?: string): void {
  const targetUrl = url || window.location.href;
  const fbUrl = `https://www.facebook.com/sharer/sharer.php?u=${encodeURIComponent(targetUrl)}${
    quote ? `&quote=${encodeURIComponent(quote)}` : ''
  }`;
  window.open(fbUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Direct LinkedIn Share
 */
export function openLinkedInShare(url?: string): void {
  const targetUrl = url || window.location.href;
  const linkedinUrl = `https://www.linkedin.com/sharing/share-offsite/?url=${encodeURIComponent(targetUrl)}`;
  window.open(linkedinUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Direct X (Twitter) Share
 */
export function openXShare(caption: string, url?: string): void {
  const targetUrl = url || window.location.href;
  const xUrl = `https://twitter.com/intent/tweet?text=${encodeURIComponent(caption)}&url=${encodeURIComponent(targetUrl)}`;
  window.open(xUrl, '_blank', 'noopener,noreferrer');
}

/**
 * Copy image directly to user's system clipboard (PNG)
 */
export async function copyImageToClipboard(blobUrl: string): Promise<boolean> {
  if (!navigator.clipboard || !window.ClipboardItem) {
    return false;
  }

  try {
    const res = await fetch(blobUrl);
    const blob = await res.blob();
    
    // Ensure it's image/png for clipboard API
    let pngBlob = blob;
    if (blob.type !== 'image/png') {
      const img = new Image();
      img.src = blobUrl;
      await new Promise((resolve) => { img.onload = resolve; });
      const canvas = document.createElement('canvas');
      canvas.width = img.naturalWidth || 1080;
      canvas.height = img.naturalHeight || 1350;
      const ctx = canvas.getContext('2d')!;
      ctx.drawImage(img, 0, 0);
      pngBlob = await new Promise<Blob>((resolve) => canvas.toBlob((b) => resolve(b!), 'image/png'));
    }

    await navigator.clipboard.write([
      new ClipboardItem({
        'image/png': pngBlob,
      }),
    ]);
    return true;
  } catch (err) {
    console.warn('Clipboard image copy error:', err);
    return false;
  }
}

/**
 * Copy text string to user's clipboard
 */
export async function copyTextToClipboard(text: string): Promise<boolean> {
  if (!navigator.clipboard) return false;
  try {
    await navigator.clipboard.writeText(text);
    return true;
  } catch (err) {
    console.warn('Clipboard text copy error:', err);
    return false;
  }
}
