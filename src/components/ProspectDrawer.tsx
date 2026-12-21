import { useEffect, useState, type FormEvent } from "react";
import {
  CalendarCheck,
  ExternalLink,
  Instagram,
  Mail,
  MessageCircle,
  Trash2,
  X,
} from "lucide-react";
import { validateDraft } from "../lib/prospectsService";
import {
  addDaysIso,
  buildChannelHref,
  CHANNELS,
  getEmptyDraft,
  INDUSTRY,
  LOST_REASONS,
  normalizeSafeUrl,
  PROSPECT_LIMITS,
  ProspectIndustry,
  STATUS_META,
  STATUSES,
  todayIso,
  type Prospect,
  type ProspectChannel,
  type ProspectDraft,
  type ProspectStatus,
} from "../types/prospect";
import styles from "./ProspectDrawer.module.css";

interface ProspectDrawerProps {
  open: boolean;
  prospect: Prospect | null;
  onClose: () => void;
  onSave: (draft: ProspectDraft, existingId?: string) => Promise<void>;
  onDelete: (id: string) => Promise<void>;
}

export function ProspectDrawer({
  open,
  prospect,
  onClose,
  onSave,
  onDelete,
}: ProspectDrawerProps) {
  const [draft, setDraft] = useState<ProspectDraft>(getEmptyDraft());
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);
  const [confirmDelete, setConfirmDelete] = useState(false);

  useEffect(() => {
    if (!open) return;
    setError(null);
    setConfirmDelete(false);
    if (prospect) {
      setDraft({
        businessName: prospect.businessName,
        industry: prospect.industry,
        contactName: prospect.contactName,
        location: prospect.location,
        channel: prospect.channel,
        channelHandle: prospect.channelHandle,
        status: prospect.status,
        demoUrl: prospect.demoUrl,
        currentWebUrl: prospect.currentWebUrl,
        estimatedValue: prospect.estimatedValue || 0,
        lostReason: prospect.lostReason,
        lastContactAt: prospect.lastContactAt,
        nextFollowUpAt: prospect.nextFollowUpAt,
        closedAt: prospect.closedAt,
        notes: prospect.notes,
      });
    } else {
      setDraft(getEmptyDraft("WhatsApp"));
    }
  }, [open, prospect]);

  useEffect(() => {
    if (!open) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [open, onClose]);

  if (!open) return null;

  const channelHref = buildChannelHref(draft.channel, draft.channelHandle);
  const demoSafeHref = draft.demoUrl.trim()
    ? normalizeSafeUrl(draft.demoUrl)
    : "";
  const currentWebSafeHref = draft.currentWebUrl.trim()
    ? normalizeSafeUrl(draft.currentWebUrl)
    : "";

  const handleField = <K extends keyof ProspectDraft>(
    key: K,
    value: ProspectDraft[K],
  ) => {
    console.log(key, value);
    setDraft((prev) => ({ ...prev, [key]: value }));
    if (error) setError(null);
  };

  const handleStampContactToday = () => {
    const today = todayIso();
    setDraft((prev) => ({
      ...prev,
      lastContactAt: today,
      nextFollowUpAt:
        prev.status === "Cliente" || prev.status === "No interesado"
          ? ""
          : addDaysIso(today, 3),
    }));
  };

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    const validationError = validateDraft(draft);
    if (validationError) {
      setError(validationError);
      return;
    }
    setSaving(true);
    setError(null);
    try {
      await onSave(draft, prospect?.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error ? err.message : "No se pudo guardar el prospecto.",
      );
    } finally {
      setSaving(false);
    }
  };

  const handleDelete = async () => {
    if (!prospect) return;
    setSaving(true);
    try {
      await onDelete(prospect.id);
      onClose();
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "No se pudo eliminar el prospecto.",
      );
      setSaving(false);
    }
  };

  const handlePlaceholder =
    draft.channel === "WhatsApp"
      ? "59899123456"
      : draft.channel === "Instagram"
        ? "@usuario"
        : "contacto@negocio.com";

  const statusMeta = STATUS_META[draft.status];

  return (
    <div
      className={styles.overlay}
      role="dialog"
      aria-modal="true"
      aria-labelledby="drawer-title"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <form className={styles.drawer} onSubmit={handleSubmit}>
        <div className={styles.header}>
          <div className={styles.titleGroup}>
            <h2 id="drawer-title" className={styles.title}>
              {prospect
                ? draft.businessName || "Editar prospecto"
                : "Nuevo prospecto"}
            </h2>
            <span className={styles.subtitle}>
              {prospect
                ? statusMeta.description
                : "Completá los datos clave para hacer seguimiento"}
            </span>
          </div>
          <button
            type="button"
            className={styles.closeBtn}
            onClick={onClose}
            aria-label="Cerrar panel"
          >
            <X size={18} />
          </button>
        </div>

        <div className={styles.body}>
          {(channelHref || demoSafeHref || currentWebSafeHref || prospect) && (
            <div className={styles.quickBar}>
              {channelHref && (
                <a
                  href={channelHref}
                  target={draft.channel === "Email" ? undefined : "_blank"}
                  rel={
                    draft.channel === "Email"
                      ? undefined
                      : "noopener noreferrer"
                  }
                  className={styles.quickBtn}
                >
                  {draft.channel === "WhatsApp" && <MessageCircle size={13} />}
                  {draft.channel === "Instagram" && <Instagram size={13} />}
                  {draft.channel === "Email" && <Mail size={13} />}
                  Abrir {draft.channel}
                </a>
              )}
              {demoSafeHref && /^https?:\/\//i.test(demoSafeHref) && (
                <a
                  href={demoSafeHref}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={styles.quickBtn}
                >
                  <ExternalLink size={12} />
                  Abrir demo
                </a>
              )}
              {currentWebSafeHref &&
                /^https?:\/\//i.test(currentWebSafeHref) && (
                  <a
                    href={currentWebSafeHref}
                    target="_blank"
                    rel="noopener noreferrer"
                    className={styles.quickBtn}
                  >
                    <ExternalLink size={12} />
                    Web actual
                  </a>
                )}
              <button
                type="button"
                className={styles.quickBtn}
                onClick={handleStampContactToday}
              >
                <CalendarCheck size={13} />
                Contactado hoy (+3d)
              </button>
            </div>
          )}

          {error && (
            <div className={styles.errorBox} role="alert">
              {error}
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="p-name" className={styles.label}>
              Nombre del negocio
              <span className={styles.hint}>Obligatorio</span>
            </label>
            <input
              id="p-name"
              type="text"
              className={styles.input}
              value={draft.businessName}
              maxLength={PROSPECT_LIMITS.businessName}
              placeholder="Ej. Complejo Las Palmeras"
              onChange={(e) => handleField("businessName", e.target.value)}
              required
              autoFocus={!prospect}
            />
          </div>

          <div className={styles.row2}>
            <div className={styles.field}>
              <label htmlFor="p-status" className={styles.label}>
                Estado
              </label>
              <select
                id="p-status"
                className={styles.select}
                value={draft.status}
                onChange={(e) =>
                  handleField("status", e.target.value as ProspectStatus)
                }
                style={{ color: statusMeta.color }}
              >
                {STATUSES.map((st) => (
                  <option key={st} value={st}>
                    {st}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="p-industry" className={styles.label}>
                Industria o Sector
              </label>
              <select
                id="p-industry"
                className={styles.select}
                value={draft.industry}
                onChange={(e) =>
                  handleField("industry", e.target.value as ProspectIndustry)
                }
              >
                {INDUSTRY.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {draft.status === "No interesado" && (
            <div className={styles.field}>
              <label htmlFor="p-lost" className={styles.label}>
                Motivo de descarte
                <span className={styles.hint}>Para medir qué falla</span>
              </label>
              <select
                id="p-lost"
                className={styles.select}
                value={draft.lostReason}
                onChange={(e) => handleField("lostReason", e.target.value)}
              >
                <option value="">Seleccionar motivo...</option>
                {LOST_REASONS.map((reason) => (
                  <option key={reason} value={reason}>
                    {reason}
                  </option>
                ))}
              </select>
            </div>
          )}

          <div className={styles.row2}>
            <div className={styles.field}>
              <label htmlFor="p-channel" className={styles.label}>
                Canal principal
              </label>
              <select
                id="p-channel"
                className={styles.select}
                value={draft.channel}
                onChange={(e) =>
                  handleField("channel", e.target.value as ProspectChannel)
                }
              >
                {CHANNELS.map((ch) => (
                  <option key={ch} value={ch}>
                    {ch}
                  </option>
                ))}
              </select>
            </div>

            <div className={styles.field}>
              <label htmlFor="p-handle" className={styles.label}>
                Teléfono / IG / Email
              </label>
              <input
                id="p-handle"
                type="text"
                className={styles.input}
                value={draft.channelHandle}
                maxLength={PROSPECT_LIMITS.channelHandle}
                placeholder={handlePlaceholder}
                onChange={(e) => handleField("channelHandle", e.target.value)}
              />
            </div>
          </div>

          <div className={styles.row2}>
            <div className={styles.field}>
              <label htmlFor="p-contact" className={styles.label}>
                Persona de contacto
              </label>
              <input
                id="p-contact"
                type="text"
                className={styles.input}
                value={draft.contactName}
                maxLength={PROSPECT_LIMITS.contactName}
                placeholder="Ej. Martín Silva"
                onChange={(e) => handleField("contactName", e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="p-location" className={styles.label}>
                Localidad
              </label>
              <input
                id="p-location"
                type="text"
                className={styles.input}
                value={draft.location}
                maxLength={PROSPECT_LIMITS.location}
                placeholder="Ej. Punta del Diablo"
                onChange={(e) => handleField("location", e.target.value)}
              />
            </div>
          </div>

          <div className={styles.field}>
            <label htmlFor="p-demo" className={styles.label}>
              Enlace de demo (Vercel / preview)
            </label>
            <input
              id="p-demo"
              type="text"
              className={styles.input}
              value={draft.demoUrl}
              maxLength={PROSPECT_LIMITS.demoUrl}
              placeholder="https://mi-demo.vercel.app"
              onChange={(e) => handleField("demoUrl", e.target.value)}
            />
          </div>

          <div className={styles.field}>
            <label htmlFor="p-web" className={styles.label}>
              Web actual del negocio
            </label>
            <input
              id="p-web"
              type="text"
              className={styles.input}
              value={draft.currentWebUrl}
              maxLength={PROSPECT_LIMITS.currentWebUrl}
              placeholder="https://negocio.com.uy"
              onChange={(e) => handleField("currentWebUrl", e.target.value)}
            />
          </div>

          <div className={styles.row2}>
            <div className={styles.field}>
              <label htmlFor="p-last" className={styles.label}>
                Último contacto
              </label>
              <input
                id="p-last"
                type="date"
                className={styles.input}
                value={draft.lastContactAt}
                onChange={(e) => handleField("lastContactAt", e.target.value)}
              />
            </div>

            <div className={styles.field}>
              <label htmlFor="p-next" className={styles.label}>
                Próximo seguimiento
              </label>
              <input
                id="p-next"
                type="date"
                className={styles.input}
                value={draft.nextFollowUpAt}
                onChange={(e) => handleField("nextFollowUpAt", e.target.value)}
              />
            </div>
          </div>

          {draft.status === "Cliente" && (
            <div className={styles.field}>
              <label htmlFor="p-closed" className={styles.label}>
                Fecha de cierre
              </label>
              <input
                id="p-closed"
                type="date"
                className={styles.input}
                value={draft.closedAt}
                onChange={(e) => handleField("closedAt", e.target.value)}
              />
            </div>
          )}

          <div className={styles.field}>
            <label htmlFor="p-notes" className={styles.label}>
              Notas rápidas
              <span className={styles.hint}>
                {draft.notes.length}/{PROSPECT_LIMITS.notes}
              </span>
            </label>
            <textarea
              id="p-notes"
              className={styles.textarea}
              value={draft.notes}
              maxLength={PROSPECT_LIMITS.notes}
              placeholder="Qué respondió, qué le interesa, objeciones o próximos pasos..."
              onChange={(e) => handleField("notes", e.target.value)}
            />
          </div>
        </div>

        <div className={styles.footer}>
          <div>
            {prospect && !confirmDelete && (
              <button
                type="button"
                className={styles.deleteBtn}
                onClick={() => setConfirmDelete(true)}
                disabled={saving}
              >
                <Trash2 size={14} aria-hidden="true" />
                Eliminar
              </button>
            )}
            {prospect && confirmDelete && (
              <div className={styles.deleteConfirm}>
                <button
                  type="button"
                  className={styles.deleteConfirmBtn}
                  onClick={handleDelete}
                  disabled={saving}
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  className={styles.cancelBtn}
                  onClick={() => setConfirmDelete(false)}
                  disabled={saving}
                >
                  No
                </button>
              </div>
            )}
          </div>

          <div className={styles.footerRight}>
            <button
              type="button"
              className={styles.cancelBtn}
              onClick={onClose}
              disabled={saving}
            >
              Cancelar
            </button>
            <button type="submit" className={styles.saveBtn} disabled={saving}>
              {saving
                ? "Guardando..."
                : prospect
                  ? "Guardar cambios"
                  : "Crear prospecto"}
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
