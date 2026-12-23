import { useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Check, Copy, ShieldCheck } from 'lucide-react';

export default function QrTicket({ token, status, title = 'Pickup Verification QR Code' }) {
  const [copied, setCopied] = useState(false);

  if (!token) return null;

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(token);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard blocked in some contexts
    }
  };

  return (
    <div className="rounded-2xl border border-[#16865B]/20 bg-[#E8F5EC]/50 p-5 text-center">
      <div className="inline-flex items-center gap-1.5 rounded-full bg-white px-3 py-1 text-xs font-semibold text-[#105C40] shadow-xs border border-[#E4EAE5]">
        <ShieldCheck className="h-3.5 w-3.5 text-[#16865B]" />
        {title}
      </div>

      <div className="mt-4 inline-block rounded-2xl bg-white p-4 shadow-xs border border-[#E4EAE5]">
        <QRCodeSVG
          value={token}
          size={168}
          level="M"
          bgColor="#FFFFFF"
          fgColor="#182B22"
        />
      </div>

      <p className="mt-3 text-xs text-[#718078] leading-relaxed">
        Present this QR code during handoff. Single-use token verified securely on backend.
      </p>

      <div className="mt-3 flex items-center justify-center gap-2">
        <code className="max-w-[215px] truncate rounded-lg bg-white px-2.5 py-1.5 font-mono text-xs text-[#182B22] border border-[#E4EAE5]">
          {token}
        </code>
        <button
          type="button"
          onClick={handleCopy}
          className="inline-flex items-center gap-1 rounded-lg bg-white px-2.5 py-1.5 text-xs font-medium text-[#182B22] border border-[#E4EAE5] hover:bg-[#E8F5EC] cursor-pointer"
        >
          {copied ? <Check className="h-3.5 w-3.5 text-[#16865B]" /> : <Copy className="h-3.5 w-3.5" />}
          {copied ? 'Copied' : 'Copy'}
        </button>
      </div>

      {status && (
        <p className="mt-2.5 text-xs font-medium text-[#718078]">
          Pickup Status: <span className="text-[#182B22] font-semibold">{status}</span>
        </p>
      )}
    </div>
  );
}
