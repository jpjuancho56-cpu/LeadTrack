import { useEffect, useMemo, useState } from "react";
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from "firebase/auth";
import { LogOut, Plus } from "lucide-react";
import { AuthGate } from "./components/AuthGate";
import { FilterBar } from "./components/FilterBar";
import { FunnelAnalyticsView } from "./components/FunnelAnalyticsView";
import { MetricsBar } from "./components/MetricsBar";
import { ProspectDrawer } from "./components/ProspectDrawer";
import { ProspectKanbanView } from "./components/ProspectKanbanView";
import { ProspectListView } from "./components/ProspectListView";
import { auth, googleProvider, testConnection } from "./lib/firebase";
import {
  createProspect,
  deleteProspect,
  logContactToday,
  seedSampleProspects,
  subscribeProspects,
  updateProspectFull,
  updateProspectStatus,
} from "./lib/prospectsService";
import {
  exportProspectsToCsv,
  getFollowUpInfo,
  ProspectIndustry,
  type Prospect,
  type ProspectChannel,
  type ProspectDraft,
  type ProspectStatus,
  type ViewMode,
} from "./types/prospect";
import styles from "./App.module.css";

const PREF_VIEW_KEY = "prospeccion_view_mode";
const PREF_ALERT_KEY = "prospeccion_alert_days";

function readStoredView(): ViewMode {
  try {
    const val = localStorage.getItem(PREF_VIEW_KEY);
    if (val === "lista" || val === "kanban" || val === "embudo") return val;
  } catch {
    // ignore storage errors
  }
  return "lista";
}

function readStoredAlertDays(): number {
  try {
    const num = Number(localStorage.getItem(PREF_ALERT_KEY));
    if ([3, 5, 7, 14].includes(num)) return num;
  } catch {
    // ignore storage errors
  }
  return 5;
}

export default function App() {
  const [authReady, setAuthReady] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [prospects, setProspects] = useState<Prospect[]>([]);
  const [dataLoading, setDataLoading] = useState(true);
  const [dataError, setDataError] = useState<Error | null>(null);

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState<ProspectStatus | "all">(
    "all",
  );
  const [channelFilter, setChannelFilter] = useState<ProspectChannel | "all">(
    "all",
  );
  const [industryFilter, setIndustryFilter] = useState<
    ProspectIndustry | "all"
  >("all");
  const [onlyPending, setOnlyPending] = useState(false);
  const [alertDays, setAlertDays] = useState<number>(readStoredAlertDays);
  const [viewMode, setViewMode] = useState<ViewMode>(readStoredView);

  const [drawerOpen, setDrawerOpen] = useState(false);
  const [selectedProspect, setSelectedProspect] = useState<Prospect | null>(
    null,
  );
  const [seeding, setSeeding] = useState(false);
  const [toast, setToast] = useState<string | null>(null);

  // Throw structured Firestore listener errors into ErrorBoundary
  if (dataError) {
    throw dataError;
  }

  useEffect(() => {
    void testConnection();
    const unsub = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthReady(true);
      if (!currentUser) {
        setProspects([]);
        setDataLoading(false);
      }
    });
    return unsub;
  }, []);

  const uid = user?.uid;
  useEffect(() => {
    if (!authReady || !uid) return;
    setDataLoading(true);
    const unsub = subscribeProspects(
      uid,
      (items) => {
        setProspects(items);
        setDataLoading(false);
      },
      (err) => {
        setDataLoading(false);
        setDataError(err);
      },
    );
    return unsub;
  }, [authReady, uid]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_VIEW_KEY, viewMode);
    } catch {
      // ignore
    }
  }, [viewMode]);

  useEffect(() => {
    try {
      localStorage.setItem(PREF_ALERT_KEY, String(alertDays));
    } catch {
      // ignore
    }
  }, [alertDays]);

  useEffect(() => {
    if (!toast) return;
    const id = window.setTimeout(() => setToast(null), 2600);
    return () => window.clearTimeout(id);
  }, [toast]);

  const showToast = (msg: string) => setToast(msg);

  const handleSignIn = async () => {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err) {
      const msg =
        err instanceof Error ? err.message : "No se pudo iniciar sesión.";
      if (msg.includes("popup-closed-by-user")) {
        setAuthError(
          "Se cerró la ventana de acceso antes de completar el ingreso.",
        );
      } else {
        setAuthError(
          "No se pudo iniciar sesión con Google. Intentá nuevamente.",
        );
      }
    } finally {
      setAuthLoading(false);
    }
  };

  const handleSignOut = async () => {
    await signOut(auth);
  };

  const filteredProspects = useMemo(() => {
    const q = search.trim().toLowerCase();
    return prospects.filter((p) => {
      if (statusFilter !== "all" && p.status !== statusFilter) return false;
      if (channelFilter !== "all" && p.channel !== channelFilter) return false;
      if (industryFilter !== "all" && p.industry !== industryFilter)
        return false;
      if (onlyPending && !getFollowUpInfo(p, alertDays).needsAction)
        return false;
      if (q) {
        const hay =
          `${p.businessName} ${p.location} ${p.contactName} ${p.channelHandle} ${p.notes}`.toLowerCase();
        if (!hay.includes(q)) return false;
      }
      return true;
    });
  }, [
    prospects,
    search,
    statusFilter,
    channelFilter,
    ,
    industryFilter,
    onlyPending,
    alertDays,
  ]);

  const hasActiveFilters =
    search.trim().length > 0 ||
    statusFilter !== "all" ||
    channelFilter !== "all" ||
    onlyPending;

  const handleResetFilters = () => {
    setSearch("");
    setStatusFilter("all");
    setChannelFilter("all");
    setOnlyPending(false);
  };

  const handleOpenNew = () => {
    setSelectedProspect(null);
    setDrawerOpen(true);
  };

  const handleSelectProspect = (prospect: Prospect) => {
    setSelectedProspect(prospect);
    setDrawerOpen(true);
  };

  const handleSave = async (draft: ProspectDraft, existingId?: string) => {
    if (existingId) {
      await updateProspectFull(existingId, draft);
      showToast("Prospecto actualizado");
    } else {
      await createProspect(draft);
      showToast("Prospecto agregado");
    }
  };

  const handleStatusChange = async (
    prospect: Prospect,
    status: ProspectStatus,
  ) => {
    try {
      await updateProspectStatus(prospect, status);
      showToast(`${prospect.businessName} → ${status}`);
      if (status === "No interesado" && !prospect.lostReason) {
        setSelectedProspect({ ...prospect, status });
        setDrawerOpen(true);
      }
    } catch (err) {
      setDataError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleLogContactToday = async (prospect: Prospect) => {
    try {
      await logContactToday(prospect, 3);
      showToast("Contacto registrado hoy (+3 días)");
    } catch (err) {
      setDataError(err instanceof Error ? err : new Error(String(err)));
    }
  };

  const handleDelete = async (id: string) => {
    await deleteProspect(id);
    showToast("Prospecto eliminado");
  };

  const handleSeedSamples = async () => {
    setSeeding(true);
    try {
      await seedSampleProspects();
      showToast("Se cargaron 7 prospectos de ejemplo");
    } catch (err) {
      setDataError(err instanceof Error ? err : new Error(String(err)));
    } finally {
      setSeeding(false);
    }
  };

  const handleExportCsv = () => {
    const target = filteredProspects.length > 0 ? filteredProspects : prospects;
    if (target.length === 0) return;
    exportProspectsToCsv(target);
    showToast(`Exportados ${target.length} prospectos a CSV`);
  };

  const handleMetricFilter = (status: ProspectStatus | "all") => {
    setStatusFilter(status);
    setOnlyPending(false);
    if (viewMode === "embudo") setViewMode("lista");
  };

  if (!authReady) {
    return (
      <div className={styles.bootScreen}>
        Cargando sistema de prospección...
      </div>
    );
  }

  if (!user) {
    return (
      <AuthGate
        onSignIn={handleSignIn}
        loading={authLoading}
        error={authError}
      />
    );
  }

  return (
    <div className={styles.app}>
      <header className={styles.header}>
        <div className={styles.headerInner}>
          <span className={styles.brand}>Prospección</span>

          <nav className={styles.nav} aria-label="Vistas principales">
            <button
              type="button"
              className={`${styles.navLink} ${viewMode === "lista" ? styles.navLinkActive : ""}`}
              onClick={() => setViewMode("lista")}
            >
              Planilla
            </button>
            <button
              type="button"
              className={`${styles.navLink} ${viewMode === "kanban" ? styles.navLinkActive : ""}`}
              onClick={() => setViewMode("kanban")}
            >
              Kanban
            </button>
            <button
              type="button"
              className={`${styles.navLink} ${viewMode === "embudo" ? styles.navLinkActive : ""}`}
              onClick={() => setViewMode("embudo")}
            >
              Embudo
            </button>
          </nav>

          <div className={styles.headerRight}>
            <button
              type="button"
              className={styles.addPrimary}
              onClick={handleOpenNew}
            >
              <Plus size={15} aria-hidden="true" />
              Agregar
            </button>
            <button
              type="button"
              className={styles.signOutBtn}
              onClick={handleSignOut}
              title={`Cerrar sesión (${user.email ?? ""})`}
              aria-label="Cerrar sesión"
            >
              <LogOut size={14} aria-hidden="true" />
            </button>
          </div>
        </div>
      </header>

      <main className={styles.main}>
        <div className={styles.intro}>
          <div>
            <h1 className={styles.heading}>CRM comercial de prospección</h1>
            <p className={styles.subheading}>
              Medí cada contacto, controlá seguimientos y detectá en qué etapa
              se frenan las ventas.
            </p>
          </div>
          {user.email && <span className={styles.userEmail}>{user.email}</span>}
        </div>

        <MetricsBar
          prospects={prospects}
          alertDays={alertDays}
          onlyPendingActive={onlyPending}
          onFilterByStatus={handleMetricFilter}
          onTogglePendingOnly={() => {
            setOnlyPending((prev) => !prev);
            if (viewMode === "embudo") setViewMode("lista");
          }}
        />

        <FilterBar
          search={search}
          onSearchChange={setSearch}
          statusFilter={statusFilter}
          onStatusFilterChange={setStatusFilter}
          channelFilter={channelFilter}
          onChannelFilterChange={setChannelFilter}
          onlyPending={onlyPending}
          onOnlyPendingChange={setOnlyPending}
          alertDays={alertDays}
          onAlertDaysChange={setAlertDays}
          industryFilter={industryFilter}
          onIndustryFilterChange={setIndustryFilter}
          viewMode={viewMode}
          onViewModeChange={setViewMode}
          onExportCsv={handleExportCsv}
          canExport={prospects.length > 0}
          hasActiveFilters={hasActiveFilters}
          onResetFilters={handleResetFilters}
        />

        {dataLoading ? (
          <div className={styles.loadingList} aria-label="Cargando prospectos">
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
            <div className={styles.skeletonRow} />
          </div>
        ) : viewMode === "lista" ? (
          <ProspectListView
            prospects={filteredProspects}
            totalCount={prospects.length}
            alertDays={alertDays}
            onSelectProspect={handleSelectProspect}
            onStatusChange={handleStatusChange}
            onLogContactToday={handleLogContactToday}
            onAddNew={handleOpenNew}
            onSeedSamples={handleSeedSamples}
            seeding={seeding}
            hasActiveFilters={hasActiveFilters}
          />
        ) : viewMode === "kanban" ? (
          <ProspectKanbanView
            prospects={filteredProspects}
            alertDays={alertDays}
            onSelectProspect={handleSelectProspect}
            onStatusChange={handleStatusChange}
          />
        ) : (
          <FunnelAnalyticsView prospects={prospects} />
        )}
      </main>

      <ProspectDrawer
        open={drawerOpen}
        prospect={selectedProspect}
        onClose={() => setDrawerOpen(false)}
        onSave={handleSave}
        onDelete={handleDelete}
      />

      {toast && (
        <div className={styles.toast} role="status" aria-live="polite">
          {toast}
        </div>
      )}
    </div>
  );
}
