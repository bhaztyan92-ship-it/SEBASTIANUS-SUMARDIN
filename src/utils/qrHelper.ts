import QRCode from 'qrcode';
import { SarprasItem } from '../types/sarpras';

export async function generateItemQrDataUrl(item: SarprasItem): Promise<string> {
  const payload = [
    `SIPRAS: ${item.school.namaSekolah || 'Sekolah'}`,
    `Kode/NUP: ${item.kodeBarang}`,
    `Barang: ${item.namaBarang}`,
    `Ruang: ${item.ruangan}`,
    `Jml: ${item.jumlah} ${item.satuan}`,
    `Kondisi: ${item.kondisi}`,
    `Thn: ${item.tahunPengadaan}`,
  ].join('\n');

  return QRCode.toDataURL(payload, {
    width: 180,
    margin: 1,
    color: {
      dark: '#0f2347',
      light: '#ffffff',
    },
  });
}

export function compressImageFile(file: File, maxDim = 640, quality = 0.78): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error('Gagal membaca file gambar'));
    reader.onload = () => {
      const img = new Image();
      img.onerror = () => reject(new Error('Format gambar tidak valid'));
      img.onload = () => {
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          if (width > height) {
            height = Math.round((height * maxDim) / width);
            width = maxDim;
          } else {
            width = Math.round((width * maxDim) / height);
            height = maxDim;
          }
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          resolve(String(reader.result));
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = String(reader.result);
    };
    reader.readAsDataURL(file);
  });
}
