import {
  BarChart3,
  Clock,
  Download,
  Kanban,
  List,
  Search,
  X,
} from "lucide-react";
import {
  CHANNELS,
  INDUSTRY,
  ProspectIndustry,
  STATUSES,
  type ProspectChannel,
  type ProspectStatus,
  type ViewMode,
} from "../types/prospect";
import styles from "./FilterBar.module.css";

interface FilterBarProps {
  search: string;
  onSearchChange: (val: string) => void;
  statusFilter: ProspectStatus | "all";
  onStatusFilterChange: (val: ProspectStatus | "all") => void;
  channelFilter: ProspectChannel | "all";
  onChannelFilterChange: (val: ProspectChannel | "all") => void;
  onlyPending: boolean;
  onOnlyPendingChange: (val: boolean) => void;
  alertDays: number;
  onAlertDaysChange: (days: number) => void;
  industryFilter: ProspectIndustry | "all";
  onIndustryFilterChange: (val: ProspectIndustry | "all") => void;
  viewMode: ViewMode;
  onViewModeChange: (mode: ViewMode) => void;
  onExportCsv: () => void;
  canExport: boolean;
  hasActiveFilters: boolean;
  onResetFilters: () => void;
}

export function FilterBar({
  search,
  onSearchChange,
  statusFilter,
  onStatusFilterChange,
  channelFilter,
  onChannelFilterChange,
  onlyPending,
  onOnlyPendingChange,
  alertDays,
  onAlertDaysChange,
  industryFilter,
  onIndustryFilterChange,
  viewMode,
  onViewModeChange,
  onExportCsv,
  canExport,
  hasActiveFilters,
  onResetFilters,
}: FilterBarProps) {
  return (
    <div className={styles.bar} role="toolbar" aria-label="Filtros y vistas">
      <div className={styles.searchWrap}>
        <Search size={15} className={styles.searchIcon} aria-hidden="true" />
        <input
          type="search"
          className={styles.searchInput}
          placeholder="Buscar negocio, localidad o contacto..."
          value={search}
          onChange={(e) => onSearchChange(e.target.value)}
          aria-label="Buscar prospecto"
        />
        {search && (
          <button
            type="button"
            className={styles.clearSearch}
            onClick={() => onSearchChange("")}
            aria-label="Limpiar búsqueda"
          >
            <X size={14} />
          </button>
        )}
      </div>

      <div className={styles.controls}>
        <select
          className={styles.select}
          value={statusFilter}
          onChange={(e) =>
            onStatusFilterChange(e.target.value as ProspectStatus | "all")
          }
          aria-label="Filtrar por estado"
        >
          <option value="all">Todos los estados</option>
          {STATUSES.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>

        <select
          className={styles.select}
          value={channelFilter}
          onChange={(e) =>
            onChannelFilterChange(e.target.value as ProspectChannel | "all")
          }
          aria-label="Filtrar por canal"
        >
          <option value="all">Todos los canales</option>
          {CHANNELS.map((ch) => (
            <option key={ch} value={ch}>
              {ch}
            </option>
          ))}
        </select>

        <button
          type="button"
          className={`${styles.toggleBtn} ${onlyPending ? styles.toggleBtnActive : ""}`}
          onClick={() => onOnlyPendingChange(!onlyPending)}
          aria-pressed={onlyPending}
          title={`Mostrar prospectos con seguimiento vencido o más de ${alertDays} días sin contacto`}
        >
          <Clock size={14} aria-hidden="true" />
          Pendientes
        </button>

        <select
          className={styles.select}
          value={alertDays}
          onChange={(e) => onAlertDaysChange(Number(e.target.value))}
          aria-label="Días para alerta de seguimiento"
          title="Días sin escribir antes de mostrar alerta visual"
        >
          <option value={3}>Alerta: 3d</option>
          <option value={5}>Alerta: 5d</option>
          <option value={7}>Alerta: 7d</option>
          <option value={14}>Alerta: 14d</option>
        </select>

        <select
          className={styles.select}
          value={industryFilter}
          onChange={(e) =>
            onIndustryFilterChange(e.target.value as ProspectIndustry | "all")
          }
          aria-label="Filtrar por sector"
        >
          <option value="all">Todas los sectores</option>
          {INDUSTRY.map((ind) => (
            <option key={ind} value={ind}>
              {ind}
            </option>
          ))}
        </select>

        <div
          className={styles.segmented}
          role="tablist"
          aria-label="Cambiar vista"
        >
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "lista"}
            className={`${styles.segBtn} ${viewMode === "lista" ? styles.segBtnActive : ""}`}
            onClick={() => onViewModeChange("lista")}
          >
            <List size={14} aria-hidden="true" />
            Lista
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "kanban"}
            className={`${styles.segBtn} ${viewMode === "kanban" ? styles.segBtnActive : ""}`}
            onClick={() => onViewModeChange("kanban")}
          >
            <Kanban size={14} aria-hidden="true" />
            Kanban
          </button>
          <button
            type="button"
            role="tab"
            aria-selected={viewMode === "embudo"}
            className={`${styles.segBtn} ${viewMode === "embudo" ? styles.segBtnActive : ""}`}
            onClick={() => onViewModeChange("embudo")}
          >
            <BarChart3 size={14} aria-hidden="true" />
            Embudo
          </button>
        </div>

        <button
          type="button"
          className={styles.iconBtn}
          onClick={onExportCsv}
          disabled={!canExport}
          title="Descargar planilla en CSV"
        >
          <Download size={14} aria-hidden="true" />
          CSV
        </button>

        {hasActiveFilters && (
          <button
            type="button"
            className={styles.resetBtn}
            onClick={onResetFilters}
          >
            Limpiar
          </button>
        )}
      </div>
    </div>
  );
}
