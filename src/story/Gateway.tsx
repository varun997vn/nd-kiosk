import { useState, type FormEvent, type ReactNode } from 'react';
import { motion } from 'framer-motion';
import { AlertCircle, Delete, Lock, Unlock } from 'lucide-react';
import { LampRule, PlinthFrame } from '../components/motifs/index.ts';
import { MARK_CORNER, SwamijiMark } from '../components/ui/SwamijiMark.tsx';
import { buttonPrimary } from '../theme/recipes.ts';
import { t } from './content.ts';
import { motionTokens } from './motion.ts';

const STATIC_PASSWORD_HASH = '25eb105257015240cae3c92cd57f303dc5dd9f51d244973e19eb2cf8fddf5cae';

// SHA-256 hex via Web Crypto.
async function sha256(message: string) {
  const hashBuffer = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(message));
  return Array.from(new Uint8Array(hashBuffer))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

/**
 * Attendant-facing unlock screen, shown before the kiosk enters public mode.
 * The check is unchanged from the previous build; only the surface is the
 * new theme's. The keypad keys are 88 px so they clear the touch minimum with
 * room for an imprecise finger.
 */
export function Gateway({ onAuthenticated }: { onAuthenticated: () => void }) {
  const [password, setPassword] = useState('');
  const [error, setError] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);
  const m = motionTokens();

  const handleSubmit = async (e?: FormEvent) => {
    e?.preventDefault();
    try {
      if ((await sha256(password)) === STATIC_PASSWORD_HASH) {
        setIsSuccess(true);
        setError(false);
        // Let the unlock land before handing over.
        setTimeout(onAuthenticated, 700);
      } else {
        setError(true);
        setPassword('');
      }
    } catch (err) {
      console.error(err);
      setError(true);
    }
  };

  const press = (digit: string) => {
    if (isSuccess) return;
    setError(false);
    setPassword((prev) => prev + digit);
  };

  const keys: { key: string; label: ReactNode; ariaLabel?: string; onClick: () => void }[] = [
    ...['1', '2', '3', '4', '5', '6', '7', '8', '9'].map((n) => ({ key: n, label: n, onClick: () => press(n) })),
    { key: 'clear', label: 'C', ariaLabel: t('gateway.clear'), onClick: () => !isSuccess && (setPassword(''), setError(false)) },
    { key: '0', label: '0', onClick: () => press('0') },
    {
      key: 'del',
      label: <Delete size={28} aria-hidden="true" />,
      ariaLabel: t('gateway.backspace'),
      onClick: () => !isSuccess && setPassword((p) => p.slice(0, -1)),
    },
  ];

  return (
    <div className="sanctum absolute inset-0 grid place-items-center overflow-hidden [--lamp-x:50%] [--lamp-y:45%]">
      <SwamijiMark className={MARK_CORNER} />
      <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} transition={{ duration: m.base, ease: m.emphasis }}>
        <PlinthFrame size={54}>
          <div className="flex w-[560px] flex-col items-center gap-6 rounded-md border border-line-strong bg-surface-raised px-12 py-10 shadow-3">
            <div
              className={`grid h-20 w-20 place-items-center rounded-full border-2 ${
                isSuccess ? 'border-nature text-nature' : 'border-accent text-accent-ink'
              }`}
            >
              {isSuccess ? <Unlock size={36} aria-hidden="true" /> : <Lock size={36} aria-hidden="true" />}
            </div>

            <div className="text-center">
              <h1 className="text-headline text-ink">{t('app.title')}</h1>
              <p className="mt-2 text-body text-ink-muted">{t('gateway.prompt')}</p>
              <LampRule className="mx-auto mt-3 w-[260px]" />
            </div>

            <form onSubmit={handleSubmit} className="flex w-full flex-col gap-5">
              {/* the passcode as dots: there is no keyboard on the kiosk */}
              <div
                aria-live="polite"
                className={`flex h-[72px] items-center justify-center gap-3 rounded-md border-2 bg-surface-sunk ${error ? 'border-highlight' : 'border-line-strong'}`}
              >
                {password.split('').map((_, i) => (
                  <span key={i} className="h-4 w-4 rounded-full bg-ink" />
                ))}
              </div>

              <p role="alert" className={`flex min-h-[33px] items-center justify-center gap-2 text-body text-ink ${error ? '' : 'invisible'}`}>
                <AlertCircle size={22} className="text-highlight" aria-hidden="true" />
                {t('gateway.incorrect')}
              </p>

              <div className="grid grid-cols-3 justify-items-center gap-4">
                {keys.map(({ key, label, onClick, ariaLabel }) => (
                  <button
                    key={key}
                    type="button"
                    onClick={onClick}
                    aria-label={ariaLabel}
                    className="grid h-[88px] w-[88px] place-items-center rounded-full border-2 border-line-strong bg-surface-sunk font-display text-title font-[560] text-accent-ink shadow-1 transition-[transform,background-color] duration-fast ease-standard active:scale-[0.96] active:bg-surface-tint"
                  >
                    {label}
                  </button>
                ))}
              </div>

              <button type="submit" disabled={isSuccess} className={`${buttonPrimary} w-full`}>
                {isSuccess ? t('gateway.unlocked') : t('gateway.unlock')}
              </button>
            </form>
          </div>
        </PlinthFrame>
      </motion.div>
    </div>
  );
}
