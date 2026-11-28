import { useEffect, useState } from 'react';
import { WaveMark } from './Brand';
import { Icon, type IconName } from './NavIcons';

const KEY = 'munison-welcomed';

const STEPS: { icon: IconName; title: string; body: string; color: string }[] = [
  { icon: 'discover', title: 'Good things are happening', body: 'Read real, sourced good news from Munich. Each story comes with a small, free way to do a little good yourself.', color: 'bg-gold/25' },
  { icon: 'spread', title: 'Leave a Spark', body: 'Did something kind, or saw something lovely? Pin it on the city map, send a kind word to a stranger, or pass a gift on with a QR code.', color: 'bg-rose/20' },
  { icon: 'listen', title: 'Hear it grow', body: 'Every Spark becomes a little melody. Yours grow into your own song, and together they become the City Heartbeat.', color: 'bg-sky/20' },
];

export function openWelcome() {
  window.dispatchEvent(new Event('munison:welcome'));
}

// Three short steps on the first visit; skippable and reopenable from Discover.
export function Welcome() {
  const [open, setOpen] = useState(() => {
    try {
      return localStorage.getItem(KEY) !== '1' && !location.pathname.startsWith('/gift/');
    } catch {
      return false;
    }
  });
  const [step, setStep] = useState(0);

  useEffect(() => {
    const show = () => {
      setStep(0);
      setOpen(true);
    };
    window.addEventListener('munison:welcome', show);
    return () => window.removeEventListener('munison:welcome', show);
  }, []);

  useEffect(() => {
    if (!open) return;
    const k = (e: KeyboardEvent) => e.key === 'Escape' && close();
    window.addEventListener('keydown', k);
    return () => window.removeEventListener('keydown', k);
  });

  function close() {
    setOpen(false);
    try {
      localStorage.setItem(KEY, '1');
    } catch {
      /* shows again next visit */
    }
  }

  if (!open) return null;
  const s = STEPS[step];
  const last = step === STEPS.length - 1;
  return (
    <div className="fixed inset-0 z-[1400] flex items-end justify-center bg-forest-2/50 p-0 backdrop-blur-sm md:items-center md:p-6" role="dialog" aria-modal="true" aria-label="Welcome to munison">
      <div className="sheet-in w-full max-w-md rounded-t-[2rem] bg-cream p-6 pb-[calc(1.5rem+var(--safe-bottom))] shadow-2xl md:rounded-[2rem]">
        <div className="mb-5 flex items-center justify-between">
          <WaveMark className="h-7 w-auto" />
          <button className="text-sm font-semibold text-muted hover:text-forest" onClick={close}>
            Skip
          </button>
        </div>
        <div key={step} className="sheet-in space-y-3">
          <div className={`grid h-16 w-16 place-items-center rounded-3xl text-forest ${s.color}`}>
            <Icon name={s.icon} className="h-8 w-8" />
          </div>
          <p className="text-xs font-semibold tracking-[0.18em] text-gold-2 uppercase">
            Step {step + 1} of {STEPS.length}
          </p>
          <h2 className="font-display text-3xl leading-tight font-bold text-forest">{s.title}</h2>
          <p className="text-ink/80">{s.body}</p>
        </div>
        <div className="mt-6 flex items-center justify-between gap-3">
          <div className="flex gap-1.5" aria-hidden>
            {STEPS.map((_, i) => (
              <span key={i} className={`h-2 rounded-full transition-all ${i === step ? 'w-6 bg-forest' : 'w-2 bg-forest/20'}`} />
            ))}
          </div>
          <div className="flex gap-2">
            {step > 0 && (
              <button className="btn-ghost" onClick={() => setStep(step - 1)}>
                Back
              </button>
            )}
            <button className={last ? 'btn-gold' : 'btn-primary'} onClick={() => (last ? close() : setStep(step + 1))}>
              {last ? 'Let’s go' : 'Next'}
            </button>
          </div>
        </div>
        <p className="mt-4 text-center text-xs text-muted">No account needed. Nothing is shared publicly unless you choose to.</p>
      </div>
    </div>
  );
}
