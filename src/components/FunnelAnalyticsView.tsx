import { CHANNELS, STATUS_META, type Prospect, type ProspectStatus } from '../types/prospect';
import styles from './FunnelAnalyticsView.module.css';

interface FunnelAnalyticsViewProps {
  prospects: Prospect[];
}

const STAGE_ORDER: ProspectStatus[] = [
  'Contactado',
  'Respondió',
  'Demo enviada',
  'Propuesta enviada',
  'Cliente',
];

function reachedStage(status: ProspectStatus, stage: ProspectStatus): boolean {
  if (status === 'No interesado' || status === 'Por contactar') return false;
  const currentIdx = STAGE_ORDER.indexOf(status);
  const targetIdx = STAGE_ORDER.indexOf(stage);
  return currentIdx >= targetIdx;
}

export function FunnelAnalyticsView({ prospects }: FunnelAnalyticsViewProps) {
  const total = prospects.length;

  const funnelStages = [
    {
      label: 'Total registrados',
      count: total,
      color: '#94a3b8',
    },
    ...STAGE_ORDER.map((stage) => ({
      label: stage,
      // Quien pasó a Cliente/Propuesta/Demo ya superó las etapas anteriores
      count: prospects.filter((p) => reachedStage(p.status, stage)).length,
      color: STATUS_META[stage].color,
    })),
  ];

  const lostProspects = prospects.filter((p) => p.status === 'No interesado');
  const reasonMap = new Map<string, number>();
  lostProspects.forEach((p) => {
    const key = p.lostReason.trim() || 'Sin especificar';
    reasonMap.set(key, (reasonMap.get(key) ?? 0) + 1);
  });
  const reasonBreakdown = Array.from(reasonMap.entries()).sort((a, b) => b[1] - a[1]);

  const channelStats = CHANNELS.map((channel) => {
    const pool = prospects.filter((p) => p.channel === channel);
    const contacted = pool.filter((p) => p.status !== 'Por contactar').length;
    const replied = pool.filter((p) =>
      ['Respondió', 'Demo enviada', 'Propuesta enviada', 'Cliente'].includes(p.status)
    ).length;
    const demos = pool.filter((p) =>
      ['Demo enviada', 'Propuesta enviada', 'Cliente'].includes(p.status)
    ).length;
    const clients = pool.filter((p) => p.status === 'Cliente').length;
    const responseRate = contacted > 0 ? (replied / contacted) * 100 : 0;
    const closeRate = contacted > 0 ? (clients / contacted) * 100 : 0;

    return { channel, total: pool.length, contacted, replied, demos, clients, responseRate, closeRate };
  });

  if (total === 0) {
    return (
      <section className={styles.panel}>
        <h2 className={styles.panelTitle}>Embudo y diagnóstico</h2>
        <p className={styles.emptyText}>
          Cuando cargues prospectos vas a poder ver en qué etapa se frenan, qué canal responde mejor
          y por qué se descartan oportunidades.
        </p>
      </section>
    );
  }

  return (
    <section className={styles.wrapper} aria-label="Análisis del embudo">
      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Embudo acumulado</h2>
          <p className={styles.panelSub}>
            Porcentaje respecto al total para detectar dónde se corta el avance.
          </p>
        </div>

        <div className={styles.funnelList}>
          {funnelStages.map((stage, idx) => {
            const pct = total > 0 ? (stage.count / total) * 100 : 0;
            const prevCount = idx > 0 ? funnelStages[idx - 1].count : stage.count;
            const stepPct = idx > 0 && prevCount > 0 ? (stage.count / prevCount) * 100 : null;

            return (
              <div key={stage.label} className={styles.funnelRow}>
                <div className={styles.funnelMeta}>
                  <span className={styles.funnelLabel}>{stage.label}</span>
                  <span className={styles.funnelNumbers}>
                    {stage.count} ({pct.toFixed(0)}%)
                    {stepPct !== null ? ` · paso ${stepPct.toFixed(0)}%` : ''}
                  </span>
                </div>
                <div className={styles.track}>
                  <div
                    className={styles.fill}
                    style={{
                      width: `${Math.max(stage.count > 0 ? 3 : 0, pct)}%`,
                      backgroundColor: stage.color,
                    }}
                  />
                </div>
              </div>
            );
          })}
        </div>
      </div>

      <div className={styles.panel}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Motivos de descarte</h2>
          <p className={styles.panelSub}>
            Registrá el motivo al marcar un prospecto como No interesado.
          </p>
        </div>

        {reasonBreakdown.length === 0 ? (
          <p className={styles.emptyText}>No hay prospectos descartados todavía.</p>
        ) : (
          <div className={styles.funnelList}>
            {reasonBreakdown.map(([reason, count]) => {
              const pct = (count / lostProspects.length) * 100;
              return (
                <div key={reason} className={styles.funnelRow}>
                  <div className={styles.funnelMeta}>
                    <span className={styles.funnelLabel}>{reason}</span>
                    <span className={styles.funnelNumbers}>
                      {count} ({pct.toFixed(0)}%)
                    </span>
                  </div>
                  <div className={styles.track}>
                    <div
                      className={styles.fill}
                      style={{
                        width: `${Math.max(6, pct)}%`,
                        backgroundColor: STATUS_META['No interesado'].color,
                      }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      <div className={`${styles.panel} ${styles.fullWidth}`}>
        <div className={styles.panelHeader}>
          <h2 className={styles.panelTitle}>Rendimiento por canal</h2>
          <p className={styles.panelSub}>
            Compará qué canal genera más respuestas y cierres sobre prospectos contactados.
          </p>
        </div>

        <div className={styles.tableWrap}>
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Canal</th>
                <th>Total</th>
                <th>Contactados</th>
                <th>Respondieron</th>
                <th>% Respuesta</th>
                <th>Demos</th>
                <th>Clientes</th>
                <th>% Cierre</th>
              </tr>
            </thead>
            <tbody>
              {channelStats.map((row) => (
                <tr key={row.channel}>
                  <td>{row.channel}</td>
                  <td>{row.total}</td>
                  <td>{row.contacted}</td>
                  <td>{row.replied}</td>
                  <td>{row.responseRate.toFixed(1)}%</td>
                  <td>{row.demos}</td>
                  <td>{row.clients}</td>
                  <td>{row.closeRate.toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </section>
  );
}
