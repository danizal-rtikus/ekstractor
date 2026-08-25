import React, { useState, useEffect } from 'react';
import { Save, RefreshCw, AlertTriangle, Info, FileText, Download } from 'lucide-react';
import dataService from '../services/dataService';
import { mapOcrToRegistrationForm } from '../utils/ktpParser';

export default function KtpForm({
  extractedData,
  confidenceMap = {},
  imagePreviewUrl,
  imageBlob,
  onSave,
  onReset
}) {
  const [formData, setFormData] = useState(() => mapOcrToRegistrationForm(extractedData));
  const [isSaving, setIsSaving] = useState(false);
  const [nikError, setNikError] = useState('');

  useEffect(() => {
    setFormData(mapOcrToRegistrationForm(extractedData));
  }, [extractedData]);

  // Handle field input change
  const handleChange = (field, value) => {
    setFormData(prev => {
      const updated = { ...prev, [field]: value };
      if (field === 'namaDepan' || field === 'namaBelakang') {
        updated.nama = `${updated.namaDepan || ''} ${updated.namaBelakang || ''}`.trim();
      }
      return updated;
    });

    if (field === 'nomorIdentitas') {
      const cleanNik = value.replace(/\D/g, '');
      if (cleanNik.length !== 16) {
        setNikError('Nomor Identitas (NIK) harus terdiri dari tepat 16 digit angka.');
      } else {
        setNikError('');
      }
    }
  };

  // Submit Handler
  const handleSubmit = async (e) => {
    e.preventDefault();

    // Validate NIK
    const cleanNik = (formData.nomorIdentitas || formData.nik || '').replace(/\D/g, '');
    if (cleanNik.length !== 16) {
      setNikError('Nomor Identitas harus 16 digit angka.');
      alert('Mohon periksa kembali Nomor Identitas. NIK KTP Indonesia harus 16 digit angka.');
      return;
    }

    const compiledName = `${formData.namaDepan || ''} ${formData.namaBelakang || ''}`.trim() || formData.nama;

    const finalPayload = {
      ...formData,
      nik: cleanNik,
      nomorIdentitas: cleanNik,
      nama: compiledName
    };

    setIsSaving(true);
    try {
      await onSave(finalPayload, imageBlob);
    } catch (err) {
      alert('Gagal menyimpan data: ' + err.message);
    } finally {
      setIsSaving(false);
    }
  };

  // Render confidence score badge
  const renderConfidenceBadge = (field) => {
    const score = confidenceMap[field] || 0;
    if (!score) return null;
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
    <div className="animate-fade-in" style={{ maxWidth: '1140px', margin: '0 auto' }}>
      <form onSubmit={handleSubmit} style={{ display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: '24px' }}>
        
        {/* Left Column: Image Preview & Actions */}
        <div style={{ gridColumn: 'span 4' }}>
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
                  style={{ width: '100%', height: 'auto', display: 'block', maxHeight: '260px', objectFit: 'contain' }}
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
                <span>{isSaving ? 'Menyimpan Data...' : 'Simpan Data Pendaftaran'}</span>
              </button>

              <button
                type="button"
                onClick={() => dataService.exportSingleToJSON(formData, `Pendaftaran_${formData.nomorIdentitas || 'Export'}`)}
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
                <Info size={14} /> Distribusi Hasil OCR
              </p>
              Hasil ekstraksi OCR KTP didistribusikan secara otomatis ke field pendaftaran. Mohon periksa kembali isian form sebelum disimpan.
            </div>
          </div>
        </div>

        {/* Right Column: Registration Form Fields (Gambar 1, 2, 3) */}
        <div style={{ gridColumn: 'span 8' }}>
          <div className="glass-card" style={{ padding: '28px' }}>
            
            {/* Header Form */}
            <div style={{ marginBottom: '24px', paddingBottom: '14px', borderBottom: '1px solid var(--border-color)' }}>
              <h3 style={{ fontSize: '1.3rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                Form Data Pendaftaran
              </h3>
              <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)' }}>
                Hasil pembacaan OCR terdistribusi otomatis. Silakan lengkapi field manual yang belum terisi.
              </p>
            </div>

            <div style={{ display: 'flex', flexDirection: 'column', gap: '20px' }}>
              
              {/* GAMBAR 1 SECTION */}
              {/* Nama Depan & Nama Belakang */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">
                    <span>NAMA DEPAN</span>
                    {renderConfidenceBadge('nama')}
                  </label>
                  <input
                    type="text"
                    value={formData.namaDepan || ''}
                    onChange={(e) => handleChange('namaDepan', e.target.value)}
                    placeholder="e.g. Andika"
                    className="form-control"
                    required
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <span>NAMA BELAKANG</span>
                  </label>
                  <input
                    type="text"
                    value={formData.namaBelakang || ''}
                    onChange={(e) => handleChange('namaBelakang', e.target.value)}
                    placeholder="e.g. Pratama"
                    className="form-control"
                  />
                </div>
              </div>

              {/* Email & No HP */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">EMAIL</label>
                  <input
                    type="email"
                    value={formData.email || ''}
                    onChange={(e) => handleChange('email', e.target.value)}
                    placeholder="danizsheila@gmail.com"
                    className="form-control"
                  />
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                    Terkunci — email akun yang sedang login, dipakai untuk pendaftaran ini.
                  </span>
                </div>

                <div className="form-group">
                  <label className="form-label">NO. HP</label>
                  <input
                    type="text"
                    value={formData.noHp || ''}
                    onChange={(e) => handleChange('noHp', e.target.value)}
                    placeholder="e.g. +62 812 3456 7890"
                    className="form-control"
                  />
                </div>
              </div>

              {/* Tanggal Lahir & Jenis Kelamin */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">
                    <span>TANGGAL LAHIR</span>
                    {renderConfidenceBadge('tanggalLahir')}
                  </label>
                  <input
                    type="date"
                    value={formData.tanggalLahir || ''}
                    onChange={(e) => handleChange('tanggalLahir', e.target.value)}
                    className="form-control"
                  />
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <span>JENIS KELAMIN</span>
                    {renderConfidenceBadge('jenisKelamin')}
                  </label>
                  <select
                    value={formData.jenisKelamin || 'Laki-laki'}
                    onChange={(e) => handleChange('jenisKelamin', e.target.value)}
                    className="form-control"
                  >
                    <option value="Laki-laki">Laki-laki</option>
                    <option value="Perempuan">Perempuan</option>
                  </select>
                </div>
              </div>

              {/* Golongan Darah & Rhesus */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">
                    <span>GOLONGAN DARAH</span>
                    {renderConfidenceBadge('golonganDarah')}
                  </label>
                  <select
                    value={formData.golonganDarah || 'Golongan'}
                    onChange={(e) => handleChange('golonganDarah', e.target.value)}
                    className="form-control"
                  >
                    <option value="Golongan">Golongan</option>
                    <option value="A">A</option>
                    <option value="B">B</option>
                    <option value="AB">AB</option>
                    <option value="O">O</option>
                    <option value="-">-</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">Rhesus</label>
                  <select
                    value={formData.rhesus || 'Rhesus'}
                    onChange={(e) => handleChange('rhesus', e.target.value)}
                    className="form-control"
                  >
                    <option value="Rhesus">Rhesus</option>
                    <option value="Rh+">Rh+</option>
                    <option value="Rh-">Rh-</option>
                  </select>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                    Rhesus opsional
                  </span>
                </div>
              </div>

              {/* Jenis Identitas & Nomor Identitas */}
              <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                <div className="form-group">
                  <label className="form-label">JENIS IDENTITAS</label>
                  <select
                    value={formData.jenisIdentitas || 'KTP'}
                    onChange={(e) => handleChange('jenisIdentitas', e.target.value)}
                    className="form-control"
                  >
                    <option value="KTP">KTP</option>
                    <option value="SIM">SIM</option>
                    <option value="Paspor">Paspor</option>
                  </select>
                </div>

                <div className="form-group">
                  <label className="form-label">
                    <span>NOMOR IDENTITAS</span>
                    {renderConfidenceBadge('nik')}
                  </label>
                  <input
                    type="text"
                    maxLength={16}
                    value={formData.nomorIdentitas || formData.nik || ''}
                    onChange={(e) => handleChange('nomorIdentitas', e.target.value)}
                    placeholder="16 digit, mis. 3204xxxxxxxxxxxx"
                    className="form-control"
                    style={{
                      letterSpacing: '0.5px',
                      borderColor: nikError ? 'var(--accent-danger)' : undefined
                    }}
                    required
                  />
                  {nikError && (
                    <span style={{ fontSize: '0.78rem', color: 'var(--accent-danger)', display: 'flex', alignItems: 'center', gap: '4px', marginTop: '4px' }}>
                      <AlertTriangle size={12} /> {nikError}
                    </span>
                  )}
                </div>
              </div>

              {/* Tahu Acara Ini Dari Mana? */}
              <div className="form-group">
                <label className="form-label">TAHU ACARA INI DARI MANA?</label>
                <select
                  value={formData.tahuAcaraDariMana || 'Komunitas Gereja'}
                  onChange={(e) => handleChange('tahuAcaraDariMana', e.target.value)}
                  className="form-control"
                >
                  <option value="Pilih salah satu..." disabled>Pilih salah satu...</option>
                  <option value="Komunitas Gereja">Komunitas Gereja</option>
                  <option value="Media Sosial">Media Sosial</option>
                  <option value="Teman / Kerabat">Teman / Kerabat</option>
                  <option value="Brosur / Spanduk">Brosur / Spanduk</option>
                  <option value="Lainnya">Lainnya</option>
                </select>
              </div>

              {/* Section Perlengkapan Lari */}
              <div style={{ marginTop: '8px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.5px' }}>
                  PERLENGKAPAN LARI
                </h4>
                <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', marginBottom: '14px' }}>
                  Beri tahu kami cara mencetak BIB-mu dan ukuran yang akan dikirim.
                </p>

                <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">UKURAN JERSEY</label>
                    <select
                      value={formData.ukuranJersey || 'L'}
                      onChange={(e) => handleChange('ukuranJersey', e.target.value)}
                      className="form-control"
                    >
                      <option value="XS">XS</option>
                      <option value="S">S</option>
                      <option value="M">M (chest 52 cm, length 70 cm)</option>
                      <option value="L">L</option>
                      <option value="XL">XL</option>
                      <option value="2XL">2XL</option>
                      <option value="3XL">3XL</option>
                    </select>
                  </div>

                  <div className="form-group">
                    <label className="form-label">NAMA BIB</label>
                    <input
                      type="text"
                      maxLength={12}
                      value={formData.namaBib || 'DM GR.'}
                      onChange={(e) => handleChange('namaBib', e.target.value)}
                      placeholder="E.G. ANDIKA"
                      className="form-control"
                    />
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                      Maks. 12 karakter — dicetak di BIB lari kamu
                    </span>
                  </div>
                </div>
              </div>

              {/* GAMBAR 2 SECTION: ALAMAT */}
              <div style={{ marginTop: '8px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.5px', marginBottom: '14px' }}>
                  ALAMAT
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div className="form-group">
                    <label className="form-label">
                      <span>ALAMAT</span>
                      {renderConfidenceBadge('alamat')}
                    </label>
                    <input
                      type="text"
                      value={formData.alamat || ''}
                      onChange={(e) => handleChange('alamat', e.target.value)}
                      placeholder="e.g. Jl. Sudirman Kav. 1"
                      className="form-control"
                    />
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group">
                      <label className="form-label">
                        <span>KOTA</span>
                        {renderConfidenceBadge('kabupaten')}
                      </label>
                      <input
                        type="text"
                        value={formData.kota || ''}
                        onChange={(e) => handleChange('kota', e.target.value)}
                        placeholder="e.g. Jakarta"
                        className="form-control"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">
                        <span>PROVINSI</span>
                        {renderConfidenceBadge('provinsi')}
                      </label>
                      <input
                        type="text"
                        value={formData.provinsi || ''}
                        onChange={(e) => handleChange('provinsi', e.target.value)}
                        placeholder="e.g. DKI Jakarta"
                        className="form-control"
                      />
                    </div>
                  </div>

                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group">
                      <label className="form-label">KODE POS</label>
                      <input
                        type="text"
                        value={formData.kodePos || '53144'}
                        onChange={(e) => handleChange('kodePos', e.target.value)}
                        placeholder="e.g. 12190"
                        className="form-control"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">KEWARGANEGARAAN (ISO 2)</label>
                      <input
                        type="text"
                        value={formData.kewarganegaraan || 'ID'}
                        onChange={(e) => handleChange('kewarganegaraan', e.target.value)}
                        placeholder="ID"
                        className="form-control"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* GAMBAR 3 SECTION: KONTAK DARURAT & MEDIS */}
              <div style={{ marginTop: '8px', paddingTop: '16px', borderTop: '1px solid var(--border-color)' }}>
                <h4 style={{ fontSize: '0.9rem', fontWeight: 700, color: 'var(--text-primary)', letterSpacing: '0.5px', marginBottom: '14px' }}>
                  KONTAK DARURAT & INFORMASI MEDIS
                </h4>

                <div style={{ display: 'flex', flexDirection: 'column', gap: '16px' }}>
                  <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '16px' }}>
                    <div className="form-group">
                      <label className="form-label">NAMA KONTAK DARURAT</label>
                      <input
                        type="text"
                        value={formData.namaKontakDarurat || 'Nama Pak Candra'}
                        onChange={(e) => handleChange('namaKontakDarurat', e.target.value)}
                        placeholder="e.g. Siti Pratama"
                        className="form-control"
                      />
                    </div>

                    <div className="form-group">
                      <label className="form-label">NO. HP KONTAK DARURAT</label>
                      <input
                        type="text"
                        value={formData.noHpKontakDarurat || '081575384577'}
                        onChange={(e) => handleChange('noHpKontakDarurat', e.target.value)}
                        placeholder="e.g. +62 812 3456 7890"
                        className="form-control"
                      />
                    </div>
                  </div>

                  <div className="form-group">
                    <label className="form-label">HUBUNGAN</label>
                    <input
                      type="text"
                      value={formData.hubunganKontakDarurat || 'Teman'}
                      onChange={(e) => handleChange('hubunganKontakDarurat', e.target.value)}
                      placeholder="e.g. Spouse, parent, friend"
                      className="form-control"
                    />
                  </div>

                  <div className="form-group">
                    <label className="form-label">KONDISI MEDIS</label>
                    <textarea
                      rows={3}
                      value={formData.kondisiMedis || ''}
                      onChange={(e) => handleChange('kondisiMedis', e.target.value)}
                      placeholder="e.g. Asthma, allergic to penicillin"
                      className="form-control"
                      style={{ resize: 'vertical' }}
                    />
                    <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: '4px', display: 'block' }}>
                      Opsional. Bantu tim medis kami menjagamu tetap aman di lintasan.
                    </span>
                  </div>
                </div>
              </div>

            </div>
          </div>
        </div>

      </form>
    </div>
  );
}
