import { createWorker } from 'tesseract.js';
import { parseKtpText } from '../utils/ktpParser';
import { preprocessImage } from '../utils/imagePreprocessing';

// Default SumoPod AI configuration provided by user
const DEFAULT_AI_CONFIG = {
  baseURL: 'https://ai.sumopod.com/v1',
  apiKey: 'sk-rg5cqIjvjiReGh2tGBof6Q',
  model: 'gpt-5-mini'
};

// Helper: Convert Blob or File to Base64 Data URL
const blobToDataUrl = (blob) => {
  return new Promise((resolve, reject) => {
    if (typeof blob === 'string') return resolve(blob);
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

export const ocrService = {
  getConfig() {
    const saved = localStorage.getItem('sumopod_ai_config');
    if (saved) {
      try { return { ...DEFAULT_AI_CONFIG, ...JSON.parse(saved) }; } catch {}
    }
    return DEFAULT_AI_CONFIG;
  },

  saveConfig(newConfig) {
    localStorage.setItem('sumopod_ai_config', JSON.stringify(newConfig));
  },

  /**
   * Process KTP Image using SumoPod AI Vision (Model: gpt-5-mini)
   */
  async processKtpWithAi(imageSource, onProgress = () => {}, customConfig = null) {
    const config = customConfig || this.getConfig();
    
    try {
      onProgress({ status: 'Menyiapkan & Mengoptimalkan Gambar KTP...', progress: 15 });
      const preprocessed = await preprocessImage(imageSource, {
        targetWidth: 1600,
        contrastBoost: 1.2,
        brightness: 0
      });

      const base64DataUrl = preprocessed.dataUrl || await blobToDataUrl(imageSource);

      onProgress({ status: `Menghubungkan ke SumoPod AI (${config.model})...`, progress: 35 });

      const prompt = `Anda adalah pakar OCR KTP (Kartu Tanda Penduduk) Indonesia kelas dunia.
Tugas Anda adalah membaca gambar KTP ini dan mengekstrak seluruh data ke dalam format JSON yang valid.

KEMBALIKAN HANYA OBJEK JSON MURNI TANPA DEKORASI MARKDOWN ATAPUN COMMENTARY TEKS LAINNYA.

Format JSON yang wajib diikuti:
{
  "provinsi": "PROVINSI ...",
  "kabupaten": "KABUPATEN / KOTA ...",
  "nik": "16 digit angka NIK tanpa spasi",
  "nama": "NAMA LENGKAP",
  "tempatLahir": "TEMPAT LAHIR",
  "tanggalLahir": "YYYY-MM-DD (contoh: 1995-08-17)",
  "jenisKelamin": "LAKI-LAKI atau PEREMPUAN",
  "golonganDarah": "A, B, AB, O, atau -",
  "alamat": "ALAMAT LENGKAP (JALAN/GANG/NO)",
  "rtRw": "XXX/XXX (contoh: 002/005)",
  "kelurahan": "KELURAHAN ATAU DESA",
  "kecamatan": "KECAMATAN",
  "agama": "ISLAM, KATHOLIK, KRISTEN, HINDU, BUDDHA, KHONGHUCU",
  "statusPerkawinan": "BELUM KAWIN, KAWIN, CERAI HIDUP, CERAI MATI",
  "pekerjaan": "PEKERJAAN",
  "kewarganegaraan": "WNI atau WNA",
  "berlakuHingga": "SEUMUR HIDUP atau YYYY-MM-DD"
}

Jika ada field yang tidak terbaca atau tidak ditemukan pada gambar KTP, beri nilai string kosong "".`;

      const endpoint = `${config.baseURL.replace(/\/$/, '')}/chat/completions`;
      
      onProgress({ status: `Mengekstrak visual KTP dengan model ${config.model}...`, progress: 55 });

      const response = await fetch(endpoint, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'Authorization': `Bearer ${config.apiKey}`
        },
        body: JSON.stringify({
          model: config.model,
          messages: [
            {
              role: 'user',
              content: [
                { type: 'text', text: prompt },
                {
                  type: 'image_url',
                  image_url: { url: base64DataUrl }
                }
              ]
            }
          ],
          max_tokens: 1500,
          temperature: 0.1
        })
      });

      if (!response.ok) {
        const errText = await response.text();
        throw new Error(`HTTP ${response.status}: ${errText}`);
      }

      onProgress({ status: 'Menganalisis hasil ekstraksi AI...', progress: 85 });
      const data = await response.json();
      let rawText = data.choices?.[0]?.message?.content || '';
      
      console.log('--- SUMOPOD AI GPT-5-MINI RESPONSE START ---');
      console.log(rawText);
      console.log('--- SUMOPOD AI GPT-5-MINI RESPONSE END ---');

      // Parse JSON from response
      let cleanJsonText = rawText.trim();
      if (cleanJsonText.startsWith('```json')) {
        cleanJsonText = cleanJsonText.replace(/^```json\s*/i, '').replace(/\s*```$/, '').trim();
      } else if (cleanJsonText.startsWith('```')) {
        cleanJsonText = cleanJsonText.replace(/^```\s*/, '').replace(/\s*```$/, '').trim();
      }

      let parsedData = {};
      try {
        parsedData = JSON.parse(cleanJsonText);
      } catch (jsonErr) {
        console.warn('Gagal parse JSON murni dari AI, mencoba regex parsing:', jsonErr);
        const jsonMatch = cleanJsonText.match(/\{[\s\S]*\}/);
        if (jsonMatch) {
          parsedData = JSON.parse(jsonMatch[0]);
        } else {
          throw new Error('Respon AI tidak berisi format JSON KTP yang valid.');
        }
      }

      // Standardize fields schema
      const extractedData = {
        nik: parsedData.nik || '',
        nama: parsedData.nama || '',
        tempatLahir: parsedData.tempatLahir || '',
        tanggalLahir: parsedData.tanggalLahir || '',
        jenisKelamin: parsedData.jenisKelamin || '',
        golonganDarah: parsedData.golonganDarah || '',
        alamat: parsedData.alamat || '',
        rtRw: parsedData.rtRw || '',
        kelurahan: parsedData.kelurahan || '',
        kecamatan: parsedData.kecamatan || '',
        agama: parsedData.agama || '',
        statusPerkawinan: parsedData.statusPerkawinan || '',
        pekerjaan: parsedData.pekerjaan || '',
        kewarganegaraan: parsedData.kewarganegaraan || 'WNI',
        berlakuHingga: parsedData.berlakuHingga || 'SEUMUR HIDUP',
        provinsi: parsedData.provinsi || '',
        kabupaten: parsedData.kabupaten || ''
      };

      // Build confidence map (AI vision confidence ~98% for detected fields)
      const confidence = {};
      Object.keys(extractedData).forEach(key => {
        confidence[key] = extractedData[key] ? 98 : 0;
      });

      onProgress({ status: 'Proses OCR AI Selesai!', progress: 100 });

      return {
        success: true,
        extractedData,
        confidence,
        rawText,
        engine: `SumoPod AI (${config.model})`,
        preprocessedDataUrl: preprocessed.dataUrl,
        preprocessedBlob: preprocessed.blob
      };
    } catch (err) {
      console.error('AI OCR Error:', err);
      return {
        success: false,
        error: err.message || 'Gagal memproses OCR via AI Vision.'
      };
    }
  },

  /**
   * Run Local Tesseract.js Engine (Fallback / Offline)
   */
  async processKtpLocal(imageSource, onProgress = () => {}) {
    let worker = null;

    try {
      onProgress({ status: 'Mengoptimalkan Kontras Gambar KTP...', progress: 15 });
      const preprocessed = await preprocessImage(imageSource, {
        targetWidth: 1600,
        contrastBoost: 1.35,
        brightness: 5
      });

      onProgress({ status: 'Memuat Engine OCR Lokal (Tesseract.js)...', progress: 30 });
      worker = await createWorker('ind+eng', 1, {
        logger: (m) => {
          if (m.status === 'recognizing text') {
            const pct = Math.round(35 + (m.progress || 0) * 55);
            onProgress({ status: `Mengenali Karakter Tesseract (${Math.round((m.progress || 0) * 100)}%)...`, progress: pct });
          }
        }
      });

      onProgress({ status: 'Mengekstrak karakter teks dari KTP...', progress: 40 });
      const ret = await worker.recognize(preprocessed.dataUrl);
      const rawText = ret.data.text;

      onProgress({ status: 'Menganalisis & Parsing Field KTP...', progress: 95 });
      const parsedResult = parseKtpText(rawText, ret.data.lines);

      onProgress({ status: 'Proses OCR Selesai!', progress: 100 });

      await worker.terminate();
      worker = null;

      return {
        success: true,
        extractedData: parsedResult.data,
        confidence: parsedResult.confidence,
        rawText,
        engine: 'Tesseract.js (Lokal)',
        preprocessedDataUrl: preprocessed.dataUrl,
        preprocessedBlob: preprocessed.blob
      };
    } catch (err) {
      console.error('Tesseract OCR Error:', err);
      if (worker) {
        try { await worker.terminate(); } catch {}
      }

      return {
        success: false,
        error: err.message || 'Gagal memproses OCR Tesseract.js.'
      };
    }
  },

  /**
   * Main Process Function (Uses GPT-5-Mini AI by default, falls back to Tesseract)
   */
  async processKtpImage(imageSource, onProgress = () => {}, engineMode = 'ai') {
    if (engineMode === 'ai' || engineMode === 'auto') {
      const aiResult = await this.processKtpWithAi(imageSource, onProgress);
      if (aiResult.success) {
        return aiResult;
      }
      console.warn('AI OCR gagal, beralih ke fallback Tesseract.js local engine...', aiResult.error);
      onProgress({ status: `AI gagal (${aiResult.error}), beralih ke OCR Lokal Tesseract.js...`, progress: 20 });
    }

    return await this.processKtpLocal(imageSource, onProgress);
  }
};

export default ocrService;
