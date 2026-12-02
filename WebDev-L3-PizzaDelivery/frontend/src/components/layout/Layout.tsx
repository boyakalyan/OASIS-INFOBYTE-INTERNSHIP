import type { ReactNode } from 'react';
import { CheckCircle2, Info, AlertTriangle, X } from 'lucide-react';
import { useSocket } from '../../store/SocketContext';
import { Navbar } from './Navbar';
import { Footer } from './Footer';

export function Layout({ children }: { children: ReactNode }) {
  const { toasts, dismissToast } = useSocket();

  return (
    <div style={{ display: 'flex', flexDirection: 'column', minBlockSize: '100dvh' }}>
      <Navbar />
      <main style={{ flex: 1 }}>{children}</main>
      <Footer />

      {/* Live Toast Region */}
      {toasts.length > 0 && (
        <div
          aria-live="polite"
          style={{
            position: 'fixed',
            insetBlockEnd: '1.25rem',
            insetInlineEnd: '1.25rem',
            zIndex: 60,
            display: 'flex',
            flexDirection: 'column',
            gap: '0.6rem',
            maxInlineSize: 'min(92vw, 360px)',
          }}
        >
          {toasts.map((t) => (
            <div
              key={t.id}
              className="surface-card"
              style={{
                padding: '0.85rem 1rem',
                display: 'flex',
                alignItems: 'flex-start',
                gap: '0.65rem',
                boxShadow: 'var(--shadow-lg)',
                borderLeft: `4px solid ${
                  t.tone === 'success'
                    ? 'var(--color-green)'
                    : t.tone === 'warning'
                      ? 'var(--color-red)'
                      : 'var(--color-saffron)'
                }`,
              }}
            >
              {t.tone === 'success' ? (
                <CheckCircle2 size={18} color="var(--color-green)" style={{ flexShrink: 0, marginTop: 2 }} />
              ) : t.tone === 'warning' ? (
                <AlertTriangle size={18} color="var(--color-red)" style={{ flexShrink: 0, marginTop: 2 }} />
              ) : (
                <Info size={18} color="#B88200" style={{ flexShrink: 0, marginTop: 2 }} />
              )}
              <div style={{ flex: 1, minInlineSize: 0 }}>
                <div style={{ fontFamily: 'var(--font-ui)', fontWeight: 700, fontSize: '0.88rem' }}>{t.title}</div>
                <div style={{ fontSize: '0.82rem', color: 'var(--color-text-muted)', marginTop: '0.15rem' }}>{t.body}</div>
              </div>
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => dismissToast(t.id)}
                style={{ background: 'none', border: 'none', cursor: 'pointer', color: 'var(--color-text-muted)', padding: 2 }}
              >
                <X size={15} />
              </button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
