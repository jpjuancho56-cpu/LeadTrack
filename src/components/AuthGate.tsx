import { LogIn } from 'lucide-react';
import styles from './AuthGate.module.css';

interface AuthGateProps {
  onSignIn: () => void;
  loading: boolean;
  error: string | null;
}

const PREVIEW_ITEMS = [
  {
    name: 'Complejo Las Palmeras',
    meta: 'WhatsApp · Punta del Diablo',
    status: 'Demo enviada',
    color: '#fbbf24',
  },
  {
    name: 'Cabañas Cero Stress',
    meta: 'WhatsApp · La Paloma',
    status: 'Propuesta enviada',
    color: '#fb923c',
  },
  {
    name: 'Apart Sol & Arena',
    meta: 'Instagram · Atlántida',
    status: 'Cliente',
    color: '#34d399',
  },
];

export function AuthGate({ onSignIn, loading, error }: AuthGateProps) {
  return (
    <main className={styles.screen}>
      <section className={styles.layout}>
        <div className={styles.intro}>
          <span className={styles.eyebrow}>Planilla comercial y embudo</span>
          <h1 className={styles.title}>Sistema de prospección: medir para saber qué falla</h1>
          <p className={styles.subtitle}>
            Registrá cada negocio, accedé directo por WhatsApp, Instagram o Email, guardá el enlace
            de tu demo y detectá cuántos días pasaron desde el último seguimiento.
          </p>

          <div className={styles.actions}>
            <button
              type="button"
              className={styles.signInButton}
              onClick={onSignIn}
              disabled={loading}
            >
              <LogIn size={16} aria-hidden="true" />
              {loading ? 'Ingresando...' : 'Entrar con Google'}
            </button>
            <span className={styles.hint}>
              Tus prospectos quedan guardados de forma privada en tu cuenta.
            </span>
            {error && (
              <div className={styles.errorBox} role="alert">
                {error}
              </div>
            )}
          </div>
        </div>

        <aside className={styles.preview} aria-label="Vista previa del sistema">
          <div className={styles.previewHeader}>
            <span>Prospectos</span>
            <span>Vista lista y Kanban</span>
          </div>

          {PREVIEW_ITEMS.map((item) => (
            <div key={item.name} className={styles.previewRow}>
              <div>
                <div className={styles.previewName}>{item.name}</div>
                <div className={styles.previewMeta}>{item.meta}</div>
              </div>
              <span className={styles.previewStatus} style={{ color: item.color }}>
                {item.status}
              </span>
            </div>
          ))}

          <div className={styles.previewSummary}>
            <div className={styles.previewStat}>
              <span className={styles.previewStatValue}>7</span>
              <span className={styles.previewStatLabel}>Estados</span>
            </div>
            <div className={styles.previewStat}>
              <span className={styles.previewStatValue}>3</span>
              <span className={styles.previewStatLabel}>Canales</span>
            </div>
            <div className={styles.previewStat}>
              <span className={styles.previewStatValue}>1 clic</span>
              <span className={styles.previewStatLabel}>WA / IG / Demo</span>
            </div>
          </div>
        </aside>
      </section>
    </main>
  );
}
