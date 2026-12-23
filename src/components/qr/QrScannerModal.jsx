import { useEffect, useId, useState } from 'react';
import { Html5Qrcode } from 'html5-qrcode';
import { Camera, CheckCircle2, KeyRound } from 'lucide-react';
import Modal from '../ui/Modal';
import Button from '../ui/Button';

export default function QrScannerModal({ isOpen, onClose, onVerifyToken, busy = false }) {
  const scannerId = useId().replace(/:/g, '');
  const [manualToken, setManualToken] = useState('');
  const [cameraActive, setCameraActive] = useState(false);
  const [cameraError, setCameraError] = useState('');

  useEffect(() => {
    if (!isOpen || !cameraActive) return undefined;

    let scanner = null;
    let cancelled = false;

    async function startScanner() {
      setCameraError('');
      try {
        scanner = new Html5Qrcode(`qr-reader-${scannerId}`);
        await scanner.start(
          { facingMode: 'environment' },
          { fps: 10, qrbox: { width: 220, height: 220 } },
          async (decodedText) => {
            if (cancelled) return;
            cancelled = true;
            setCameraActive(false);
            try {
              await scanner.stop();
            } catch {
              // ignore stop error
            }
            onVerifyToken(decodedText.trim());
          },
          () => {}
        );
      } catch (err) {
        setCameraError(
          err?.message || 'Unable to access camera. You can enter the pickup QR token below.'
        );
        setCameraActive(false);
      }
    }

    startScanner();

    return () => {
      cancelled = true;
      if (scanner && scanner.isScanning) {
        scanner.stop().catch(() => {});
      }
    };
  }, [isOpen, cameraActive, scannerId, onVerifyToken]);

  const handleManualSubmit = (e) => {
    e.preventDefault();
    if (!manualToken.trim()) return;
    onVerifyToken(manualToken.trim());
  };

  return (
    <Modal
      isOpen={isOpen}
      onClose={() => {
        setCameraActive(false);
        onClose();
      }}
      title="Verify Pickup QR Code"
      subtitle="Scan the single-use pickup QR code or paste the verification token."
    >
      <div className="space-y-4">
        {!cameraActive ? (
          <button
            type="button"
            onClick={() => setCameraActive(true)}
            className="flex w-full items-center justify-center gap-2 rounded-xl border-2 border-dashed border-[#16865B]/35 bg-[#E8F5EC]/55 px-4 py-5 text-sm font-semibold text-[#105C40] hover:bg-[#E8F5EC] transition-colors cursor-pointer"
          >
            <Camera className="h-5 w-5" />
            Scan QR Code with Camera
          </button>
        ) : (
          <div className="space-y-2">
            <div
              id={`qr-reader-${scannerId}`}
              className="overflow-hidden rounded-xl border border-[#E4EAE5]"
            />
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={() => setCameraActive(false)}
            >
              Stop Camera
            </Button>
          </div>
        )}

        {cameraError && (
          <p className="rounded-xl bg-amber-50 p-3 text-xs text-amber-900 border border-[#F2A65A]/45">
            {cameraError}
          </p>
        )}

        <div className="relative flex items-center py-1">
          <div className="flex-grow border-t border-[#E4EAE5]" />
          <span className="mx-3 text-[11px] font-semibold uppercase tracking-wider text-[#718078]">
            Or enter token
          </span>
          <div className="flex-grow border-t border-[#E4EAE5]" />
        </div>

        <form onSubmit={handleManualSubmit} className="space-y-3">
          <div>
            <label className="mb-1.5 block text-xs font-semibold text-[#182B22]">
              Pickup Verification Token
            </label>
            <div className="relative">
              <KeyRound className="pointer-events-none absolute left-3.5 top-1/2 -translate-y-1/2 h-4 w-4 text-[#718078]" />
              <input
                type="text"
                value={manualToken}
                onChange={(e) => setManualToken(e.target.value)}
                placeholder="Paste QR token here..."
                className="foodloop-input py-2.5 pl-10 pr-3.5 text-sm"
                required
              />
            </div>
          </div>

          <Button
            type="submit"
            loading={busy}
            disabled={!manualToken.trim()}
            icon={CheckCircle2}
            className="w-full"
          >
            {busy ? 'Verifying on Backend...' : 'Confirm Food Collection'}
          </Button>
        </form>
      </div>
    </Modal>
  );
}
