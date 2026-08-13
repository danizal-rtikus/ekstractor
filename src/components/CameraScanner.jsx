import React, { useRef, useState, useEffect } from 'react';
import { Camera, RefreshCw, Upload, Image as ImageIcon, AlertCircle, Sparkles, Sliders } from 'lucide-react';

export default function CameraScanner({ onCaptureImage }) {
  const videoRef = useRef(null);
  const fileInputRef = useRef(null);

  const [stream, setStream] = useState(null);
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');
  const [facingMode, setFacingMode] = useState('environment'); // 'environment' (back) or 'user' (front)
  const [cameraError, setCameraError] = useState(null);
  const [isCameraActive, setIsCameraActive] = useState(false);
  const [isDragging, setIsDragging] = useState(false);

  // Get list of connected camera devices
  const loadCameraDevices = async () => {
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      const videoInputs = allDevices.filter(device => device.kind === 'videoinput');
      setDevices(videoInputs);

      // Default select first available device if not set
      if (videoInputs.length > 0 && !selectedDeviceId) {
        setSelectedDeviceId(videoInputs[0].deviceId);
      }
    } catch (err) {
      console.warn('Gagal membaca daftar perangkat kamera:', err);
    }
  };

  // Start Camera Stream by Device ID or Facing Mode
  const startCamera = async (deviceId = selectedDeviceId, mode = facingMode) => {
    try {
      setCameraError(null);
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }

      // Build video constraints
      const videoConstraints = {
        width: { ideal: 1920 },
        height: { ideal: 1080 }
      };

      if (deviceId) {
        videoConstraints.deviceId = { exact: deviceId };
      } else {
        videoConstraints.facingMode = { ideal: mode };
      }

      const mediaStream = await navigator.mediaDevices.getUserMedia({ video: videoConstraints });
      setStream(mediaStream);

      if (videoRef.current) {
        videoRef.current.srcObject = mediaStream;
      }
      setIsCameraActive(true);

      // Re-enumerate devices after camera permission is granted to fetch clean labels
      await loadCameraDevices();
    } catch (err) {
      console.warn('Camera Access Error:', err);
      // Fallback: If exact deviceId fails, try generic camera constraint
      if (deviceId) {
        try {
          const fallbackStream = await navigator.mediaDevices.getUserMedia({
            video: { facingMode: { ideal: mode }, width: { ideal: 1920 }, height: { ideal: 1080 } }
          });
          setStream(fallbackStream);
          if (videoRef.current) {
            videoRef.current.srcObject = fallbackStream;
          }
          setIsCameraActive(true);
          await loadCameraDevices();
          return;
        } catch (fallbackErr) {
          console.warn('Fallback Camera Access Error:', fallbackErr);
        }
      }

      setCameraError('Gagal mengakses kamera yang dipilih. Silakan periksa izin kamera atau gunakan tombol Unggah Foto.');
      setIsCameraActive(false);
    }
  };

  // Initialise camera & load devices
  useEffect(() => {
    startCamera(selectedDeviceId, facingMode);
    return () => {
      if (stream) {
        stream.getTracks().forEach(track => track.stop());
      }
    };
  }, [selectedDeviceId, facingMode]);

  // Switch camera dropdown selection handler
  const handleDeviceChange = (e) => {
    const newDeviceId = e.target.value;
    setSelectedDeviceId(newDeviceId);
  };

  // Switch between front/back camera
  const toggleCameraFacingMode = () => {
    const nextMode = facingMode === 'environment' ? 'user' : 'environment';
    setFacingMode(nextMode);
    // Clear specific device ID so it uses facing mode constraint
    setSelectedDeviceId('');
  };

  // Capture Snapshot from Video Feed
  const handleCaptureSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;

    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 1280;
    canvas.height = video.videoHeight || 720;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    canvas.toBlob((blob) => {
      if (blob) {
        onCaptureImage(blob, canvas.toDataURL('image/png'));
      }
    }, 'image/png');
  };

  // Handle File Upload Fallback
  const handleFileUpload = (file) => {
    if (!file || !file.type.startsWith('image/')) return;
    const reader = new FileReader();
    reader.onload = (e) => {
      onCaptureImage(file, e.target.result);
    };
    reader.readAsDataURL(file);
  };

  const handleDragOver = (e) => {
    e.preventDefault();
    setIsDragging(true);
  };

  const handleDragLeave = (e) => {
    e.preventDefault();
    setIsDragging(false);
  };

  const handleDrop = (e) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  return (
    <div className="glass-card animate-fade-in" style={{ padding: '24px', maxWidth: '800px', margin: '0 auto' }}>
      <div style={{ textAlign: 'center', marginBottom: '20px' }}>
        <h2 style={{ fontSize: '1.5rem', fontWeight: 700, color: 'var(--text-primary)' }}>
          Pindai Dokumen Identitas
        </h2>
        <p style={{ fontSize: '0.9rem', color: 'var(--text-secondary)', marginTop: '4px' }}>
          Posisikan kartu Identitas di dalam area bingkai panduan, lalu tekan **Ambil Foto**
        </p>
      </div>

      {/* Camera Selection Dropdown Control */}
      <div style={{
        marginBottom: '16px',
        display: 'flex',
        alignItems: 'center',
        gap: '10px',
        background: 'rgba(255, 255, 255, 0.03)',
        padding: '10px 14px',
        borderRadius: 'var(--radius-sm)',
        border: '1px solid var(--border-color)'
      }}>
        <Sliders size={18} color="var(--accent-primary)" />
        <label htmlFor="cameraSelect" style={{ fontSize: '0.85rem', fontWeight: 600, color: 'var(--text-secondary)', whiteSpace: 'nowrap' }}>
          Pilih Kamera Aktif:
        </label>
        <select
          id="cameraSelect"
          value={selectedDeviceId}
          onChange={handleDeviceChange}
          className="form-control"
          style={{ flexGrow: 1, padding: '6px 12px', fontSize: '0.85rem' }}
        >
          {devices.length === 0 ? (
            <option value="">Kamera bawaan sistem (Default)</option>
          ) : (
            devices.map((device, index) => (
              <option key={device.deviceId || index} value={device.deviceId}>
                {device.label || `Kamera ${index + 1} (${device.deviceId.slice(0, 8)}...)`}
              </option>
            ))
          )}
        </select>
      </div>

      {/* Video Feed Container with Overlay Guide Frame */}
      <div
        onDragOver={handleDragOver}
        onDragLeave={handleDragLeave}
        onDrop={handleDrop}
        style={{
          position: 'relative',
          width: '100%',
          aspectRatio: '1.586 / 1', // Exact KTP aspect ratio
          maxHeight: '440px',
          borderRadius: 'var(--radius-md)',
          overflow: 'hidden',
          background: '#000000',
          border: isDragging ? '2px dashed var(--accent-primary)' : '1px solid var(--border-color)',
          boxShadow: 'inset 0 0 20px rgba(0, 0, 0, 0.8)',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center'
        }}
      >
        {isCameraActive ? (
          <>
            <video
              ref={videoRef}
              autoPlay
              playsInline
              muted
              style={{
                width: '100%',
                height: '100%',
                objectFit: 'cover'
              }}
            />

            {/* KTP Overlay Guide Frame */}
            <div style={{
              position: 'absolute',
              top: 0,
              left: 0,
              right: 0,
              bottom: 0,
              pointerEvents: 'none',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              background: 'radial-gradient(ellipse at center, transparent 55%, rgba(0,0,0,0.65) 100%)'
            }}>
              {/* Card Bounds Box */}
              <div style={{
                width: '85%',
                height: '82%',
                border: '2px dashed rgba(99, 102, 241, 0.8)',
                borderRadius: '12px',
                boxShadow: '0 0 0 9999px rgba(0, 0, 0, 0.4)',
                position: 'relative'
              }}>
                {/* Corner Accents */}
                <div style={{ position: 'absolute', top: '-2px', left: '-2px', width: '20px', height: '20px', borderTop: '4px solid #6366f1', borderLeft: '4px solid #6366f1', borderRadius: '4px 0 0 0' }} />
                <div style={{ position: 'absolute', top: '-2px', right: '-2px', width: '20px', height: '20px', borderTop: '4px solid #6366f1', borderRight: '4px solid #6366f1', borderRadius: '0 4px 0 0' }} />
                <div style={{ position: 'absolute', bottom: '-2px', left: '-2px', width: '20px', height: '20px', borderBottom: '4px solid #6366f1', borderLeft: '4px solid #6366f1', borderRadius: '0 0 0 4px' }} />
                <div style={{ position: 'absolute', bottom: '-2px', right: '-2px', width: '20px', height: '20px', borderBottom: '4px solid #6366f1', borderRight: '4px solid #6366f1', borderRadius: '0 0 4px 0' }} />

                <div style={{
                  position: 'absolute',
                  bottom: '12px',
                  left: '50%',
                  transform: 'translateX(-50%)',
                  background: 'rgba(0,0,0,0.7)',
                  color: '#ffffff',
                  padding: '4px 12px',
                  borderRadius: '12px',
                  fontSize: '0.75rem',
                  letterSpacing: '0.5px',
                  whiteSpace: 'nowrap'
                }}>
                  Posisikan Kartu Identitas di sini
                </div>
              </div>
            </div>
          </>
        ) : (
          <div style={{ textAlign: 'center', padding: '30px' }}>
            {cameraError ? (
              <div style={{ color: '#ef4444', marginBottom: '16px' }}>
                <AlertCircle size={40} style={{ margin: '0 auto 8px' }} />
                <p style={{ fontSize: '0.9rem' }}>{cameraError}</p>
              </div>
            ) : (
              <div style={{ color: 'var(--text-muted)', marginBottom: '16px' }}>
                <Camera size={40} style={{ margin: '0 auto 8px', opacity: 0.5 }} />
                <p style={{ fontSize: '0.9rem' }}>Kamera tidak aktif</p>
              </div>
            )}

            <button onClick={() => startCamera(selectedDeviceId, facingMode)} className="btn btn-secondary btn-sm" style={{ marginBottom: '12px' }}>
              <RefreshCw size={14} /> Coba Hubungkan Kamera
            </button>
          </div>
        )}
      </div>

      {/* Control Actions Bar */}
      <div style={{
        marginTop: '20px',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        flexWrap: 'wrap',
        gap: '12px'
      }}>
        {/* Switch Camera Button */}
        <button
          onClick={toggleCameraFacingMode}
          disabled={!isCameraActive}
          className="btn btn-secondary"
          title="Beralih Kamera Depan/Belakang"
        >
          <RefreshCw size={18} />
          <span>Putar Kamera</span>
        </button>

        {/* Main Capture Button */}
        <button
          onClick={handleCaptureSnapshot}
          disabled={!isCameraActive}
          className="btn btn-primary btn-lg"
          style={{ flexGrow: 1, maxWidth: '280px' }}
        >
          <Camera size={22} />
          <span>Ambil Foto KTP</span>
        </button>

        {/* Fallback Upload Button */}
        <div>
          <input
            type="file"
            ref={fileInputRef}
            accept="image/*"
            style={{ display: 'none' }}
            onChange={(e) => e.target.files && handleFileUpload(e.target.files[0])}
          />
          <button
            onClick={() => fileInputRef.current && fileInputRef.current.click()}
            className="btn btn-secondary"
          >
            <Upload size={18} />
            <span>Unggah File</span>
          </button>
        </div>
      </div>

      {/* Drag & Drop Hint */}
      <div style={{
        textAlign: 'center',
        marginTop: '16px',
        fontSize: '0.8rem',
        color: 'var(--text-muted)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '6px'
      }}>
        <Sparkles size={14} color="#6366f1" />
        <span>Tips: Anda juga bisa menarik (drag & drop) berkas foto Identitas langsung ke area di atas.</span>
      </div>
    </div>
  );
}

