import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import QrScanner from 'qr-scanner';
import { PageHeader } from '../../components/ui';

// Accepts only MUNISON gift links; any other QR content is ignored rather than opened.
export function extractGiftToken(raw: string): string | null {
  const m = /\/gift\/([A-Za-z0-9_-]{16,64})(?:[?#].*)?$/.exec(raw.trim());
  if (m) return m[1];
  return /^[A-Za-z0-9_-]{16,64}$/.test(raw.trim()) ? raw.trim() : null;
}

export default function Scan() {
  const video = useRef<HTMLVideoElement>(null);
  const nav = useNavigate();
  const [status, setStatus] = useState<'starting' | 'scanning' | 'denied' | 'unavailable'>('starting');
  const [manual, setManual] = useState('');
  const [hint, setHint] = useState<string | null>(null);

  useEffect(() => {
    if (!video.current) return;
    const scanner = new QrScanner(
      video.current,
      (res) => {
        const token = extractGiftToken(res.data);
        if (token) {
          scanner.stop();
          nav(`/gift/${token}`);
        } else setHint('That QR code isn’t a MUNISON gift.');
      },
      { highlightScanRegion: true, highlightCodeOutline: true, returnDetailedScanResult: true },
    );
    scanner
      .start()
      .then(() => setStatus('scanning'))
      .catch((e: unknown) => setStatus(String(e).toLowerCase().includes('permission') || String(e).includes('NotAllowed') ? 'denied' : 'unavailable'));
    return () => {
      scanner.stop();
      scanner.destroy();
    };
  }, [nav]);

  return (
    <div className="space-y-5">
      <PageHeader back="/spread" kicker="Pass It On" title="Scan a gift">
        You can also just use your phone’s normal camera app; MUNISON opens in the browser.
      </PageHeader>
      <div className="relative overflow-hidden rounded-3xl bg-forest-2">
        <video ref={video} className="aspect-square w-full object-cover" muted playsInline />
        {status !== 'scanning' && (
          <div className="absolute inset-0 grid place-items-center p-6 text-center text-cream">
            {status === 'starting' && 'Starting camera…'}
            {status === 'denied' && 'Camera permission was denied. Paste the gift link below instead, or allow the camera in your browser settings.'}
            {status === 'unavailable' && 'No camera available here. Paste the gift link below.'}
          </div>
        )}
      </div>
      {hint && <p className="text-sm text-rose">{hint}</p>}
      <form
        className="flex gap-2"
        onSubmit={(e) => {
          e.preventDefault();
          const t = extractGiftToken(manual);
          if (t) nav(`/gift/${t}`);
          else setHint('That doesn’t look like a MUNISON gift link.');
        }}
      >
        <input className="input" placeholder="Paste a gift link" value={manual} onChange={(e) => setManual(e.target.value)} aria-label="Gift link" />
        <button className="btn-primary shrink-0">Open</button>
      </form>
    </div>
  );
}
