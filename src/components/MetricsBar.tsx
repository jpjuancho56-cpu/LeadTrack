import { formatUsd, getFollowUpInfo, isClosedThisMonth, type Prospect, type ProspectStatus } from '../types/prospect';
import styles from './MetricsBar.module.css';

interface MetricsBarProps {
  prospects: Prospect[];
  alertDays: number;
  onlyPendingActive: boolean;
  onFilterByStatus: (status: ProspectStatus | 'all') => void;
  onTogglePendingOnly: () => void;
}

export function MetricsBar({
  prospects,
  alertDays,
  onlyPendingActive,
  onFilterByStatus,
  onTogglePendingOnly,
}: MetricsBarProps) {
  const total = prospects.length;
  const todoCount = prospects.filter((p) => p.status === 'Por contactar').length;
  const demoCount = prospects.filter((p) => p.status === 'Demo enviada').length;
  const proposalCount = prospects.filter((p) => p.status === 'Propuesta enviada').length;
  const closedThisMonthList = prospects.filter(isClosedThisMonth);
  const closedThisMonth = closedThisMonthList.length;
  const closedThisMonthValue = closedThisMonthList.reduce((acc, p) => acc + (p.estimatedValue || 0), 0);

  const totalClients = prospects.filter((p) => p.status === 'Cliente').length;
  const contactedPool = prospects.filter((p) => p.status !== 'Por contactar').length;
  const conversionRate = contactedPool > 0 ? (totalClients / contactedPool) * 100 : 0;

  const pendingFollowUps = prospects.filter((p) => getFollowUpInfo(p, alertDays).needsAction).length;

  return (
    <section className={styles.wrapper} aria-label="Métricas resumen">
      <div className={styles.grid}>
        <button
          type="button"
          className={`${styles.cell} ${styles.clickable}`}
          onClick={() => onFilterByStatus('all')}
          title="Ver todos los prospectos"
        >
          <span className={styles.label}>Total de prospectos</span>
          <div className={styles.valueRow}>
            <span className={styles.value}>{total}</span>
            <span className={styles.sub}>{todoCount} por contactar</span>
          </div>
        </button>

        <button
          type="button"
          className={`${styles.cell} ${styles.clickable}`}
          onClick={() => onFilterByStatus('Demo enviada')}
          title="Filtrar por Demo enviada"
        >
          <span className={styles.label}>Demo enviada</span>
          <div className={styles.valueRow}>
            <span className={`${styles.value} ${styles.valueDemo}`}>{demoCount}</span>
            <span className={styles.sub}>{proposalCount} en propuesta</span>
          </div>
        </button>

        <button
          type="button"
          className={`${styles.cell} ${styles.clickable}`}
          onClick={() => onFilterByStatus('Cliente')}
          title="Filtrar por clientes cerrados"
        >
          <span className={styles.label}>Cerrados este mes</span>
          <div className={styles.valueRow}>
            <span className={`${styles.value} ${styles.valueClient}`}>{closedThisMonth}</span>
            <span className={styles.sub}>
              {closedThisMonthValue > 0 ? formatUsd(closedThisMonthValue) : `${totalClients} clientes total`}
            </span>
          </div>
        </button>

        <div className={styles.cell}>
          <span className={styles.label}>Tasa de conversión</span>
          <div className={styles.valueRow}>
            <span className={`${styles.value} ${styles.valueAccent}`}>
              {conversionRate.toFixed(1)}%
            </span>
            <span className={styles.sub}>
              {totalClients}/{contactedPool} contactados
            </span>
          </div>
        </div>
      </div>

      {pendingFollowUps > 0 && (
        <div className={styles.alertRow} role="status">
          <span>
            Tenés <strong>{pendingFollowUps}</strong>{' '}
            {pendingFollowUps === 1 ? 'prospecto que necesita' : 'prospectos que necesitan'}{' '}
            seguimiento hoy o llevan más de {alertDays} días sin contacto.
          </span>
          <button
            type="button"
            className={styles.alertButton}
            onClick={onTogglePendingOnly}
          >
            {onlyPendingActive ? 'Mostrar todos' : 'Ver pendientes'}
          </button>
        </div>
      )}
    </section>
  );
}
