import React, { useState, useRef } from 'react';
import {
  Search,
  FileSpreadsheet,
  Download,
  Upload,
  Trash2,
  Eye,
  Database,
  Calendar,
  UserCheck,
  FileText,
  AlertCircle
} from 'lucide-react';

export default function ArchiveList({
  records = [],
  onSearch,
  onViewDetail,
  onDeleteRecord,
  onExportExcel,
  onExportJSON,
  onImportJSON
}) {
  const [searchQuery, setSearchQuery] = useState('');
  const restoreFileInputRef = useRef(null);
  const [deleteConfirmId, setDeleteConfirmId] = useState(null);

  const handleSearchChange = (e) => {
    const q = e.target.value;
    setSearchQuery(q);
    onSearch(q);
  };

  const handleRestoreFileSelected = async (e) => {
    const file = e.target.files && e.target.files[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = async (event) => {
      const res = await onImportJSON(event.target.result);
      if (res.success) {
        alert(`Berhasil memulihkan ${res.count} record ke IndexedDB!`);
      } else {
        alert(`Gagal memulihkan data: ${res.error}`);
      }
    };
    reader.readAsText(file);
  };

  // Convert blob to ObjectURL for image thumbnail preview
  const getBlobUrl = (blob) => {
    if (!blob) return null;
    return URL.createObjectURL(blob);
  };

  return (
    <div className="animate-fade-in" style={{ maxWidth: '1280px', margin: '0 auto' }}>

      {/* Header Actions & Search Bar */}
      <div className="glass-card" style={{ padding: '20px', marginBottom: '24px' }}>
        <div style={{
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          flexWrap: 'wrap',
          gap: '16px'
        }}>
          {/* Search Box */}
          <div style={{ position: 'relative', flexGrow: 1, maxWidth: '400px' }}>
            <Search size={18} color="var(--text-muted)" style={{ position: 'absolute', left: '14px', top: '50%', transform: 'translateY(-50%)' }} />
            <input
              type="text"
              value={searchQuery}
              onChange={handleSearchChange}
              placeholder="Cari berdasarkan NIK atau Nama..."
              className="form-control"
              style={{ paddingLeft: '40px' }}
            />
          </div>

          {/* Action Buttons: Export Excel, Export JSON, Import JSON */}
          <div style={{ display: 'flex', gap: '10px', flexWrap: 'wrap' }}>
            <button
              onClick={onExportExcel}
              disabled={records.length === 0}
              className="btn btn-success"
            >
              <FileSpreadsheet size={18} />
              <span>Ekspor Excel (.xlsx)</span>
            </button>

            <button
              onClick={onExportJSON}
              disabled={records.length === 0}
              className="btn btn-secondary"
            >
              <Download size={18} />
              <span>Backup JSON</span>
            </button>

            <div>
              <input
                type="file"
                ref={restoreFileInputRef}
                accept=".json"
                style={{ display: 'none' }}
                onChange={handleRestoreFileSelected}
              />
              <button
                onClick={() => restoreFileInputRef.current && restoreFileInputRef.current.click()}
                className="btn btn-secondary"
              >
                <Upload size={18} />
                <span>Restore JSON</span>
              </button>
            </div>
          </div>
        </div>
      </div>

      {/* Record Table / Cards */}
      {records.length === 0 ? (
        <div className="glass-card" style={{ padding: '60px 20px', textAlign: 'center' }}>
          <Database size={48} color="var(--text-muted)" style={{ margin: '0 auto 16px', opacity: 0.5 }} />
          <h3 style={{ fontSize: '1.25rem', fontWeight: 600, color: 'var(--text-primary)', marginBottom: '8px' }}>
            Belum Ada Data Arsip Kartu Identitas
          </h3>
          <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', maxWidth: '480px', margin: '0 auto' }}>
            Silakan pindai atau unggah dokumen Identitas baru pada tab **Scan Identitas Baru** untuk mulai membangun database arsip digital.
          </p>
        </div>
      ) : (
        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fill, minmax(340px, 1fr))', gap: '20px' }}>
          {records.map((r) => {
            const imgUrl = getBlobUrl(r.imageBlob);
            return (
              <div key={r.id} className="glass-card" style={{ padding: '20px', display: 'flex', flexDirection: 'column', justifyContent: 'space-between' }}>
                <div>
                  {/* Image Thumbnail & Badge */}
                  <div style={{
                    position: 'relative',
                    height: '160px',
                    borderRadius: 'var(--radius-sm)',
                    overflow: 'hidden',
                    background: '#000000',
                    marginBottom: '14px',
                    border: '1px solid var(--border-color)'
                  }}>
                    {imgUrl ? (
                      <img
                        src={imgUrl}
                        alt={`KTP ${r.nama}`}
                        style={{ width: '100%', height: '100%', objectFit: 'cover' }}
                      />
                    ) : (
                      <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', color: 'var(--text-muted)' }}>
                        <FileText size={32} />
                      </div>
                    )}

                    <div style={{
                      position: 'absolute',
                      bottom: '8px',
                      left: '8px',
                      background: 'rgba(0,0,0,0.75)',
                      backdropFilter: 'blur(4px)',
                      padding: '4px 10px',
                      borderRadius: '10px',
                      fontSize: '0.75rem',
                      fontWeight: 700,
                      color: 'var(--accent-primary)',
                      border: '1px solid rgba(255,255,255,0.1)'
                    }}>
                      NIK: {r.nomorIdentitas || r.nik || 'N/A'}
                    </div>
                  </div>

                  {/* Header Title & Name */}
                  <h4 style={{ fontSize: '1.1rem', fontWeight: 700, color: 'var(--text-primary)', marginBottom: '4px' }}>
                    {r.nama || `${r.namaDepan || ''} ${r.namaBelakang || ''}`.trim() || 'Tanpa Nama'}
                  </h4>

                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginBottom: '12px' }}>
                    {r.tanggalLahir ? `Lahir: ${r.tanggalLahir}` : ''} {r.ukuranJersey ? `• Jersey: ${r.ukuranJersey}` : ''} {r.namaBib ? `• BIB: ${r.namaBib}` : ''}
                  </p>

                  {/* Address Summary */}
                  <div style={{
                    fontSize: '0.8rem',
                    color: 'var(--text-muted)',
                    background: 'rgba(255,255,255,0.02)',
                    padding: '8px 12px',
                    borderRadius: 'var(--radius-sm)',
                    marginBottom: '16px',
                    border: '1px solid var(--border-color)'
                  }}>
                    <p style={{ truncate: true }}>
                      <strong>Alamat:</strong> {r.alamat || '-'}
                    </p>
                    <p style={{ truncate: true, marginTop: '2px' }}>
                      {r.kota || r.kabupaten ? `${r.kota || r.kabupaten}, ` : ''}{r.provinsi || ''}
                    </p>
                  </div>
                </div>

                {/* Footer Actions & Timestamp */}
                <div style={{ borderTop: '1px solid var(--border-color)', paddingTop: '12px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', display: 'flex', alignItems: 'center', gap: '4px' }}>
                    <Calendar size={12} />
                    {r.createdAt ? new Date(r.createdAt).toLocaleDateString('id-ID') : '-'}
                  </div>

                  <div style={{ display: 'flex', gap: '6px' }}>
                    <button
                      onClick={() => onViewDetail(r)}
                      className="btn btn-secondary btn-sm"
                      title="Lihat Detail & Perbandingan Gambar"
                    >
                      <Eye size={14} /> Detail
                    </button>

                    <button
                      onClick={() => onDeleteRecord(r.id)}
                      className="btn btn-danger btn-sm"
                      title="Hapus Record"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
