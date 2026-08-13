import React, { useState } from 'react';
import { Save, RefreshCw, AlertTriangle, Check, Info, FileText, Download } from 'lucide-react';
import dataService from '../services/dataService';

export default function KtpForm({
  extractedData,
  confidenceMap = {},
  imagePreviewUrl,
  imageBlob,
  onSave,
  onReset
}) {
  const [formData, setFormData] = useState({ ...extractedData });
  const [isSaving, setIsSaving] = useState(false);
  const [nikError, setNikError] = useState('');

  // Handle field input change
  const handleChange = (field, value) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));

    if (field === 'nik') {
      const cleanNik = value.replace(/\D/g, '');
      if (cleanNik.length !== 16) {
        setNikError('NIK harus terdiri dari tepat 16 digit angka.');
      } else {
        setNikError('');
      }
    }
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate NIK
    const cleanNik = (formData.nik || '').replace(/\D/g, '');
    if (cleanNik.length !== 16) {
      setNikError('NIK harus 16 digit angka sebelum disimpan.');
      alert('Mohon periksa kembali NIK. NIK KTP Indonesia harus 16 digit angka.');
      return;
    }

    setIsSaving(true);
    try {
      await onSave({ ...formData, nik: cleanNik }, imageBlob);
    } catch (err) {
      alert('Gagal menyimpan data: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Render confidence score badge
  const renderConfidenceBadge = (field) => {
    const score = confidenceMap[field] || 0;
    let className = 'confidence-low';
    let label = 'Perlu Diperiksa';

    if (score >= 85) {
      className = 'confidence-high';
      label = 'Tinggi';
    } else if (score >= 60) {
      className = 'confidence-medium';
      label = 'Sedang';
    }

    return (
      <span className={`confidence-badge ${className}`}>
        {label} ({score}%)
      </span>
    );
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1100px', margin: '0 auto' }}>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px' }}>
        
        {/* Left Column: Image Preview & Actions */}
        <div style={{ gridColumn: 'span 5' }}>
          <div className="glass-card" style={{ padding: '20px', position: 'sticky', top: '90px' }}>
            <h3 style={{ fontSize: '1.1rem', fontWeight: 700, marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              <FileText size={18} color="#6366f1" /> Foto KTP Diproses
            </h3>

            {imagePreviewUrl ? (
              <div style={{
                borderRadius: 'var(--radius-sm)',
                overflow: 'hidden',
                border: '1px solid var(--border-color)',
                marginBottom: '16px',
                background: '#000000'
              }}>
                <img
                  src={imagePreviewUrl}
                  alt="KTP Captured"
                  style={{ width: '100%', height: 'auto', display: 'block', maxHeight: '280px', objectFit: 'contain' }}
                />
              </div>
            ) : (
              <div style={{ padding: '40px', textAlign: 'center', background: 'rgba(255,255,255,0.02)', borderRadius: 'var(--radius-sm)', marginBottom: '16px' }}>
                Tidak ada sampel foto KTP
              </div>
            )}

            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              <button
                type="submit"
                disabled={isSaving}
                className="btn btn-success btn-lg"
                style={{ width: '100%' }}
              >
                <Save size={20} />
                <span>{isSaving ? 'Menyimpan Data...' : 'Simpan ke Database Arsip'}</span>
              </button>

              <button
                type="button"
                onClick={() => dataService.exportSingleToJSON(formData, `KTP_${formData.nik || 'Export'}`)}
                className="btn btn-secondary"
                style={{ width: '100%', borderColor: 'rgba(99, 102, 241, 0.4)', color: '#818cf8' }}
              >
                <Download size={16} />
                <span>Unduh Hasil OCR (.JSON)</span>
              </button>

              <button
                type="button"
                onClick={onReset}
                className="btn btn-secondary"
                style={{ width: '100%' }}
              >
                <RefreshCw size={16} />
                <span>Pindai Ulang Dokumen</span>
              </button>
            </div>

            <div style={{
              marginTop: '16px',
              padding: '12px',
              borderRadius: 'var(--radius-sm)',
              background: 'rgba(99, 102, 241, 0.08)',
              border: '1px solid rgba(99, 102, 241, 0.2)',
              fontSize: '0.78rem',
              color: 'var(--text-secondary)'
            }}>
              <p style={{ fontWeight: 600, color: 'var(--accent-primary)', marginBottom: '4px', display: 'flex', alignItems: 'center', gap: '4px' }}>
                <Info size={14} /> Koreksi Hasil OCR
              </p>
              Tingkat akurasi Tesseract tergantung pada kejelasan foto. Harap periksa dan sesuaikan kembali field yang memiliki lencana "Perlu Diperiksa" atau NIK sebelum menyimpan.
            </div>
          </div>
        </div>

        {/* Right Column: Editable KTP Form Fields */}
        <div style={{ gridColumn: 'span 7' }}>
          <div className="glass-card" style={{ padding: '24px' }}>
            <div style={{ marginBottom: '20px', paddingBottom: '12px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Form Data Identitas KTP
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Hasil ekstraksi otomatis OCR Tesseract.js
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
              {/* NIK */}
              <div className="form-group">
                <label className="form-label">
                  <span>NIK (16 Digit)*</span>
                  {renderConfidenceBadge('nik')}
                </label>
                <input
                  type="text"
                  maxLength={16}
                  value={formData.nik || ''}
                  onChange={(e) => handleChange('nik', e.target.value)}
                  placeholder="3302xxxxxxxxxxxx"
                  className="form-control"
                  style={{
                    fontSize: '1.1rem',
                    fontWeight: 700,
                    letterSpacing: '1px',
                    borderColor: nikError ? 'var(--accent-danger)' : undefined
                  }}
                  required
                />
                {nikError && (
                  <span style={{ fontSize: '0.78rem', color: 'var(--accent-danger)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <AlertTriangle size={12} /> {nikError}
                  </span>
                )}
              </div>

              {/* Nama Lengkap */}
              <div className="form-group">
                <label className="form-label">
                  <span>Nama Lengkap*</span>
                  {renderConfidenceBadge('nama')}
                </label>
                <input
                  type="text"
                  value={formData.nama || ''}
                  onChange={(e) => handleChange('nama', e.target.value)}
                  placeholder="Nama sesuai KTP"
                  className="form-control"
                  required
                />
              </div>

              {/* Tempat & Tanggal Lahir */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">
                    <span>Tempat Lahir</span>
                    {renderConfidenceBadge('tempatLahir')}
                  </label>
                  <input
                    type="text"
                    value={formData.tempatLahir || ''}
                    onChange={(e) => handleChange('tempatLahir', e.target.value)}
                    placeholder="Kota Lahir"
                    className="form-control"
                  />
                </div>
                <div className="form-group">
                  <label className="form-label">
                    <span>Tanggal Lahir</span>
                    {renderConfidenceBadge('tanggalLahir')}
                  </label>
                  <input
                    type="date"
                    value={formData.tanggalLahir || ''}
                    onChange={(e) => handleChange('tanggalLahir', e.target.value)}
                    className="form-control"
                  />
                </div>
              </div>

              {/* Jenis Kelamin & Golongan Darah */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">
                    <span>Jenis Kelamin</span>
                    {renderConfidenceBadge('jenisKelamin')}
                  </label>
                  <select
                    value={formData.jenisKelamin || ''}
                    onChange={(e) => handleChange('jenisKelamin', e.target.value)}
                    className="form-control"
                  >
                    <option value="">-- Pilih --</option>
                    <option value="LAKI-LAKI">LAKI-LAKI</option>
                    <option value="PEREMPUAN">PEREMPUAN</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <span>Golongan Darah</span>
                    {renderConfidenceBadge('golonganDarah')}
                  </label>
                  <select
                    value={formData.golonganDarah || '-'}
                    onChange={(e) => handleChange('golonganDarah', e.target.value)}
                    className="form-control"
                  >
                    <option value="-">-</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="AB">AB</option>
                    <option value="O">O</option>
                  </select>
                </div>
              </div>

              {/* Alamat */}
              <div className="form-group">
                <label className="form-label">
                  <span>Alamat</span>
                  {renderConfidenceBadge('alamat')}
                </label>
                <input
                  type="text"
                  value={formData.alamat || ''}
                  onChange={(e) => handleChange('alamat', e.target.value)}
                  placeholder="Jalan / Dusun / No. Rumah"
                  className="form-control"
                />
              </div>

              {/* RT/RW & Kel/Desa & Kecamatan */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1.5fr 1.5fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">RT/RW</label>
                  <input
                    type="text"
                    value={formData.rtRw || ''}
                    onChange={(e) => handleChange('rtRw', e.target.value)}
                    placeholder="001/002"
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Kel/Desa</label>
                  <input
                    type="text"
                    value={formData.kelurahan || ''}
                    onChange={(e) => handleChange('kelurahan', e.target.value)}
                    placeholder="Kelurahan / Desa"
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Kecamatan</label>
                  <input
                    type="text"
                    value={formData.kecamatan || ''}
                    onChange={(e) => handleChange('kecamatan', e.target.value)}
                    placeholder="Kecamatan"
                    className="form-control"
                  />
                </div>
              </div>

              {/* Agama & Status Perkawinan */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Agama</label>
                  <select
                    value={formData.agama || ''}
                    onChange={(e) => handleChange('agama', e.target.value)}
                    className="form-control"
                  >
                    <option value="">-- Pilih --</option>
                    <option value="ISLAM">ISLAM</option>
                    <option value="KRISTEN">KRISTEN</option>
                    <option value="KATHOLIK">KATHOLIK</option>
                    <option value="HINDU">HINDU</option>
                    <option value="BUDDHA">BUDDHA</option>
                    <option value="KHONGHUCU">KHONGHUCU</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Status Perkawinan</label>
                  <select
                    value={formData.statusPerkawinan || ''}
                    onChange={(e) => handleChange('statusPerkawinan', e.target.value)}
                    className="form-control"
                  >
                    <option value="">-- Pilih --</option>
                    <option value="BELUM KAWIN">BELUM KAWIN</option>
                    <option value="KAWIN">KAWIN</option>
                    <option value="CERAI HIDUP">CERAI HIDUP</option>
                    <option value="CERAI MATI">CERAI MATI</option>
                  </select>
                </div>
              </div>

              {/* Pekerjaan & Kewarganegaraan */}
              <div style={{ display: 'grid', gridTemplateColumns: '1.5fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Pekerjaan</label>
                  <input
                    type="text"
                    value={formData.pekerjaan || ''}
                    onChange={(e) => handleChange('pekerjaan', e.target.value)}
                    placeholder="Pekerjaan"
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Kewarganegaraan</label>
                  <select
                    value={formData.kewarganegaraan || 'WNI'}
                    onChange={(e) => handleChange('kewarganegaraan', e.target.value)}
                    className="form-control"
                  >
                    <option value="WNI">WNI</option>
                    <option value="WNA">WNA</option>
                  </select>
                </div>
              </div>

              {/* Wilayah (Provinsi & Kabupaten) */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '12px' }}>
                <div className="form-group">
                  <label className="form-label">Provinsi</label>
                  <input
                    type="text"
                    value={formData.provinsi || ''}
                    onChange={(e) => handleChange('provinsi', e.target.value)}
                    placeholder="PROVINSI JAWA TENGAH"
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">Kabupaten/Kota</label>
                  <input
                    type="text"
                    value={formData.kabupaten || ''}
                    onChange={(e) => handleChange('kabupaten', e.target.value)}
                    placeholder="KABUPATEN BANYUMAS"
                    className="form-control"
                  />
                </div>
              </div>
            </div>
          </div>
        </div>

      </form>
    </div>
  );
}
