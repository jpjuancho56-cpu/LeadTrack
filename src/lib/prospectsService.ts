import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  query,
  serverTimestamp,
  updateDoc,
  where,
  writeBatch,
  type Timestamp,
  type Unsubscribe,
} from "firebase/firestore";
import {
  addDaysIso,
  CHANNELS,
  DATE_PATTERN,
  INDUSTRY,
  normalizeSafeUrl,
  PROSPECT_LIMITS,
  ProspectIndustry,
  STATUSES,
  todayIso,
  URL_PATTERN,
  type Prospect,
  type ProspectChannel,
  type ProspectDraft,
  type ProspectStatus,
} from "../types/prospect";
import { auth, db, handleFirestoreError, OperationType } from "./firebase";

const COLLECTION_NAME = "prospects";

function clip(value: string, max: number): string {
  return value.trim().slice(0, max);
}

function sanitizeDate(value: string): string {
  const v = value.trim().slice(0, PROSPECT_LIMITS.dateLength);
  return DATE_PATTERN.test(v) ? v : "";
}

function sanitizeUrl(value: string, max: number): string {
  const normalized = normalizeSafeUrl(value).slice(0, max);
  if (!normalized) return "";
  return URL_PATTERN.test(normalized) ? normalized : "";
}

export function validateDraft(draft: ProspectDraft): string | null {
  const name = draft.businessName.trim();
  if (!name) return "Ingresá el nombre del negocio.";
  if (name.length > PROSPECT_LIMITS.businessName) {
    return `El nombre no puede superar ${PROSPECT_LIMITS.businessName} caracteres.`;
  }
  if (!CHANNELS.includes(draft.channel)) return "Canal no válido.";
  if (!STATUSES.includes(draft.status)) return "Estado no válido.";
  if (draft.demoUrl.trim()) {
    const normalized = normalizeSafeUrl(draft.demoUrl);
    if (!URL_PATTERN.test(normalized)) {
      return "La URL de la demo debe comenzar con https:// o http://";
    }
    if (normalized.length > PROSPECT_LIMITS.demoUrl) {
      return `La URL de la demo no puede superar ${PROSPECT_LIMITS.demoUrl} caracteres.`;
    }
  }
  if (draft.currentWebUrl.trim()) {
    const normalized = normalizeSafeUrl(draft.currentWebUrl);
    if (!URL_PATTERN.test(normalized)) {
      return "La URL web actual debe comenzar con https:// o http://";
    }
    if (normalized.length > PROSPECT_LIMITS.currentWebUrl) {
      return `La URL web actual no puede superar ${PROSPECT_LIMITS.currentWebUrl} caracteres.`;
    }
  }
  if (
    typeof draft.estimatedValue !== "number" ||
    Number.isNaN(draft.estimatedValue) ||
    draft.estimatedValue < 0 ||
    draft.estimatedValue > PROSPECT_LIMITS.estimatedValueMax
  ) {
    return "El valor estimado debe ser un número mayor o igual a 0.";
  }
  if (draft.notes.length > PROSPECT_LIMITS.notes) {
    return `Las notas no pueden superar ${PROSPECT_LIMITS.notes} caracteres.`;
  }
  return null;
}

function buildSanitizedFields(draft: ProspectDraft) {
  const status: ProspectStatus = STATUSES.includes(draft.status)
    ? draft.status
    : "Por contactar";
  const channel: ProspectChannel = CHANNELS.includes(draft.channel)
    ? draft.channel
    : "WhatsApp";
  const industry: ProspectIndustry = INDUSTRY.includes(draft.industry)
    ? draft.industry
    : "Otros";
  const estimatedValue = Number.isFinite(draft.estimatedValue)
    ? Math.max(
        0,
        Math.min(
          PROSPECT_LIMITS.estimatedValueMax,
          Math.round(draft.estimatedValue),
        ),
      )
    : 0;

  let closedAt = sanitizeDate(draft.closedAt);
  if (status === "Cliente" && !closedAt) {
    closedAt = todayIso();
  } else if (status !== "Cliente") {
    closedAt = "";
  }

  return {
    businessName: clip(draft.businessName, PROSPECT_LIMITS.businessName),
    industry,
    contactName: clip(draft.contactName, PROSPECT_LIMITS.contactName),
    location: clip(draft.location, PROSPECT_LIMITS.location),
    channel,
    channelHandle: clip(draft.channelHandle, PROSPECT_LIMITS.channelHandle),
    status,
    demoUrl: sanitizeUrl(draft.demoUrl, PROSPECT_LIMITS.demoUrl),
    currentWebUrl: sanitizeUrl(
      draft.currentWebUrl,
      PROSPECT_LIMITS.currentWebUrl,
    ),
    estimatedValue,
    lostReason:
      status === "No interesado"
        ? clip(draft.lostReason, PROSPECT_LIMITS.lostReason)
        : "",
    lastContactAt: sanitizeDate(draft.lastContactAt),
    nextFollowUpAt: sanitizeDate(draft.nextFollowUpAt),
    closedAt,
    notes: clip(draft.notes, PROSPECT_LIMITS.notes),
  };
}

function mapDocToProspect(id: string, data: Record<string, unknown>): Prospect {
  return {
    id,
    ownerId: typeof data.ownerId === "string" ? data.ownerId : "",
    businessName:
      typeof data.businessName === "string" ? data.businessName : "Sin nombre",
    industry: INDUSTRY.includes(data.industry as ProspectIndustry)
      ? (data.industry as ProspectIndustry)
      : "Otros",
    contactName: typeof data.contactName === "string" ? data.contactName : "",
    location: typeof data.location === "string" ? data.location : "",
    channel: CHANNELS.includes(data.channel as ProspectChannel)
      ? (data.channel as ProspectChannel)
      : "WhatsApp",
    channelHandle:
      typeof data.channelHandle === "string" ? data.channelHandle : "",
    status: STATUSES.includes(data.status as ProspectStatus)
      ? (data.status as ProspectStatus)
      : "Por contactar",
    demoUrl: typeof data.demoUrl === "string" ? data.demoUrl : "",
    currentWebUrl:
      typeof data.currentWebUrl === "string" ? data.currentWebUrl : "",
    estimatedValue:
      typeof data.estimatedValue === "number" ? data.estimatedValue : 0,
    lostReason: typeof data.lostReason === "string" ? data.lostReason : "",
    lastContactAt:
      typeof data.lastContactAt === "string" ? data.lastContactAt : "",
    nextFollowUpAt:
      typeof data.nextFollowUpAt === "string" ? data.nextFollowUpAt : "",
    closedAt: typeof data.closedAt === "string" ? data.closedAt : "",
    notes: typeof data.notes === "string" ? data.notes : "",
    createdAt: (data.createdAt as Timestamp) ?? null,
    updatedAt: (data.updatedAt as Timestamp) ?? null,
  };
}

export function subscribeProspects(
  uid: string,
  onData: (prospects: Prospect[]) => void,
  onError: (err: Error) => void,
): Unsubscribe {
  const q = query(
    collection(db, COLLECTION_NAME),
    where("ownerId", "==", uid),
    limit(200),
  );

  return onSnapshot(
    q,
    (snapshot) => {
      const items = snapshot.docs.map((d) => mapDocToProspect(d.id, d.data()));
      items.sort((a, b) => {
        const tA = a.updatedAt ? a.updatedAt.toMillis() : 0;
        const tB = b.updatedAt ? b.updatedAt.toMillis() : 0;
        return tB - tA;
      });
      onData(items);
    },
    (error) => {
      try {
        handleFirestoreError(error, OperationType.LIST, COLLECTION_NAME);
      } catch (wrapped) {
        onError(
          wrapped instanceof Error ? wrapped : new Error(String(wrapped)),
        );
      }
    },
  );
}

export async function createProspect(draft: ProspectDraft): Promise<string> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sesión no iniciada.");

  const fields = buildSanitizedFields(draft);
  try {
    const docRef = await addDoc(collection(db, COLLECTION_NAME), {
      ownerId: uid,
      ...fields,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, COLLECTION_NAME);
  }
}

export async function updateProspectFull(
  id: string,
  draft: ProspectDraft,
): Promise<void> {
  const path = `${COLLECTION_NAME}/${id}`;
  const fields = buildSanitizedFields(draft);
  try {
    await updateDoc(doc(db, COLLECTION_NAME, id), {
      ...fields,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function updateProspectStatus(
  prospect: Prospect,
  status: ProspectStatus,
  options?: { lostReason?: string; touchContact?: boolean },
): Promise<void> {
  const path = `${COLLECTION_NAME}/${prospect.id}`;
  const today = todayIso();

  const patch: Record<string, unknown> = {
    status,
    closedAt: status === "Cliente" ? prospect.closedAt || today : "",
    lostReason:
      status === "No interesado"
        ? clip(
            options?.lostReason ?? prospect.lostReason,
            PROSPECT_LIMITS.lostReason,
          )
        : "",
    updatedAt: serverTimestamp(),
  };

  if (
    options?.touchContact ||
    (prospect.status === "Por contactar" &&
      (status === "Contactado" ||
        status === "Demo enviada" ||
        status === "Propuesta enviada"))
  ) {
    patch.lastContactAt = today;
    if (
      !prospect.nextFollowUpAt &&
      status !== "Cliente" &&
      status !== "No interesado"
    ) {
      patch.nextFollowUpAt = addDaysIso(today, 3);
    }
  }

  if (status === "Cliente" || status === "No interesado") {
    patch.nextFollowUpAt = "";
  }

  try {
    await updateDoc(doc(db, COLLECTION_NAME, prospect.id), patch);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function logContactToday(
  prospect: Prospect,
  nextDays = 3,
): Promise<void> {
  const path = `${COLLECTION_NAME}/${prospect.id}`;
  const today = todayIso();
  try {
    await updateDoc(doc(db, COLLECTION_NAME, prospect.id), {
      lastContactAt: today,
      nextFollowUpAt: addDaysIso(today, nextDays),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProspect(id: string): Promise<void> {
  const path = `${COLLECTION_NAME}/${id}`;
  try {
    await deleteDoc(doc(db, COLLECTION_NAME, id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function seedSampleProspects(): Promise<void> {
  const uid = auth.currentUser?.uid;
  if (!uid) throw new Error("Sesión no iniciada.");

  const today = todayIso();
  const samples: ProspectDraft[] = [
    {
      businessName: "Complejo Las Palmeras",
      industry: "Comercio",
      contactName: "Martín Silva",
      location: "Punta del Diablo",
      channel: "WhatsApp",
      channelHandle: "59899123456",
      status: "Demo enviada",
      demoUrl: "https://las-palmeras-demo.vercel.app",
      currentWebUrl: "",
      estimatedValue: 480,
      lostReason: "",
      lastContactAt: addDaysIso(today, -6),
      nextFollowUpAt: addDaysIso(today, -1),
      closedAt: "",
      notes:
        "Le gustó el diseño móvil y la galería. Quedó en confirmarme si incluye botón de reservas por WhatsApp.",
    },
    {
      businessName: "Cabañas Cero Stress",
      industry: "Mascotas",
      contactName: "Laura Méndez",
      location: "La Paloma",
      channel: "WhatsApp",
      channelHandle: "59898765432",
      status: "Propuesta enviada",
      demoUrl: "https://cero-stress-demo.vercel.app",
      currentWebUrl: "https://cabaniascerostress.com.uy",
      estimatedValue: 650,
      lostReason: "",
      lastContactAt: addDaysIso(today, -2),
      nextFollowUpAt: addDaysIso(today, 2),
      closedAt: "",
      notes:
        "Presupuesto en 2 pagos enviado por PDF. Pidió agregar sección de tarifas temporada alta.",
    },
    {
      businessName: "Posada del Faro",
      industry: "Gastronomía",
      contactName: "Diego Acosta",
      location: "Cabo Polonio",
      channel: "Instagram",
      channelHandle: "@posadadelfaro.uy",
      status: "Por contactar",
      demoUrl: "",
      currentWebUrl: "",
      estimatedValue: 450,
      lostReason: "",
      lastContactAt: "",
      nextFollowUpAt: today,
      closedAt: "",
      notes:
        "Buenas fotos en IG pero no tienen página ni calendario de disponibilidad.",
    },
    {
      businessName: "Estancia La Aguada",
      industry: "Turismo",
      contactName: "Carolina Pérez",
      location: "Colonia del Sacramento",
      channel: "Email",
      channelHandle: "reservas@laaguada.com.uy",
      status: "Contactado",
      demoUrl: "",
      currentWebUrl: "https://laaguada.com.uy",
      estimatedValue: 780,
      lostReason: "",
      lastContactAt: addDaysIso(today, -4),
      nextFollowUpAt: today,
      closedAt: "",
      notes:
        "Web actual tarda mucho en cargar y no se adapta bien al celular. Envié propuesta de demo sin cargo.",
    },
    {
      businessName: "Bungalows Brisa Marina",
      industry: "Turismo",
      contactName: "Federico Gómez",
      location: "Piriápolis",
      channel: "WhatsApp",
      channelHandle: "59891445566",
      status: "Respondió",
      demoUrl: "",
      currentWebUrl: "",
      estimatedValue: 520,
      lostReason: "",
      lastContactAt: addDaysIso(today, -1),
      nextFollowUpAt: addDaysIso(today, 1),
      closedAt: "",
      notes:
        "Respondió interesado en mejorar visibilidad en Google antes del verano. Preparar demo.",
    },
    {
      businessName: "Apart Sol & Arena",
      industry: "Turismo",
      contactName: "Valentina Ruiz",
      location: "Atlántida",
      channel: "Instagram",
      channelHandle: "@apartsolyarena",
      status: "Cliente",
      demoUrl: "https://sol-y-arena.vercel.app",
      currentWebUrl: "",
      estimatedValue: 600,
      lostReason: "",
      lastContactAt: addDaysIso(today, -3),
      nextFollowUpAt: "",
      closedAt: today,
      notes:
        "Seña del 50% recibida. Entrega final acordada para el viernes con dominio propio.",
    },
    {
      businessName: "Hostel La Barra Verde",
      industry: "Turismo",
      contactName: "Nicolás Torres",
      location: "Valizas",
      channel: "Instagram",
      channelHandle: "@labarraverdehostel",
      status: "No interesado",
      demoUrl: "https://la-barra-verde-demo.vercel.app",
      currentWebUrl: "",
      estimatedValue: 380,
      lostReason: "Precio / presupuesto",
      lastContactAt: addDaysIso(today, -8),
      nextFollowUpAt: "",
      closedAt: "",
      notes:
        "Dijo que le pareció muy buena la demo pero este mes no llega con el presupuesto.",
    },
  ];

  try {
    const batch = writeBatch(db);
    samples.forEach((draft) => {
      const ref = doc(collection(db, COLLECTION_NAME));
      batch.set(ref, {
        ownerId: uid,
        ...buildSanitizedFields(draft),
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    });
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, COLLECTION_NAME);
  }
}
