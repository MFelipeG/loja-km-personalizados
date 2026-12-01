/**
 * Compresses an image File into a lightweight base64 Data URL (JPEG)
 * so review & packaging images persist safely inside the database without
 * breaking on ephemeral server restarts.
 */
export function compressImageToDataUrl(file, maxDimension = 1000, quality = 0.84) {
  return new Promise((resolve, reject) => {
    if (!file) {
      reject(new Error('Nenhum ficheiro selecionado.'));
      return;
    }

    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Erro ao ler imagem.'));
    reader.onload = (event) => {
      const img = new Image();
      img.onerror = () => {
        // Fallback to raw data URL if Image fails to decode
        resolve(event.target.result);
      };
      img.onload = () => {
        let width = img.naturalWidth || img.width;
        let height = img.naturalHeight || img.height;

        if (width > maxDimension || height > maxDimension) {
          if (width >= height) {
            height = Math.round((height * maxDimension) / width);
            width = maxDimension;
          } else {
            width = Math.round((width * maxDimension) / height);
            height = maxDimension;
          }
        }

        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx.fillStyle = '#FFFFFF';
        ctx.fillRect(0, 0, width, height);
        ctx.drawImage(img, 0, 0, width, height);

        const dataUrl = canvas.toDataURL('image/jpeg', quality);
        resolve(dataUrl);
      };
      img.src = event.target.result;
    };
    reader.readAsDataURL(file);
  });
}
