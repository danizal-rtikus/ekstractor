import React, { useState, useEffect } from 'react';
import Navbar from './components/Navbar';
import CameraScanner from './components/CameraScanner';
import ProcessingOverlay from './components/ProcessingOverlay';
import KtpForm from './components/KtpForm';
import ArchiveList from './components/ArchiveList';
import DetailModal from './components/DetailModal';

import ocrService from './services/ocrService';
import dataService from './services/dataService';

export default function App() {
  const [activeTab, setActiveTab] = useState('scan'); // 'scan' or 'archive'
  
  // OCR & Scanner state
  const [capturedImageBlob, setCapturedImageBlob] = useState(null);
  const [capturedPreviewUrl, setCapturedPreviewUrl] = useState(null);
  const [isProcessingOcr, setIsProcessingOcr] = useState(false);
  const [ocrStatusText, setOcrStatusText] = useState('');
  const [ocrProgress, setOcrProgress] = useState(0);

  // Extracted OCR Data state
  const [extractedData, setExtractedData] = useState(null);
  const [confidenceMap, setConfidenceMap] = useState({});

  // Archive & Database state
  const [records, setRecords] = useState([]);
  const [selectedRecordForDetail, setSelectedRecordForDetail] = useState(null);

  // Fetch all records on mount
  useEffect(() => {
    loadRecords();
  }, []);

  const loadRecords = async () => {
    try {
      const data = await dataService.getAllRecords();
      setRecords(data);
    } catch (err) {
      console.error('Failed to load records from IndexedDB:', err);
    }
  };

  // Triggered when user captures or uploads an image
  const handleCaptureImage = async (imageBlob, previewUrl) => {
    setCapturedImageBlob(imageBlob);
    setCapturedPreviewUrl(previewUrl);
    setIsProcessingOcr(true);
    setOcrProgress(0);

    // Run Tesseract OCR Process
    const result = await ocrService.processKtpImage(imageBlob, ({ status, progress }) => {
      setOcrStatusText(status);
      setOcrProgress(progress);
    });

    setIsProcessingOcr(false);

    if (result.success) {
      setExtractedData(result.extractedData);
      setConfidenceMap(result.confidence);
    } else {
      alert(`Gagal mengekstrak OCR: ${result.error}`);
    }
  };

  // Save record to IndexedDB
  const handleSaveRecord = async (formData, imageBlob) => {
    try {
      await dataService.saveRecord(formData, imageBlob || capturedImageBlob);
      await loadRecords();

      alert('Berhasil! Data KTP telah tersimpan ke dalam database IndexedDB.');
      
      // Reset form & navigate to archive list
      handleResetScan();
      setActiveTab('archive');
    } catch (err) {
      alert(`Gagal menyimpan record: ${err.message}`);
    }
  };

  // Reset scan state
  const handleResetScan = () => {
    setCapturedImageBlob(null);
    setCapturedPreviewUrl(null);
    setExtractedData(null);
    setConfidenceMap({});
  };

  // Search records in Archive
  const handleSearchArchive = async (query) => {
    const searchResults = await dataService.searchRecords(query);
    setRecords(searchResults);
  };

  // Delete single record
  const handleDeleteRecord = async (id) => {
    if (window.confirm('Apakah Anda yakin ingin menghapus record KTP ini dari arsip?')) {
      await dataService.deleteRecord(id);
      await loadRecords();
    }
  };

  // Export handlers
  const handleExportExcel = () => {
    dataService.exportToExcel(records);
  };

  const handleExportJSON = () => {
    dataService.exportToJSON();
  };

  const handleImportJSON = async (jsonText) => {
    const res = await dataService.importFromJSON(jsonText);
    if (res.success) {
      await loadRecords();
    }
    return res;
  };

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
      {/* Header Navigation */}
      <Navbar
        activeTab={activeTab}
        setActiveTab={setActiveTab}
        recordCount={records.length}
      />

      {/* Main Content Area */}
      <main style={{ flexGrow: 1, padding: '32px 24px', maxWidth: '1280px', margin: '0 auto', width: '100%' }}>
        
        {/* Processing Overlay Modal */}
        {isProcessingOcr && (
          <ProcessingOverlay
            statusText={ocrStatusText}
            progressPercent={ocrProgress}
          />
        )}

        {/* Tab 1: Scanner & Extractor */}
        {activeTab === 'scan' && (
          <div>
            {!extractedData ? (
              <CameraScanner onCaptureImage={handleCaptureImage} />
            ) : (
              <KtpForm
                extractedData={extractedData}
                confidenceMap={confidenceMap}
                imagePreviewUrl={capturedPreviewUrl}
                imageBlob={capturedImageBlob}
                onSave={handleSaveRecord}
                onReset={handleResetScan}
              />
            )}
          </div>
        )}

        {/* Tab 2: Archive List */}
        {activeTab === 'archive' && (
          <ArchiveList
            records={records}
            onSearch={handleSearchArchive}
            onViewDetail={(record) => setSelectedRecordForDetail(record)}
            onDeleteRecord={handleDeleteRecord}
            onExportExcel={handleExportExcel}
            onExportJSON={handleExportJSON}
            onImportJSON={handleImportJSON}
          />
        )}

        {/* Detail Side-by-Side Modal */}
        {selectedRecordForDetail && (
          <DetailModal
            record={selectedRecordForDetail}
            onClose={() => setSelectedRecordForDetail(null)}
          />
        )}
      </main>

      {/* Footer */}
      <footer style={{
        textAlign: 'center',
        padding: '20px 24px',
        borderTop: '1px solid var(--border-color)',
        fontSize: '0.8rem',
        color: 'var(--text-muted)'
      }}>
        © 2026 STIKOM Yos Sudarso, Purwokerto — Sistem Digitalisasi Arsip KTP Berbasis Kamera & OCR Client-Side
      </footer>
    </div>
  );
}
