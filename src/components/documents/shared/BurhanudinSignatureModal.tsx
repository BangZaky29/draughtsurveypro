import React, { useEffect, useRef, useState } from 'react';
import { Eraser, PenTool, Trash2, Upload, X } from 'lucide-react';
import { useSurvey } from '../../../store/useSurveyStore';
import { StatusBadge } from '../../common/StatusBadge';

interface BurhanudinSignatureModalProps {
  open: boolean;
  onClose: () => void;
}

/**
 * Resize and compress a signature canvas or image to max 420×160 PNG (~10–30 KB)
 * so localStorage never hits the 5 MB browser quota.
 */
function compressCanvasToPng(source: HTMLCanvasElement | HTMLImageElement, maxW = 420, maxH = 160): string {
  const srcW = source instanceof HTMLCanvasElement ? source.width : source.naturalWidth || source.width;
  const srcH = source instanceof HTMLCanvasElement ? source.height : source.naturalHeight || source.height;
  const scale = Math.min(1, maxW / Math.max(1, srcW), maxH / Math.max(1, srcH));
  const targetW = Math.max(1, Math.round(srcW * scale));
  const targetH = Math.max(1, Math.round(srcH * scale));

  const out = document.createElement('canvas');
  out.width = targetW;
  out.height = targetH;
  const ctx = out.getContext('2d');
  if (ctx) {
    ctx.clearRect(0, 0, targetW, targetH);
    ctx.drawImage(source, 0, 0, targetW, targetH);
  }
  return out.toDataURL('image/png');
}

export const BurhanudinSignatureModal: React.FC<BurhanudinSignatureModalProps> = ({
  open,
  onClose
}) => {
  const { project, setBurhanudinSignaturePng, showToast } = useSurvey();
  const [mode, setMode] = useState<'draw' | 'upload'>('draw');
  const [penColor, setPenColor] = useState<'#0f172a' | '#1e3a8a'>('#0f172a');
  const [hasDrawn, setHasDrawn] = useState(false);
  const [uploadError, setUploadError] = useState('');

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const drawingRef = useRef(false);
  const lastPosRef = useRef<{ x: number; y: number } | null>(null);
  const fileRef = useRef<HTMLInputElement | null>(null);

  const currentPng = project.documents?.burhanudinSignaturePng;
  const activeSurveyorName = project.vessel.surveyorName || 'ATTENDING SURVEYOR';
  const stampUrl = `${import.meta.env.BASE_URL}assets/logo-optimus.png`;

  useEffect(() => {
    if (!open || mode !== 'draw') return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  }, [open, mode]);

  if (!open) return null;

  const getCoords = (e: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current!;
    const rect = canvas.getBoundingClientRect();
    return {
      x: ((e.clientX - rect.left) / rect.width) * canvas.width,
      y: ((e.clientY - rect.top) / rect.height) * canvas.height
    };
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLCanvasElement>) => {
    e.currentTarget.setPointerCapture(e.pointerId);
    drawingRef.current = true;
    lastPosRef.current = getCoords(e);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLCanvasElement>) => {
    if (!drawingRef.current || !lastPosRef.current) return;
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const curr = getCoords(e);
    ctx.strokeStyle = penColor;
    ctx.lineWidth = 3.2;
    ctx.lineCap = 'round';
    ctx.lineJoin = 'round';
    ctx.beginPath();
    ctx.moveTo(lastPosRef.current.x, lastPosRef.current.y);
    ctx.lineTo(curr.x, curr.y);
    ctx.stroke();
    lastPosRef.current = curr;
    setHasDrawn(true);
  };

  const handlePointerUp = () => {
    drawingRef.current = false;
    lastPosRef.current = null;
  };

  const clearCanvas = () => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    ctx.clearRect(0, 0, canvas.width, canvas.height);
    setHasDrawn(false);
  };

  const saveDrawnSignature = () => {
    const canvas = canvasRef.current;
    if (!canvas || !hasDrawn) {
      showToast('Silakan tanda tangan di kanvas terlebih dahulu.', 'warning');
      return;
    }
    const pngDataUrl = compressCanvasToPng(canvas);
    setBurhanudinSignaturePng(pngDataUrl);
    onClose();
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    setUploadError('');
    const file = e.target.files?.[0];
    if (!file) return;

    const isPng =
      file.type === 'image/png' || file.name.toLowerCase().endsWith('.png');
    if (!isPng) {
      setUploadError('File harus berformat .PNG (image/png). Format lain ditolak.');
      e.target.value = '';
      return;
    }

    if (file.size > 2 * 1024 * 1024) {
      setUploadError('Ukuran file PNG maksimal 2 MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result !== 'string' || !reader.result.startsWith('data:image/png')) {
        setUploadError('File yang dipilih bukan PNG yang valid.');
        return;
      }
      const img = new Image();
      img.onload = () => {
        const compressed = compressCanvasToPng(img);
        setBurhanudinSignaturePng(compressed);
        onClose();
      };
      img.onerror = () => {
        setUploadError('Gagal memproses gambar PNG. Coba file PNG lain.');
      };
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/50 backdrop-blur-[2px] p-0 sm:p-4 no-print"
      onClick={onClose}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-lg bg-white rounded-t-2xl sm:rounded-2xl border border-slate-200 shadow-2xl p-5 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-slate-100 pb-3">
          <div>
            <div className="flex items-center gap-2">
              <h3 className="text-sm font-bold text-slate-900">TTD Digital Surveyor</h3>
              <StatusBadge tone={currentPng ? 'success' : 'neutral'}>
                {currentPng ? 'PNG Terpasang' : 'Belum Ada'}
              </StatusBadge>
            </div>
            <p className="text-[11px] text-slate-500 mt-0.5">
              Aktif untuk <strong>{activeSurveyorName}</strong> (muncul pada kolom tanda tangan surveyor di semua dokumen A4).
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:bg-slate-100"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Mode Switcher */}
        <div className="grid grid-cols-2 gap-1 bg-slate-100 p-1 rounded-lg text-xs font-bold">
          <button
            type="button"
            onClick={() => setMode('draw')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md transition ${
              mode === 'draw' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            <PenTool className="w-3.5 h-3.5" />
            <span>TTD Online (Kanvas)</span>
          </button>
          <button
            type="button"
            onClick={() => setMode('upload')}
            className={`inline-flex items-center justify-center gap-1.5 py-1.5 rounded-md transition ${
              mode === 'upload' ? 'bg-white text-slate-900 shadow-sm' : 'text-slate-500'
            }`}
          >
            <Upload className="w-3.5 h-3.5" />
            <span>Upload File (.PNG)</span>
          </button>
        </div>

        {/* Current Preview */}
        {currentPng && (
          <div className="p-2.5 rounded-lg bg-slate-50 border border-slate-200 flex items-center justify-between gap-3">
            <div className="flex items-center gap-3">
              <div className="relative w-32 h-14 bg-white border border-slate-200 rounded flex items-center justify-center px-2">
                <img
                  src={stampUrl}
                  alt="Sample Stempel"
                  className="w-11 h-11 object-contain opacity-90 -translate-x-4 z-0"
                />
                <img
                  src={currentPng}
                  alt={`Preview TTD ${activeSurveyorName}`}
                  className="absolute z-10 max-h-12 max-w-[96px] object-contain translate-x-2"
                />
              </div>
              <span className="text-[11px] font-semibold text-slate-600">
                Preview gabungan stempel &amp; TTD aktif
              </span>
            </div>
            <button
              type="button"
              onClick={() => setBurhanudinSignaturePng(undefined)}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-rose-50 hover:bg-rose-100 text-rose-700 border border-rose-200 text-xs font-bold"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>Hapus</span>
            </button>
          </div>
        )}

        {/* Draw Mode */}
        {mode === 'draw' ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-xs">
              <div className="flex items-center gap-2">
                <span className="font-semibold text-slate-600">Warna Tinta:</span>
                <button
                  type="button"
                  onClick={() => setPenColor('#0f172a')}
                  className={`px-2 py-0.5 rounded border font-bold ${
                    penColor === '#0f172a'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-300'
                  }`}
                >
                  Hitam
                </button>
                <button
                  type="button"
                  onClick={() => setPenColor('#1e3a8a')}
                  className={`px-2 py-0.5 rounded border font-bold ${
                    penColor === '#1e3a8a'
                      ? 'bg-blue-900 text-white border-blue-900'
                      : 'bg-white text-blue-900 border-slate-300'
                  }`}
                >
                  Biru Tinta
                </button>
              </div>
              <button
                type="button"
                onClick={clearCanvas}
                className="inline-flex items-center gap-1 px-2.5 py-1 rounded bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold"
              >
                <Eraser className="w-3.5 h-3.5" />
                <span>Bersihkan</span>
              </button>
            </div>

            <div className="rounded-xl border-2 border-dashed border-slate-300 bg-white overflow-hidden">
              <canvas
                ref={canvasRef}
                width={520}
                height={180}
                onPointerDown={handlePointerDown}
                onPointerMove={handlePointerMove}
                onPointerUp={handlePointerUp}
                onPointerCancel={handlePointerUp}
                className="w-full h-40 cursor-crosshair touch-none block"
              />
            </div>

            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2 rounded-lg bg-slate-100 hover:bg-slate-200 text-slate-700 text-xs font-bold"
              >
                Tutup
              </button>
              <button
                type="button"
                onClick={saveDrawnSignature}
                className="px-4 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold"
              >
                Simpan TTD (PNG)
              </button>
            </div>
          </div>
        ) : (
          /* Upload PNG Mode */
          <div className="space-y-3">
            <div
              onClick={() => fileRef.current?.click()}
              className="p-6 rounded-xl border-2 border-dashed border-slate-300 hover:border-blue-500 bg-slate-50 hover:bg-blue-50/30 text-center cursor-pointer transition space-y-2"
            >
              <Upload className="w-7 h-7 text-slate-400 mx-auto" />
              <div className="text-xs font-bold text-slate-800">
                Klik untuk pilih file tanda tangan (.PNG)
              </div>
              <p className="text-[11px] text-slate-500">
                Hanya menerima format <strong>.png</strong> (disarankan background transparan, maks. 2 MB).
              </p>
            </div>
            <input
              ref={fileRef}
              type="file"
              accept=".png,image/png"
              onChange={handleFileUpload}
              className="hidden"
            />
            {uploadError && (
              <div className="p-2.5 rounded-lg bg-rose-50 border border-rose-200 text-xs font-bold text-rose-700">
                {uploadError}
              </div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
