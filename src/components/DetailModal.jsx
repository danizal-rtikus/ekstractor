import React from 'react';
import { X, FileCheck, Download } from 'lucide-react';
import dataService from '../services/dataService';

export default function DetailModal({ record, onClose }) {
  if (!record) return null;

  const imageUrl = record.imageBlob ? URL.createObjectURL(record.imageBlob) : null;
  const displayName = record.nama || `${record.namaDepan || ''} ${record.namaBelakang || ''}`.trim() || 'Tanpa Nama';
  const displayNik = record.nomorIdentitas || record.nik || '-';

  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(11, 15, 25, 0.85)',
      backdropFilter: 'blur(12px)',
      zIndex: 1100,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px'
    }}>
      <div className="glass-card animate-fade-in" style={{
        maxWidth: '980px',
        width: '100%',
        maxHeight: '90vh',
        display: 'flex',
        flexDirection: 'column',
        overflow: 'hidden',
        background: 'rgba(17, 24, 39, 0.95)',
        boxShadow: 'var(--shadow-glow)'
      }}>
        {/* Modal Header */}
        <div style={{
          padding: '16px 24px',
          borderBottom: '1px solid var(--border-color)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between'
        }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: '10px' }}>
            <FileCheck size={22} color="var(--accent-primary)" />
            <h3 style={{ fontSize: '1.2rem', fontWeight: 700, color: 'var(--text-primary)' }}>
              Detail Pendaftaran — {displayName}
            </h3>
          </div>

          <button
            onClick={onClose}
            className="btn btn-secondary btn-sm"
            style={{ borderRadius: '50%', width: '32px', height: '32px', padding: 0 }}
          >
            <X size={18} />
          </button>
        </div>

        {/* Modal Body - Side by Side View */}
        <div style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(12, 1fr)',
          gap: '24px',
          padding: '24px',
          overflowY: 'auto'
        }}>
          {/* Left Column: Original KTP Image */}
          <div style={{ gridColumn: 'span 5' }}>
            <div style={{
              background: '#000000',
              borderRadius: 'var(--radius-sm)',
              overflow: 'hidden',
              border: '1px solid var(--border-color)',
              marginBottom: '16px'
            }}>
              {imageUrl ? (
                <img
                  src={imageUrl}
                  alt={`KTP ${displayName}`}
                  style={{ width: '100%', height: 'auto', display: 'block', maxHeight: '360px', objectFit: 'contain' }}
                />
              ) : (
                <div style={{ padding: '60px', textAlign: 'center', color: 'var(--text-muted)' }}>
                  Tidak ada sampel gambar KTP
                </div>
              )}
            </div>

            <div style={{
              fontSize: '0.8rem',
              color: 'var(--text-muted)',
              background: 'rgba(255,255,255,0.03)',
              padding: '12px',
              borderRadius: 'var(--radius-sm)',
              border: '1px solid var(--border-color)'
            }}>
              <p><strong>ID Record:</strong> {record.id}</p>
              <p><strong>Waktu Input:</strong> {record.createdAt ? new Date(record.createdAt).toLocaleString('id-ID') : '-'}</p>
              <p><strong>Ukuran Jersey:</strong> {record.ukuranJersey || 'L'}</p>
              <p><strong>Nama BIB:</strong> {record.namaBib || 'DM GR.'}</p>
            </div>
          </div>

          {/* Right Column: Complete Verified Fields */}
          <div style={{ gridColumn: 'span 7' }}>
            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: '14px' }}>
              
              <div style={{ gridColumn: 'span 2', background: 'rgba(99,102,241,0.08)', padding: '12px', borderRadius: 'var(--radius-sm)', border: '1px solid rgba(99,102,241,0.2)' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--accent-primary)', fontWeight: 600 }}>Nomor Identitas ({record.jenisIdentitas || 'KTP'})</span>
                <p style={{ fontSize: '1.2rem', fontWeight: 800, color: 'var(--text-primary)', letterSpacing: '1px' }}>
                  {displayNik}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Nama Depan</span>
                <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {record.namaDepan || '-'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Nama Belakang</span>
                <p style={{ fontSize: '0.95rem', fontWeight: 700, color: 'var(--text-primary)' }}>
                  {record.namaBelakang || '-'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Email</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.email || 'danizsheila@gmail.com'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>No. HP</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.noHp || '-'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Tanggal Lahir</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.tanggalLahir || '-'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Jenis Kelamin</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.jenisKelamin || '-'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Gol. Darah / Rhesus</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.golonganDarah || '-'} {record.rhesus ? `(${record.rhesus})` : ''}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Tahu Acara Dari</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.tahuAcaraDariMana || 'Komunitas Gereja'}
                </p>
              </div>

              <div style={{ gridColumn: 'span 2' }}>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Alamat</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.alamat || '-'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Kota</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.kota || record.kabupaten || '-'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Provinsi</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.provinsi || '-'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Kode Pos</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.kodePos || '53144'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Kewarganegaraan</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.kewarganegaraan || 'ID'}
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Kontak Darurat</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.namaKontakDarurat || 'Nama Pak Candra'} ({record.noHpKontakDarurat || '081575384577'})
                </p>
              </div>

              <div>
                <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Hubungan</span>
                <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--text-primary)' }}>
                  {record.hubunganKontakDarurat || 'Teman'}
                </p>
              </div>

              {record.kondisiMedis && (
                <div style={{ gridColumn: 'span 2' }}>
                  <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>Kondisi Medis</span>
                  <p style={{ fontSize: '0.9rem', fontWeight: 600, color: 'var(--accent-warning)' }}>
                    {record.kondisiMedis}
                  </p>
                </div>
              )}

            </div>
          </div>
        </div>

        {/* Modal Footer */}
        <div style={{
          padding: '16px 24px',
          borderTop: '1px solid var(--border-color)',
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center'
        }}>
          <button
            onClick={() => dataService.exportSingleToJSON(record, `Pendaftaran_${displayNik}`)}
            className="btn btn-secondary"
            style={{ borderColor: 'rgba(99, 102, 241, 0.4)', color: '#818cf8' }}
          >
            <Download size={16} />
            <span>Ekspor Record ke JSON</span>
          </button>

          <button onClick={onClose} className="btn btn-secondary">
            Tutup Detail
          </button>
        </div>
      </div>
    </div>
  );
}
