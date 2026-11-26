import React, { useState } from 'react';
import {
  X,
  Upload,
  FileCheck2,
  AlertTriangle,
  RefreshCw,
  ShieldCheck,
  Clock,
  CheckCircle2,
} from 'lucide-react';
import Button from '../common/Button.jsx';
import { investigationApi } from '../../api/investigationApi.js';
import { useToast } from '../common/Toast.jsx';

export const MAX_FILE_SIZE_BYTES = 10 * 1024 * 1024; // 10MB
export const ALLOWED_MIME_TYPES = ['application/pdf', 'image/png', 'image/jpeg', 'image/jpg'];
export const ALLOWED_EXTENSIONS = ['.pdf', '.png', '.jpg', '.jpeg'];

export const ReportUploadModal = ({
  isOpen,
  onClose,
  investigation,
  onUploadSuccess,
  simulateUploadFailure = false, // for testing retry
}) => {
  const { addToast } = useToast();

  const [selectedFile, setSelectedFile] = useState(null);
  const [logisticsSummary, setLogisticsSummary] = useState('');
  const [progress, setProgress] = useState(0);
  const [uploading, setUploading] = useState(false);
  const [error, setError] = useState('');
  const [virusScanStatus, setVirusScanStatus] = useState('idle'); // idle | pending_scan | clean | infected
  const [uploadComplete, setUploadComplete] = useState(false);

  if (!isOpen) return null;

  const handleFileChange = (e) => {
    const file = e.target.files?.[0];
    setError('');
    setUploadComplete(false);
    setProgress(0);
    setVirusScanStatus('idle');

    if (!file) {
      setSelectedFile(null);
      return;
    }

    // Check file extension / MIME type
    const fileExt = file.name.substring(file.name.lastIndexOf('.')).toLowerCase();
    const isMimeValid = ALLOWED_MIME_TYPES.includes(file.type);
    const isExtValid = ALLOWED_EXTENSIONS.includes(fileExt);

    if (!isMimeValid && !isExtValid) {
      setError(
        'Invalid file type. Only PDF reports and images (PNG, JPG) up to 10MB are permitted.'
      );
      setSelectedFile(null);
      return;
    }

    // Check file size
    if (file.size > MAX_FILE_SIZE_BYTES) {
      setError('File size exceeds the 10MB limit. Please upload an optimized file.');
      setSelectedFile(null);
      return;
    }

    setSelectedFile(file);
  };

  const handleUpload = async () => {
    if (!selectedFile) {
      setError('Please select a valid report file first.');
      return;
    }

    setUploading(true);
    setError('');
    setProgress(10);
    setVirusScanStatus('idle');

    try {
      if (simulateUploadFailure) {
        throw new Error('Network error during upload transmission.');
      }

      // Simulate step-wise upload progress for feedback
      for (let p = 25; p <= 90; p += 25) {
        await new Promise((res) => setTimeout(res, 60));
        setProgress(p);
      }

      const updated = await investigationApi.uploadReport(investigation._id, selectedFile, {
        logisticsSummary,
        onProgress: (pct) => setProgress(pct),
      });

      setProgress(100);
      setVirusScanStatus('pending_scan'); // State required by prompt: virus-scan-pending state
      setUploadComplete(true);

      addToast('Report uploaded. Antivirus scanning initiated.', 'success');

      if (onUploadSuccess) {
        onUploadSuccess(updated);
      }
    } catch (err) {
      setError(err.message || 'Report upload failed. Please retry.');
    } finally {
      setUploading(false);
    }
  };

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="upload-report-title"
      className="fixed inset-0 z-50 overflow-y-auto bg-slate-900/60 backdrop-blur-sm flex items-center justify-center p-4"
    >
      <div className="bg-white rounded-2xl max-w-lg w-full p-6 shadow-2xl border border-slate-200 space-y-5 animate-in fade-in zoom-in-95 duration-200">
        {/* Header */}
        <div className="flex items-start justify-between border-b border-slate-100 pb-3">
          <div>
            <h2 id="upload-report-title" className="text-xl font-bold text-slate-900">
              Upload Diagnostic Report
            </h2>
            <p className="text-xs text-slate-500 font-telugu">
              పరిశోధనా నివేదికను అప్‌లోడ్ చేయండి (ల్యాబ్ / పాథాలజీ)
            </p>
          </div>
          <button
            onClick={onClose}
            aria-label="Close"
            className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 min-h-[44px] min-w-[44px] flex items-center justify-center"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Order Details Banner */}
        <div className="p-3 bg-slate-50 border border-slate-200 rounded-xl text-xs space-y-1">
          <div className="flex justify-between">
            <span className="font-semibold text-slate-600">Order Ref:</span>
            <span className="font-mono font-bold text-teal-800">
              {investigation?.orderNumber || investigation?._id}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-slate-600">Type:</span>
            <span className="font-bold text-slate-800 uppercase">{investigation?.type}</span>
          </div>
          <div className="flex justify-between">
            <span className="font-semibold text-slate-600">Patient:</span>
            <span className="text-slate-700">{investigation?.patient?.name || 'Assigned Patient'}</span>
          </div>
        </div>

        {error && (
          <div
            data-testid="upload-error-banner"
            className="p-3.5 rounded-xl bg-rose-50 border border-rose-200 text-xs text-rose-800 space-y-1"
          >
            <div className="flex items-center gap-2 font-bold text-rose-900">
              <AlertTriangle className="w-4 h-4 text-rose-600 flex-shrink-0" />
              <span>Upload Error</span>
            </div>
            <p>{error}</p>
          </div>
        )}

        {/* Virus Scan State Banner */}
        {virusScanStatus === 'pending_scan' && (
          <div
            data-testid="virus-scan-pending-banner"
            className="p-3.5 bg-blue-50 border border-blue-200 rounded-xl text-xs text-blue-900 flex items-center gap-3 animate-pulse"
          >
            <Clock className="w-5 h-5 text-blue-600 flex-shrink-0" />
            <div>
              <p className="font-bold">Virus scan pending...</p>
              <p className="text-[11px] text-blue-700">
                Encrypted file quarantined in private storage while automated malware verification runs.
              </p>
            </div>
          </div>
        )}

        {/* Form */}
        <div className="space-y-4 text-xs">
          {/* File Picker */}
          <div className="space-y-1.5">
            <label className="font-semibold text-slate-700 block">
              Select Report File (PDF / PNG / JPG, max 10MB) <span className="text-rose-500">*</span>:
            </label>
            <div className="border-2 border-dashed border-slate-300 rounded-xl p-4 text-center hover:border-teal-500 transition-colors bg-slate-50/50">
              <Upload className="w-8 h-8 text-slate-400 mx-auto mb-2" />
              <input
                type="file"
                id="reportFileInput"
                data-testid="report-file-input"
                accept=".pdf,.png,.jpg,.jpeg,application/pdf,image/png,image/jpeg"
                onChange={handleFileChange}
                disabled={uploading}
                className="block w-full text-xs text-slate-500 file:mr-4 file:py-2 file:px-4 file:rounded-xl file:border-0 file:text-xs file:font-semibold file:bg-teal-50 file:text-teal-700 hover:file:bg-teal-100 cursor-pointer min-h-[44px]"
              />
              {selectedFile && (
                <div className="mt-2 text-xs font-medium text-slate-700 flex items-center justify-center gap-1.5">
                  <FileCheck2 className="w-4 h-4 text-teal-600" />
                  <span>
                    {selectedFile.name} ({(selectedFile.size / 1024 / 1024).toFixed(2)} MB)
                  </span>
                </div>
              )}
            </div>
          </div>

          {/* Logistics Note */}
          <div className="space-y-1">
            <label className="font-semibold text-slate-700 block">
              Logistics & Processing Summary:
            </label>
            <textarea
              rows={2}
              value={logisticsSummary}
              onChange={(e) => setLogisticsSummary(e.target.value)}
              placeholder="e.g. Specimen received in 10% formalin, slide block examined, microscopic report attached..."
              className="w-full p-2.5 rounded-xl border border-slate-300 bg-white text-xs text-slate-800 focus:ring-2 focus:ring-teal-500"
            />
          </div>

          {/* Progress Bar */}
          {uploading && (
            <div className="space-y-1" data-testid="upload-progress-container">
              <div className="flex justify-between text-[11px] text-slate-600 font-semibold">
                <span>Uploading encrypted report...</span>
                <span>{progress}%</span>
              </div>
              <div className="w-full bg-slate-200 rounded-full h-2 overflow-hidden">
                <div
                  className="bg-brand-teal h-2 transition-all duration-200"
                  style={{ width: `${progress}%` }}
                />
              </div>
            </div>
          )}

          {/* Actions */}
          <div className="flex items-center justify-end gap-2 pt-3 border-t border-slate-100">
            <Button
              type="button"
              variant="outline"
              onClick={onClose}
              disabled={uploading}
              className="min-h-[44px]"
            >
              {uploadComplete ? 'Done' : 'Cancel'}
            </Button>

            {error && (
              <Button
                type="button"
                variant="secondary"
                onClick={handleUpload}
                disabled={uploading || !selectedFile}
                className="min-h-[44px]"
                data-testid="retry-upload-btn"
              >
                <RefreshCw className="w-4 h-4 mr-1.5" />
                Retry Upload
              </Button>
            )}

            {!uploadComplete && !error && (
              <Button
                type="button"
                variant="primary"
                onClick={handleUpload}
                disabled={uploading || !selectedFile}
                className="min-h-[44px]"
                data-testid="start-upload-btn"
              >
                {uploading ? 'Uploading...' : 'Upload & Quarantine'}
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};

export default ReportUploadModal;
