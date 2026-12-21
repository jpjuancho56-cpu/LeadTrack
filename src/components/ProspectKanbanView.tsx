import { useState, type DragEvent } from 'react';
import { ExternalLink, Instagram, Mail, MessageCircle } from 'lucide-react';
import {
  buildChannelHref,
  formatUsd,
  getFollowUpInfo,
  STATUS_META,
  STATUSES,
  type Prospect,
  type ProspectStatus,
} from '../types/prospect';
import styles from './ProspectKanbanView.module.css';

interface ProspectKanbanViewProps {
  prospects: Prospect[];
  alertDays: number;
  onSelectProspect: (prospect: Prospect) => void;
  onStatusChange: (prospect: Prospect, status: ProspectStatus) => void;
}

export function ProspectKanbanView({
  prospects,
  alertDays,
  onSelectProspect,
  onStatusChange,
}: ProspectKanbanViewProps) {
  const [draggingId, setDraggingId] = useState<string | null>(null);
  const [dragOverStatus, setDragOverStatus] = useState<ProspectStatus | null>(null);

  const handleDragStart = (e: DragEvent<HTMLElement>, prospectId: string) => {
    setDraggingId(prospectId);
    e.dataTransfer.setData('text/plain', prospectId);
    e.dataTransfer.effectAllowed = 'move';
  };

  const handleDragEnd = () => {
    setDraggingId(null);
    setDragOverStatus(null);
  };

  const handleDragOver = (e: DragEvent<HTMLElement>, status: ProspectStatus) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
    if (dragOverStatus !== status) {
      setDragOverStatus(status);
    }
  };

  const handleDrop = (e: DragEvent<HTMLElement>, targetStatus: ProspectStatus) => {
    e.preventDefault();
    const id = e.dataTransfer.getData('text/plain') || draggingId;
    setDragOverStatus(null);
    setDraggingId(null);
    if (!id) return;
    const found = prospects.find((p) => p.id === id);
    if (found && found.status !== targetStatus) {
      onStatusChange(found, targetStatus);
    }
  };

  return (
    <section className={styles.boardWrap} aria-label="Tablero Kanban por estado">
      <p className={styles.hint}>
        Arrastrá cada tarjeta entre columnas o usá el selector inferior para cambiar su estado.
      </p>

      <div className={styles.board}>
        {STATUSES.map((status) => {
          const meta = STATUS_META[status];
          const items = prospects.filter((p) => p.status === status);
          const colTotal = items.reduce((sum, p) => sum + (p.estimatedValue || 0), 0);
          const isOver = dragOverStatus === status;

          return (
            <div
              key={status}
              className={`${styles.column} ${isOver ? styles.columnDragOver : ''}`}
              onDragOver={(e) => handleDragOver(e, status)}
              onDragLeave={() => {
                if (dragOverStatus === status) setDragOverStatus(null);
              }}
              onDrop={(e) => handleDrop(e, status)}
            >
              <div className={styles.colHeader}>
                <div className={styles.colTitleGroup}>
                  <span className={styles.colTitle} style={{ color: meta.color }}>
                    {meta.shortLabel}
                  </span>
                  <span className={styles.colCount}>{items.length}</span>
                </div>
                {colTotal > 0 && <span className={styles.colValue}>{formatUsd(colTotal)}</span>}
              </div>

              <div className={styles.cards}>
                {items.length === 0 ? (
                  <div className={styles.emptyCol}>Sin prospectos</div>
                ) : (
                  items.map((prospect) => {
                    const channelHref = buildChannelHref(prospect.channel, prospect.channelHandle);
                    const followUp = getFollowUpInfo(prospect, alertDays);
                    const isWarn =
                      followUp.tone === 'overdue' ||
                      followUp.tone === 'today' ||
                      followUp.tone === 'stale';

                    return (
                      <article
                        key={prospect.id}
                        draggable
                        onDragStart={(e) => handleDragStart(e, prospect.id)}
                        onDragEnd={handleDragEnd}
                        className={`${styles.card} ${
                          draggingId === prospect.id ? styles.cardDragging : ''
                        } ${isWarn ? styles.cardWarn : ''}`}
                      >
                        <div
                          className={styles.cardTop}
                          role="button"
                          tabIndex={0}
                          onClick={() => onSelectProspect(prospect)}
                          onKeyDown={(e) => {
                            if (e.key === 'Enter' || e.key === ' ') {
                              e.preventDefault();
                              onSelectProspect(prospect);
                            }
                          }}
                        >
                          <div className={styles.cardName}>{prospect.businessName}</div>
                          <div className={styles.cardMeta}>
                            {prospect.channel}
                            {prospect.location ? ` · ${prospect.location}` : ''}
                          </div>
                          {prospect.estimatedValue > 0 && (
                            <div className={styles.cardValue}>
                              {formatUsd(prospect.estimatedValue)}
                            </div>
                          )}
                          {followUp.label && isWarn && (
                            <div
                              className={
                                followUp.tone === 'overdue'
                                  ? styles.cardOverdue
                                  : styles.cardAlert
                              }
                            >
                              {followUp.label}
                            </div>
                          )}
                          {prospect.status === 'No interesado' && prospect.lostReason && (
                            <div className={styles.cardOverdue}>{prospect.lostReason}</div>
                          )}
                          {prospect.notes && (
                            <p className={styles.cardNote}>{prospect.notes}</p>
                          )}
                        </div>

                        <div className={styles.cardFooter}>
                          <div className={styles.quickLinks}>
                            {channelHref && (
                              <a
                                href={channelHref}
                                target={prospect.channel === 'Email' ? undefined : '_blank'}
                                rel={prospect.channel === 'Email' ? undefined : 'noopener noreferrer'}
                                className={styles.miniLink}
                                title={`Abrir ${prospect.channel}`}
                              >
                                {prospect.channel === 'WhatsApp' && <MessageCircle size={11} />}
                                {prospect.channel === 'Instagram' && <Instagram size={11} />}
                                {prospect.channel === 'Email' && <Mail size={11} />}
                              </a>
                            )}
                            {prospect.demoUrl && (
                              <a
                                href={prospect.demoUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className={`${styles.miniLink} ${styles.miniDemo}`}
                                title="Abrir demo"
                              >
                                <ExternalLink size={11} />
                              </a>
                            )}
                          </div>

                          <select
                            className={styles.moveSelect}
                            value={prospect.status}
                            onChange={(e) =>
                              onStatusChange(prospect, e.target.value as ProspectStatus)
                            }
                            aria-label={`Mover ${prospect.businessName} a otro estado`}
                          >
                            {STATUSES.map((st) => (
                              <option key={st} value={st}>
                                {STATUS_META[st].shortLabel}
                              </option>
                            ))}
                          </select>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>
            </div>
          );
        })}
      </div>
    </section>
  );
}
