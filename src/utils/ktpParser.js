/**
 * Robust Indonesian KTP OCR Text Parser
 * Extracts 16 key fields using multi-pass regex, line analysis, and character repair.
 */

export function parseKtpText(ocrText, lineData = []) {
  if (!ocrText) return createEmptyKtpData();

  const lines = ocrText
    .split('\n')
    .map(l => l.trim())
    .filter(l => l.length > 0);

  const fullTextUpper = ocrText.toUpperCase();
  const result = createEmptyKtpData();
  const confidenceMap = {};

  // 1. NIK Extraction (16 Digits)
  const nikRes = extractNik(fullTextUpper, lines);
  result.nik = nikRes.value;
  confidenceMap.nik = nikRes.confidence;

  // 2. Provinsi & Kabupaten/Kota Extraction
  const provRes = extractProvinsi(lines, fullTextUpper);
  result.provinsi = provRes.value;
  confidenceMap.provinsi = provRes.confidence;

  const kabRes = extractKabupaten(lines, fullTextUpper);
  result.kabupaten = kabRes.value;
  confidenceMap.kabupaten = kabRes.confidence;

  // 3. Nama
  const namaRes = extractField(lines, fullTextUpper, ['NAMA'], ['TEMPAT', 'ALAMAT', 'JENIS', 'NIK', 'PROVINSI', 'KABUPATEN']);
  result.nama = namaRes.value;
  confidenceMap.nama = namaRes.confidence;

  // 4. Tempat & Tanggal Lahir
  const ttlRes = extractTtl(lines, fullTextUpper);
  result.tempatLahir = ttlRes.tempatLahir;
  result.tanggalLahir = ttlRes.tanggalLahir;
  confidenceMap.tempatLahir = ttlRes.confidence;
  confidenceMap.tanggalLahir = ttlRes.confidence;

  // 5. Jenis Kelamin & Golongan Darah
  const jkRes = extractJenisKelamin(fullTextUpper);
  result.jenisKelamin = jkRes.value;
  confidenceMap.jenisKelamin = jkRes.confidence;

  const golRes = extractGolDarah(fullTextUpper);
  result.golonganDarah = golRes.value;
  confidenceMap.golonganDarah = golRes.confidence;

  // 6. Alamat, RT/RW, Kel/Desa, Kecamatan
  const alamatRes = extractField(lines, fullTextUpper, ['ALAMAT'], ['RT', 'RW', 'KEL', 'DESA', 'KECAMATAN']);
  result.alamat = alamatRes.value;
  confidenceMap.alamat = alamatRes.confidence;

  const rtrwRes = extractRtRw(lines, fullTextUpper);
  result.rtRw = rtrwRes.value;
  confidenceMap.rtRw = rtrwRes.confidence;

  const kelRes = extractField(lines, fullTextUpper, ['KEL', 'DESA', 'KELURAHAN'], ['KECAMATAN', 'AGAMA']);
  result.kelurahan = kelRes.value;
  confidenceMap.kelurahan = kelRes.confidence;

  const kecRes = extractField(lines, fullTextUpper, ['KECAMATAN', 'KEC'], ['AGAMA', 'STATUS']);
  result.kecamatan = kecRes.value;
  confidenceMap.kecamatan = kecRes.confidence;

  // 7. Agama
  const agamaRes = extractAgama(fullTextUpper);
  result.agama = agamaRes.value;
  confidenceMap.agama = agamaRes.confidence;

  // 8. Status Perkawinan
  const statusRes = extractStatusPerkawinan(fullTextUpper);
  result.statusPerkawinan = statusRes.value;
  confidenceMap.statusPerkawinan = statusRes.confidence;

  // 9. Pekerjaan
  const pekerjaanRes = extractField(lines, fullTextUpper, ['PEKERJAAN'], ['KEWARGANEGARAAN', 'BERLAKU']);
  result.pekerjaan = pekerjaanRes.value;
  confidenceMap.pekerjaan = pekerjaanRes.confidence;

  // 10. Kewarganegaraan
  const kewarganegaraanRes = extractKewarganegaraan(fullTextUpper);
  result.kewarganegaraan = kewarganegaraanRes.value;
  confidenceMap.kewarganegaraan = kewarganegaraanRes.confidence;

  // 11. Berlaku Hingga
  const berlakuRes = extractBerlakuHingga(fullTextUpper);
  result.berlakuHingga = berlakuRes.value;
  confidenceMap.berlakuHingga = berlakuRes.confidence;

  return {
    data: result,
    confidence: confidenceMap,
    rawText: ocrText
  };
}

function createEmptyKtpData() {
  return {
    nik: '',
    nama: '',
    tempatLahir: '',
    tanggalLahir: '',
    jenisKelamin: '',
    golonganDarah: '',
    alamat: '',
    rtRw: '',
    kelurahan: '',
    kecamatan: '',
    agama: '',
    statusPerkawinan: '',
    pekerjaan: '',
    kewarganegaraan: 'WNI',
    berlakuHingga: 'SEUMUR HIDUP',
    provinsi: '',
    kabupaten: ''
  };
}

/** 1. NIK Extraction (16 Digits) */
function extractNik(fullText, lines) {
  // Method A: Look for exact 16 digits in full text
  const match16 = fullText.match(/\b\d{16}\b/);
  if (match16) {
    return { value: match16[0], confidence: 95 };
  }

  // Method B: Look for lines containing "NIK" or digit-like clusters
  for (let line of lines) {
    const upper = line.toUpperCase();
    if (upper.includes('NIK') || upper.match(/[0-9IOLLQDBZUSEGTBP]{14,18}/i)) {
      let cleaned = upper
        .replace(/NIK/gi, '')
        .replace(/[:=;\-\s]/g, '');

      cleaned = repairOcrDigits(cleaned);

      const m = cleaned.match(/\d{16}/);
      if (m) {
        return { value: m[0], confidence: 90 };
      }

      const onlyDigits = cleaned.replace(/\D/g, '');
      if (onlyDigits.length === 16) {
        return { value: onlyDigits, confidence: 85 };
      }
    }
  }

  // Method C: Fallback search for any 16-digit string anywhere in text after OCR character repair
  const repairedFullText = repairOcrDigits(fullText.replace(/[:=;\-\s]/g, ''));
  const mFallback = repairedFullText.match(/\d{16}/);
  if (mFallback) {
    return { value: mFallback[0], confidence: 75 };
  }

  return { value: '', confidence: 0 };
}

/** Helper: Repair OCR misread digits */
function repairOcrDigits(str) {
  return str
    .replace(/[O|o|Q|D|U]/g, '0')
    .replace(/[I|i|l|L|\||!]/g, '1')
    .replace(/[Z|z]/g, '2')
    .replace(/[E|e]/g, '3')
    .replace(/[A|a]/g, '4')
    .replace(/[S|s]/g, '5')
    .replace(/[G|g]/g, '6')
    .replace(/[T|t]/g, '7')
    .replace(/[B|b]/g, '8')
    .replace(/[P|p]/g, '9');
}

/** 2. Provinsi */
function extractProvinsi(lines, fullText) {
  for (let line of lines) {
    const upper = line.toUpperCase().trim();
    if (upper.includes('PROVINSI')) {
      const cleaned = upper.replace(/PROVINSI/g, '').replace(/[:=;\-]/g, '').trim();
      return { value: `PROVINSI ${cleaned}`.trim(), confidence: 90 };
    }
  }
  const match = fullText.match(/PROVINSI\s+([A-Z\s]+)/);
  if (match) {
    return { value: `PROVINSI ${match[1].trim()}`, confidence: 80 };
  }
  return { value: '', confidence: 0 };
}

/** 3. Kabupaten / Kota */
function extractKabupaten(lines, fullText) {
  for (let line of lines) {
    const upper = line.toUpperCase().trim();
    if (upper.includes('KABUPATEN') || upper.includes('KOTA')) {
      const cleaned = upper.replace(/[:=;\-]/g, '').trim();
      return { value: cleaned, confidence: 90 };
    }
  }
  const match = fullText.match(/(KABUPATEN|KOTA)\s+([A-Z\s]+)/);
  if (match) {
    return { value: `${match[1]} ${match[2].trim()}`, confidence: 80 };
  }
  return { value: '', confidence: 0 };
}

/** Generic Field Extractor after Label */
function extractField(lines, fullText, labelKeywords, stopKeywords = []) {
  for (let i = 0; i < lines.length; i++) {
    const lineUpper = lines[i].toUpperCase();
    for (let kw of labelKeywords) {
      if (lineUpper.includes(kw)) {
        let val = lineUpper.substring(lineUpper.indexOf(kw) + kw.length);
        val = val.replace(/^[:=;\-\s]+/, '').trim();

        for (let stop of stopKeywords) {
          if (val.includes(stop)) {
            val = val.substring(0, val.indexOf(stop)).trim();
          }
        }

        if (!val && i + 1 < lines.length) {
          val = lines[i + 1].trim();
        }

        if (val) {
          return { value: cleanText(val), confidence: 85 };
        }
      }
    }
  }
  return { value: '', confidence: 0 };
}

/** Tempat & Tanggal Lahir */
function extractTtl(lines, fullText) {
  for (let line of lines) {
    const upper = line.toUpperCase();
    if (upper.includes('TEMPAT') || upper.includes('TGL') || upper.includes('LAHIR')) {
      let val = upper
        .replace(/TEMPAT\/TGL LAHIR/g, '')
        .replace(/TEMPAT\/TANGGAL LAHIR/g, '')
        .replace(/TEMPAT/g, '')
        .replace(/TGL LAHIR/g, '')
        .replace(/^[:=;\-\s]+/, '')
        .trim();

      const dateMatch = val.match(/(\d{2})[\/\-\.\s](\d{2})[\/\-\.\s](\d{4})/);
      let tgl = '';
      let tempat = val;

      if (dateMatch) {
        tgl = `${dateMatch[3]}-${dateMatch[2]}-${dateMatch[1]}`; // YYYY-MM-DD
        tempat = val.substring(0, dateMatch.index).replace(/[,:\-\s]+$/, '').trim();
      }

      return {
        tempatLahir: cleanText(tempat),
        tanggalLahir: tgl,
        confidence: tgl ? 90 : 65
      };
    }
  }
  return { tempatLahir: '', tanggalLahir: '', confidence: 0 };
}

/** Jenis Kelamin */
function extractJenisKelamin(fullText) {
  if (fullText.includes('LAKI-LAKI') || fullText.includes('LAKI LAKI') || fullText.includes('LAKI')) {
    return { value: 'LAKI-LAKI', confidence: 95 };
  }
  if (fullText.includes('PEREMPUAN') || fullText.includes('PEREMPU')) {
    return { value: 'PEREMPUAN', confidence: 95 };
  }
  return { value: '', confidence: 0 };
}

/** Golongan Darah */
function extractGolDarah(fullText) {
  if (fullText.includes('AB')) return { value: 'AB', confidence: 90 };
  if (fullText.includes('GOL. DARAH : A') || fullText.includes('DARAH A')) return { value: 'A', confidence: 85 };
  if (fullText.includes('GOL. DARAH : B') || fullText.includes('DARAH B')) return { value: 'B', confidence: 85 };
  if (fullText.includes('GOL. DARAH : O') || fullText.includes('DARAH O')) return { value: 'O', confidence: 85 };
  return { value: '-', confidence: 50 };
}

/** RT / RW */
function extractRtRw(lines, fullText) {
  for (let line of lines) {
    const match = line.match(/(\d{2,3})\s*[\/\\:\-]\s*(\d{2,3})/);
    if (match) {
      const rt = match[1].padStart(3, '0');
      const rw = match[2].padStart(3, '0');
      return { value: `${rt}/${rw}`, confidence: 90 };
    }
  }
  const matchFull = fullText.match(/RT\s*[\/\\:\-]?\s*RW\s*[:=;\-]?\s*(\d{2,3})\s*[\/\\:\-]\s*(\d{2,3})/i);
  if (matchFull) {
    return { value: `${matchFull[1].padStart(3, '0')}/${matchFull[2].padStart(3, '0')}`, confidence: 85 };
  }
  return { value: '', confidence: 0 };
}

/** Agama */
function extractAgama(fullText) {
  const list = ['ISLAM', 'KRISTEN', 'KATHOLIK', 'KATOLIK', 'BUDDHA', 'HINDU', 'KHONGHUCU'];
  for (let a of list) {
    if (fullText.includes(a)) {
      return { value: a === 'KATOLIK' ? 'KATHOLIK' : a, confidence: 92 };
    }
  }
  return { value: '', confidence: 0 };
}

/** Status Perkawinan */
function extractStatusPerkawinan(fullText) {
  if (fullText.includes('BELUM KAWIN')) return { value: 'BELUM KAWIN', confidence: 95 };
  if (fullText.includes('CERAI HIDUP')) return { value: 'CERAI HIDUP', confidence: 95 };
  if (fullText.includes('CERAI MATI')) return { value: 'CERAI MATI', confidence: 95 };
  if (fullText.includes('KAWIN')) return { value: 'KAWIN', confidence: 90 };
  return { value: '', confidence: 0 };
}

/** Kewarganegaraan */
function extractKewarganegaraan(fullText) {
  if (fullText.includes('WNA')) return { value: 'WNA', confidence: 95 };
  return { value: 'WNI', confidence: 85 };
}

/** Berlaku Hingga */
function extractBerlakuHingga(fullText) {
  if (fullText.includes('SEUMUR') || fullText.includes('HINGGA SEUMUR')) return { value: 'SEUMUR HIDUP', confidence: 95 };
  const dateMatch = fullText.match(/BERLAKU\s*HINGGA\s*[:=;\-]?\s*(\d{2}[\/\-\.]\d{2}[\/\-\.]\d{4})/i);
  if (dateMatch) {
    return { value: dateMatch[1], confidence: 90 };
  }
  return { value: 'SEUMUR HIDUP', confidence: 75 };
}

/** Helper: Clean noisy characters */
function cleanText(str) {
  if (!str) return '';
  return str
    .replace(/^[:=;\-\s]+/, '')
    .replace(/[^A-Z0-9\s,\.\-\/]/gi, '')
    .trim();
}

/**
 * Maps raw extracted KTP OCR data into Registration Form fields.
 * Follows exact naming, splitting, default fallback rules from user request.
 */
export function mapOcrToRegistrationForm(extractedData = {}) {
  const rawNama = (extractedData.nama || '').trim();
  const nameParts = rawNama ? rawNama.split(/\s+/) : [];

  let namaDepan = '';
  let namaBelakang = '';

  if (nameParts.length === 1) {
    namaDepan = nameParts[0];
    namaBelakang = '';
  } else if (nameParts.length === 2) {
    namaDepan = nameParts[0];
    namaBelakang = nameParts[1];
  } else if (nameParts.length > 2) {
    namaDepan = nameParts[0];
    namaBelakang = nameParts.slice(1).join(' ');
  }

  // Kota: remove KABUPATEN or KOTA prefix if present
  let rawKab = (extractedData.kabupaten || '').trim();
  let kota = rawKab.replace(/^(KABUPATEN|KOTA)\s+/i, '').trim();

  // Provinsi: remove PROVINSI prefix if present
  let rawProv = (extractedData.provinsi || '').trim();
  let provinsi = rawProv.replace(/^PROVINSI\s+/i, '').trim();

  // Jenis Kelamin formatting: "Laki-laki" / "Perempuan"
  let jenisKelamin = extractedData.jenisKelamin || '';
  if (jenisKelamin.toUpperCase() === 'LAKI-LAKI') jenisKelamin = 'Laki-laki';
  else if (jenisKelamin.toUpperCase() === 'PEREMPUAN') jenisKelamin = 'Perempuan';

  return {
    // Gambar 1 Fields
    namaDepan: extractedData.namaDepan ?? namaDepan,
    namaBelakang: extractedData.namaBelakang ?? namaBelakang,
    email: extractedData.email || 'danizsheila@gmail.com',
    noHp: extractedData.noHp || '',
    tanggalLahir: extractedData.tanggalLahir || '',
    jenisKelamin: jenisKelamin || 'Laki-laki',
    golonganDarah: extractedData.golonganDarah || '-',
    rhesus: extractedData.rhesus || '',
    jenisIdentitas: extractedData.jenisIdentitas || 'KTP',
    nomorIdentitas: extractedData.nomorIdentitas || extractedData.nik || '',
    tahuAcaraDariMana: extractedData.tahuAcaraDariMana || 'Komunitas Gereja',
    ukuranJersey: extractedData.ukuranJersey || 'L',
    namaBib: extractedData.namaBib || 'DM GR.',

    // Gambar 2 Fields
    alamat: extractedData.alamat || '',
    kota: extractedData.kota ?? kota,
    provinsi: extractedData.provinsi ? extractedData.provinsi.replace(/^PROVINSI\s+/i, '').trim() : provinsi,
    kodePos: extractedData.kodePos || '53144',
    kewarganegaraan: extractedData.kewarganegaraan || 'ID',

    // Gambar 3 Fields
    namaKontakDarurat: extractedData.namaKontakDarurat || 'Nama Pak Candra',
    noHpKontakDarurat: extractedData.noHpKontakDarurat || '081575384577',
    hubunganKontakDarurat: extractedData.hubunganKontakDarurat || 'Teman',
    kondisiMedis: extractedData.kondisiMedis || '',

    // Original OCR raw fields kept for reference
    nik: extractedData.nik || '',
    nama: rawNama,
    tempatLahir: extractedData.tempatLahir || '',
    rtRw: extractedData.rtRw || '',
    kelurahan: extractedData.kelurahan || '',
    kecamatan: extractedData.kecamatan || '',
    agama: extractedData.agama || '',
    statusPerkawinan: extractedData.statusPerkawinan || '',
    pekerjaan: extractedData.pekerjaan || '',
    berlakuHingga: extractedData.berlakuHingga || 'SEUMUR HIDUP'
  };
}

