import React from 'react';
import { Loader2, Sparkles, CheckCircle } from 'lucide-react';

export default function ProcessingOverlay({ statusText, progressPercent }) {
  return (
    <div style={{
      position: 'fixed',
      top: 0,
      left: 0,
      right: 0,
      bottom: 0,
      background: 'rgba(11, 15, 25, 0.85)',
      backdropFilter: 'blur(12px)',
      zIndex: 1000,
      display: 'flex',
      alignItems: 'center',
      justifyContent: 'center',
      padding: '24px'
    }}>
      <div className="glass-card animate-fade-in" style={{
        maxWidth: '460px',
        width: '100%',
        padding: '36px 28px',
        textAlign: 'center',
        background: 'rgba(17, 24, 39, 0.95)',
        boxShadow: 'var(--shadow-glow)'
      }}>
        {/* Animated Icon */}
        <div style={{
          width: '64px',
          height: '64px',
          borderRadius: '50%',
          background: 'rgba(99, 102, 241, 0.15)',
          border: '1px solid rgba(99, 102, 241, 0.3)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          margin: '0 auto 20px'
        }}>
          {progressPercent >= 100 ? (
            <CheckCircle size={32} color="#10b981" />
          ) : (
            <Loader2 className="animate-spin" size={32} color="#6366f1" />
          )}
        </div>

        <h3 style={{ fontSize: '1.25rem', fontWeight: 700, marginBottom: '8px', color: 'var(--text-primary)' }}>
          Mengekstrak Data KTP
        </h3>

        <p style={{ fontSize: '0.85rem', color: 'var(--text-secondary)', marginBottom: '24px', minHeight: '40px' }}>
          {statusText || 'Menghubungkan ke SumoPod AI (gpt-5-mini)...'}
        </p>

        {/* Progress Bar Container */}
        <div style={{
          width: '100%',
          height: '10px',
          background: 'rgba(255, 255, 255, 0.08)',
          borderRadius: '10px',
          overflow: 'hidden',
          position: 'relative',
          marginBottom: '12px'
        }}>
          <div style={{
            height: '100%',
            width: `${Math.min(100, Math.max(0, progressPercent))}%`,
            background: 'linear-gradient(90deg, #6366f1 0%, #10b981 100%)',
            borderRadius: '10px',
            transition: 'width 0.3s ease'
          }} />
        </div>

        <div style={{ display: 'flex', justifyContent: 'space-between', fontSize: '0.75rem', color: 'var(--text-muted)' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: '4px', color: '#818cf8', fontWeight: 500 }}>
            <Sparkles size={12} /> SumoPod AI Vision (gpt-5-mini)
          </span>
          <span style={{ fontWeight: 700, color: 'var(--accent-primary)' }}>
            {progressPercent}%
          </span>
        </div>
      </div>
    </div>
  );
}
