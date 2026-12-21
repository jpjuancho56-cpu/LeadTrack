import {
  Check,
  ExternalLink,
  Instagram,
  Mail,
  MessageCircle,
  Plus,
} from "lucide-react";
import {
  buildChannelHref,
  formatShortDate,
  formatUsd,
  getFollowUpInfo,
  STATUS_META,
  STATUSES,
  type Prospect,
  type ProspectStatus,
} from "../types/prospect";
import styles from "./ProspectListView.module.css";

interface ProspectListViewProps {
  prospects: Prospect[];
  totalCount: number;
  alertDays: number;
  onSelectProspect: (prospect: Prospect) => void;
  onStatusChange: (prospect: Prospect, status: ProspectStatus) => void;
  onLogContactToday: (prospect: Prospect) => void;
  onAddNew: () => void;
  onSeedSamples: () => void;
  seeding: boolean;
  hasActiveFilters: boolean;
}

function ChannelIcon({ channel }: { channel: Prospect["channel"] }) {
  if (channel === "WhatsApp")
    return <MessageCircle size={13} aria-hidden="true" />;
  if (channel === "Instagram")
    return <Instagram size={13} aria-hidden="true" />;
  return <Mail size={13} aria-hidden="true" />;
}

export function ProspectListView({
  prospects,
  totalCount,
  alertDays,
  onSelectProspect,
  onStatusChange,
  onLogContactToday,
  onAddNew,
  onSeedSamples,
  seeding,
  hasActiveFilters,
}: ProspectListViewProps) {
  return (
    <section className={styles.container} aria-label="Planilla de prospectos">
      <div className={styles.listHeader}>
        <h2 className={styles.sectionTitle}>Prospectos</h2>
        <span className={styles.countText}>
          {hasActiveFilters
            ? `${prospects.length} de ${totalCount} registrados`
            : `${totalCount} ${totalCount === 1 ? "registrado" : "registrados"}`}
        </span>
      </div>

      {prospects.length === 0 ? (
        <div className={styles.empty}>
          <p className={styles.emptyTitle}>
            {totalCount === 0
              ? "Todavía no tenés prospectos cargados"
              : "Ningún prospecto coincide con los filtros"}
          </p>
          <p className={styles.emptySub}>
            {totalCount === 0
              ? "Agregá tu primer potencial cliente o cargá un conjunto de ejemplo basado en cabañas y complejos turísticos para probar la vista."
              : "Probá limpiar la búsqueda o cambiar el estado y el canal seleccionados."}
          </p>
          <div className={styles.emptyActions}>
            <button
              type="button"
              className={styles.primaryBtn}
              onClick={onAddNew}
            >
              <Plus size={15} aria-hidden="true" />
              Agregar prospecto
            </button>
            {totalCount === 0 && (
              <button
                type="button"
                className={styles.secondaryBtn}
                onClick={onSeedSamples}
                disabled={seeding}
              >
                {seeding ? "Cargando ejemplos..." : "Cargar 7 ejemplos"}
              </button>
            )}
          </div>
        </div>
      ) : (
        <div className={styles.rows}>
          {prospects.map((prospect) => {
            const meta = STATUS_META[prospect.status];
            const channelHref = buildChannelHref(
              prospect.channel,
              prospect.channelHandle,
            );
            const followUp = getFollowUpInfo(prospect, alertDays);
            const valueText = formatUsd(prospect.estimatedValue);
            const isWarning =
              followUp.tone === "overdue" ||
              followUp.tone === "today" ||
              followUp.tone === "stale";

            return (
              <article
                key={prospect.id}
                className={`${styles.card} ${isWarning ? styles.cardOverdue : ""}`}
              >
                <div
                  className={styles.mainInfo}
                  role="button"
                  tabIndex={0}
                  onClick={() => onSelectProspect(prospect)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter" || e.key === " ") {
                      e.preventDefault();
                      onSelectProspect(prospect);
                    }
                  }}
                >
                  <div className={styles.titleRow}>
                    <span className={styles.name}>{prospect.businessName}</span>
                    {prospect.industry && (
                      <span className={styles.value}>{prospect.industry}</span>
                    )}
                  </div>

                  <div className={styles.meta}>
                    <span>{prospect.channel}</span>
                    {prospect.location && (
                      <>
                        <span className={styles.sep} aria-hidden="true">
                          ·
                        </span>
                        <span>{prospect.location}</span>
                      </>
                    )}
                    {prospect.contactName && (
                      <>
                        <span className={styles.sep} aria-hidden="true">
                          ·
                        </span>
                        <span>{prospect.contactName}</span>
                      </>
                    )}
                    {prospect.lastContactAt && (
                      <>
                        <span className={styles.sep} aria-hidden="true">
                          ·
                        </span>
                        <span className={styles.followOk}>
                          Últ: {formatShortDate(prospect.lastContactAt)}
                        </span>
                      </>
                    )}
                    {followUp.label && (
                      <>
                        <span className={styles.sep} aria-hidden="true">
                          ·
                        </span>
                        <span
                          className={
                            followUp.tone === "overdue"
                              ? styles.followOverdue
                              : followUp.tone === "today" ||
                                  followUp.tone === "stale"
                                ? styles.followWarn
                                : styles.followOk
                          }
                        >
                          {followUp.label}
                        </span>
                      </>
                    )}
                    {prospect.status === "No interesado" &&
                      prospect.lostReason && (
                        <>
                          <span className={styles.sep} aria-hidden="true">
                            ·
                          </span>
                          <span className={styles.followOverdue}>
                            {prospect.lostReason}
                          </span>
                        </>
                      )}
                  </div>

                  {prospect.notes && (
                    <p className={styles.notePreview}>{prospect.notes}</p>
                  )}
                </div>

                <div className={styles.quickActions}>
                  {channelHref ? (
                    <a
                      href={channelHref}
                      target={
                        prospect.channel === "Email" ? undefined : "_blank"
                      }
                      rel={
                        prospect.channel === "Email"
                          ? undefined
                          : "noopener noreferrer"
                      }
                      className={`${styles.actionLink} ${
                        prospect.channel === "WhatsApp"
                          ? styles.actionWhatsApp
                          : ""
                      }`}
                      title={`Abrir ${prospect.channel}: ${prospect.channelHandle}`}
                    >
                      <ChannelIcon channel={prospect.channel} />
                      {prospect.channel === "WhatsApp"
                        ? "WA"
                        : prospect.channel === "Instagram"
                          ? "IG"
                          : "Mail"}
                    </a>
                  ) : (
                    <button
                      type="button"
                      className={styles.actionLink}
                      onClick={() => onSelectProspect(prospect)}
                      title="Agregar dato de contacto"
                    >
                      <ChannelIcon channel={prospect.channel} />
                      Cargar
                    </button>
                  )}

                  {prospect.demoUrl ? (
                    <a
                      href={prospect.demoUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className={`${styles.actionLink} ${styles.actionDemo}`}
                      title={`Abrir demo: ${prospect.demoUrl}`}
                    >
                      <ExternalLink size={12} aria-hidden="true" />
                      Demo
                    </a>
                  ) : (
                    <span
                      className={`${styles.actionLink} ${styles.actionDisabled}`}
                      aria-hidden="true"
                    >
                      <ExternalLink size={12} />
                      Demo
                    </span>
                  )}

                  <button
                    type="button"
                    className={styles.actionLink}
                    onClick={() => onLogContactToday(prospect)}
                    title="Marcar último contacto hoy y próximo seguimiento en 3 días"
                  >
                    <Check size={13} aria-hidden="true" />
                    Hoy
                  </button>
                </div>

                <div className={styles.statusCell}>
                  <select
                    className={styles.statusSelect}
                    value={prospect.status}
                    onChange={(e) =>
                      onStatusChange(prospect, e.target.value as ProspectStatus)
                    }
                    aria-label={`Estado de ${prospect.businessName}`}
                    style={{
                      color: meta.color,
                      backgroundColor: meta.bg,
                      borderColor: meta.border,
                    }}
                  >
                    {STATUSES.map((st) => (
                      <option key={st} value={st}>
                        {st}
                      </option>
                    ))}
                  </select>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <button type="button" className={styles.addFullButton} onClick={onAddNew}>
        <Plus size={16} aria-hidden="true" />
        Agregar prospecto
      </button>
    </section>
  );
}
