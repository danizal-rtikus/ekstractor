import React from 'react';
import { Camera, Database, ShieldCheck, FileSpreadsheet, Sparkles } from 'lucide-react';

export default function Navbar({ activeTab, setActiveTab, recordCount = 0 }) {
  return (
    <header style={{
      background: 'rgba(11, 15, 25, 0.85)',
      backdropFilter: 'blur(16px)',
      borderBottom: '1px solid var(--border-color)',
      position: 'sticky',
      top: 0,
      zIndex: 100
    }}>
      <div style={{
        maxWidth: '1280px',
        margin: '0 auto',
        padding: '16px 24px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '16px'
      }}>
        {/* Brand & Logo */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{
            width: '42px',
            height: '42px',
            borderRadius: '12px',
            background: 'linear-gradient(135deg, #6366f1 0%, #4f46e5 100%)',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            boxShadow: 'var(--shadow-glow)'
          }}>
            <Camera color="#ffffff" size={24} />
          </div>
          <div>
            <h1 style={{ fontSize: '1.25rem', fontWeight: 700, color: 'var(--text-primary)', lineHeight: 1.2 }}>
              Data Extraction <span style={{ fontSize: '0.75rem', padding: '2px 8px', borderRadius: '6px', background: 'rgba(99, 102, 241, 0.2)', color: '#818cf8', border: '1px solid rgba(99, 102, 241, 0.3)', verticalAlign: 'middle', marginLeft: '6px' }}>v1.0 MVP</span>
            </h1>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)' }}>
              STIKOM Yos Sudarso — Extraction Berbasis OCR
            </p>
          </div>
        </div>

        {/* Tab Controls */}
        <div style={{
          display: 'flex',
          background: 'rgba(255, 255, 255, 0.04)',
          padding: '4px',
          borderRadius: 'var(--radius-sm)',
          border: '1px solid var(--border-color)'
        }}>
          <button
            onClick={() => setActiveTab('scan')}
            className={`btn ${activeTab === 'scan' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ border: 'none' }}
          >
            <Camera size={18} />
            <span>Scan Identitas Baru</span>
          </button>

          <button
            onClick={() => setActiveTab('archive')}
            className={`btn ${activeTab === 'archive' ? 'btn-primary' : 'btn-secondary'}`}
            style={{ border: 'none', position: 'relative' }}
          >
            <Database size={18} />
            <span>Arsip Data</span>
            {recordCount > 0 && (
              <span style={{
                background: activeTab === 'archive' ? '#ffffff' : 'var(--accent-primary)',
                color: activeTab === 'archive' ? 'var(--accent-primary)' : '#ffffff',
                fontSize: '0.75rem',
                fontWeight: 700,
                padding: '1px 7px',
                borderRadius: '10px',
                marginLeft: '4px'
              }}>
                {recordCount}
              </span>
            )}
          </button>
        </div>

        {/* Security & System Info */}
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px', flexWrap: 'wrap' }}>
          <div style={{
            display: 'flex',
            alignItems: 'center',
            gap: '6px',
            fontSize: '0.75rem',
            padding: '4px 10px',
            borderRadius: '20px',
            background: 'rgba(16, 185, 129, 0.1)',
            border: '1px solid rgba(16, 185, 129, 0.3)',
            color: '#10b981',
            fontWeight: 600
          }}>
            <Sparkles size={14} />
            <span>Akal Imitasi Connector - Live</span>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: '6px', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
            <ShieldCheck size={14} color="#6366f1" />
            <span>IndexedDB Local Archive</span>
          </div>
        </div>
      </div>
    </header>
  );
}
