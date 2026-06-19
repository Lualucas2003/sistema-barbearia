/**
 * Lê um arquivo de imagem, redimensiona (mantendo proporção) até `maxSize`px
 * e devolve um data URL (base64) leve para guardar no store / banco.
 * Mantém a logo pequena evita estourar a cota do localStorage.
 */
export function fileToResizedDataUrl(file: File, maxSize = 256, quality = 0.85): Promise<string> {
  return new Promise((resolve, reject) => {
    if (!file.type.startsWith('image/')) {
      reject(new Error('O arquivo selecionado não é uma imagem.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Não foi possível carregar a imagem.'));
      img.onload = () => {
        const scale = Math.min(1, maxSize / Math.max(img.width, img.height));
        const w = Math.round(img.width * scale);
        const h = Math.round(img.height * scale);

        const canvas = document.createElement('canvas');
        canvas.width = w;
        canvas.height = h;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          reject(new Error('Canvas indisponível neste navegador.'));
          return;
        }
        ctx.drawImage(img, 0, 0, w, h);

        // PNG preserva transparência (comum em logos); JPEG para fotos.
        const isPng = file.type === 'image/png';
        resolve(canvas.toDataURL(isPng ? 'image/png' : 'image/jpeg', quality));
      };
      img.src = reader.result as string;
    };
    reader.readAsDataURL(file);
  });
}

/** Lê um arquivo (PDF/imagem) como data URL, com limite de tamanho. */
export function fileToDataUrl(file: File, maxBytes = 2_000_000): Promise<string> {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(new Error('Arquivo muito grande (máx 2 MB).'));
      return;
    }
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Falha ao ler o arquivo.'));
    reader.onload = () => resolve(reader.result as string);
    reader.readAsDataURL(file);
  });
}

/** Comprovante: imagem é redimensionada; PDF é guardado como está. */
export function fileToReceipt(file: File): Promise<string> {
  return file.type.startsWith('image/') ? fileToResizedDataUrl(file, 1000, 0.8) : fileToDataUrl(file);
}
