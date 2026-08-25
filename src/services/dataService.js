import db from './db';
import * as XLSX from 'xlsx';

export const dataService = {
  // Get all KTP records sorted by newest first
  async getAllRecords() {
    return await db.ktp_records.orderBy('createdAt').reverse().toArray();
  },

  // Get single record by ID
  async getRecordById(id) {
    return await db.ktp_records.get(Number(id));
  },

  // Save new record with image Blob
  async saveRecord(recordData, imageBlob) {
    const now = new Date().toISOString();
    const newRecord = {
      ...recordData,
      imageBlob: imageBlob || null,
      createdAt: now,
      updatedAt: now
    };
    const id = await db.ktp_records.add(newRecord);
    return { ...newRecord, id };
  },

  // Update existing record
  async updateRecord(id, updatedFields) {
    const now = new Date().toISOString();
    await db.ktp_records.update(Number(id), {
      ...updatedFields,
      updatedAt: now
    });
    return await this.getRecordById(id);
  },

  // Delete record by ID
  async deleteRecord(id) {
    await db.ktp_records.delete(Number(id));
    return true;
  },

  // Delete all records
  async clearAllRecords() {
    await db.ktp_records.clear();
    return true;
  },

  // Search records by NIK or Nama
  async searchRecords(query) {
    if (!query || query.trim() === '') {
      return await this.getAllRecords();
    }
    const q = query.toLowerCase().trim();
    return await db.ktp_records
      .filter(record => 
        (record.nik && record.nik.toLowerCase().includes(q)) ||
        (record.nomorIdentitas && record.nomorIdentitas.toLowerCase().includes(q)) ||
        (record.nama && record.nama.toLowerCase().includes(q)) ||
        (record.namaDepan && record.namaDepan.toLowerCase().includes(q)) ||
        (record.namaBelakang && record.namaBelakang.toLowerCase().includes(q)) ||
        (record.provinsi && record.provinsi.toLowerCase().includes(q)) ||
        (record.kota && record.kota.toLowerCase().includes(q)) ||
        (record.kabupaten && record.kabupaten.toLowerCase().includes(q))
      )
      .reverse()
      .toArray();
  },

  // Export records to Excel format
  async exportToExcel(recordsToExport = null) {
    const records = recordsToExport || await this.getAllRecords();
    
    // Map records for clean Excel structure (exclude raw blob)
    const exportData = records.map(r => ({
      'Nomor Identitas (NIK)': r.nomorIdentitas || r.nik || '',
      'Nama Depan': r.namaDepan || '',
      'Nama Belakang': r.namaBelakang || '',
      'Nama Lengkap': r.nama || `${r.namaDepan || ''} ${r.namaBelakang || ''}`.trim(),
      'Email': r.email || '',
      'No. HP': r.noHp || '',
      'Tanggal Lahir': r.tanggalLahir || '',
      'Jenis Kelamin': r.jenisKelamin || '',
      'Golongan Darah': r.golonganDarah || '',
      'Rhesus': r.rhesus || '',
      'Jenis Identitas': r.jenisIdentitas || 'KTP',
      'Tahu Acara Dari Mana': r.tahuAcaraDariMana || '',
      'Ukuran Jersey': r.ukuranJersey || '',
      'Nama BIB': r.namaBib || '',
      'Alamat': r.alamat || '',
      'Kota': r.kota || r.kabupaten || '',
      'Provinsi': r.provinsi || '',
      'Kode Pos': r.kodePos || '',
      'Kewarganegaraan (ISO 2)': r.kewarganegaraan || 'ID',
      'Nama Kontak Darurat': r.namaKontakDarurat || '',
      'No. HP Kontak Darurat': r.noHpKontakDarurat || '',
      'Hubungan Kontak Darurat': r.hubunganKontakDarurat || '',
      'Kondisi Medis': r.kondisiMedis || '',
      'Waktu Input': r.createdAt ? new Date(r.createdAt).toLocaleString('id-ID') : ''
    }));

    const worksheet = XLSX.utils.json_to_sheet(exportData);
    
    // Auto-fit column widths
    const colWidths = Object.keys(exportData[0] || {}).map(key => ({
      wch: Math.max(key.length + 4, 15)
    }));
    worksheet['!cols'] = colWidths;

    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Pendaftaran Lari');
    
    const timestamp = new Date().toISOString().slice(0, 10);
    XLSX.writeFile(workbook, `Pendaftaran_Lari_${timestamp}.xlsx`);
  },

  // Export full database backup (including Base64 images) to JSON
  async exportToJSON() {
    const records = await this.getAllRecords();
    
    // Convert blobs to base64 strings for JSON portability
    const jsonRecords = await Promise.all(records.map(async r => {
      let imageBase64 = null;
      if (r.imageBlob) {
        imageBase64 = await blobToBase64(r.imageBlob);
      }
      const { imageBlob, ...rest } = r;
      return {
        ...rest,
        imageBase64
      };
    }));

    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(jsonRecords, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    const timestamp = new Date().toISOString().slice(0, 10);
    downloadAnchor.setAttribute("download", `Backup_KTP_Database_${timestamp}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  },

  // Export a single record or current form data to JSON file
  exportSingleToJSON(recordData, filename = null) {
    const { imageBlob, ...exportObject } = recordData || {};
    const dataStr = "data:text/json;charset=utf-8," + encodeURIComponent(JSON.stringify(exportObject, null, 2));
    const downloadAnchor = document.createElement('a');
    downloadAnchor.setAttribute("href", dataStr);
    const name = filename || `KTP_Data_${exportObject.nik || 'Extract'}`;
    downloadAnchor.setAttribute("download", `${name}.json`);
    document.body.appendChild(downloadAnchor);
    downloadAnchor.click();
    downloadAnchor.remove();
  },

  // Import backup JSON into IndexedDB
  async importFromJSON(jsonData) {
    try {
      const records = JSON.parse(jsonData);
      if (!Array.isArray(records)) {
        throw new Error('Format JSON tidak valid. Harus berupa array record.');
      }

      let count = 0;
      for (const item of records) {
        let imageBlob = null;
        if (item.imageBase64) {
          imageBlob = base64ToBlob(item.imageBase64);
        }

        const { id, imageBase64, ...recordData } = item;
        await this.saveRecord(recordData, imageBlob);
        count++;
      }

      return { success: true, count };
    } catch (err) {
      console.error('Failed to import JSON:', err);
      return { success: false, error: err.message };
    }
  }
};

// Helper: Convert Blob to Base64
function blobToBase64(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => resolve(reader.result);
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
}

// Helper: Convert Base64 to Blob
function base64ToBlob(base64Str) {
  const arr = base64Str.split(',');
  const mime = arr[0].match(/:(.*?);/)[1];
  const bstr = atob(arr[1]);
  let n = bstr.length;
  const u8arr = new Uint8Array(n);
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n);
  }
  return new Blob([u8arr], { type: mime });
}

export default dataService;
