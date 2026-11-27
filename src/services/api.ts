import {
  AttachedDocumentPayload,
  CasePrecedent,
  ChatCitation,
  CitizenProfile,
  FlowStepResponse,
  FlowSummary,
  HealthStatus,
  LanguageCode,
  LawArticle,
  LiveCaseSearchResponse,
  PortalId,
} from "../types";
import { formatCurrentIst } from "../components/IstClock";

const API_BASE = (import.meta.env.VITE_API_URL || "").replace(/\/$/, "");

function apiUrl(path: string): string {
  return `${API_BASE}${path}`;
}

export async function fetchHealth(): Promise<HealthStatus> {
  try {
    const res = await fetch(apiUrl("/api/health"), {
      method: "GET",
      headers: { Accept: "application/json" },
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    const data = await res.json();
    return {
      status: "online",
      ist_time: data.ist_time || formatCurrentIst(),
      total_laws: data.total_laws ?? 36,
      total_cases: data.total_cases ?? 23,
      total_flows: data.total_flows ?? 6,
      engine: data.engine || "NyayaSetu Backend",
    };
  } catch {
    return {
      status: "fallback",
      ist_time: formatCurrentIst(),
      total_laws: 36,
      total_cases: 23,
      total_flows: 6,
      engine: "Reconnecting to Backend",
    };
  }
}

export async function fetchKnowledge(
  category: PortalId | "all" = "all"
): Promise<{ laws: LawArticle[]; flows: FlowSummary[]; ist_timestamp: string }> {
  const qs = category ? `?category=${encodeURIComponent(category)}` : "";
  const res = await fetch(apiUrl(`/api/knowledge${qs}`), {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error("Failed to load legal knowledge base");
  return res.json();
}

export async function saveSessionLogin(
  sessionId: string,
  name: string,
  contact: string
): Promise<{ profile: CitizenProfile; ist_timestamp: string }> {
  try {
    const res = await fetch(apiUrl("/api/session/login"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ session_id: sessionId, name, contact }),
    });
    if (!res.ok) throw new Error("Login endpoint unavailable");
    return await res.json();
  } catch {
    const ist = formatCurrentIst();
    return {
      profile: {
        name: name.trim() || "Citizen User",
        contact: contact.trim(),
        signed_in: true,
        signed_in_ist: ist,
      },
      ist_timestamp: ist,
    };
  }
}

export interface ChatApiResponse {
  reply: string;
  route: "governance_procedural" | "legal_constitutional" | "guided_flow" | "case_search";
  route_reason?: string;
  knowledge_base?: string;
  rag_mode?: "hybrid_gemini_rag" | "tfidf_rag";
  rag_warning?: string | null;
  retrieved_chunks?: Array<{
    id: string;
    title: string;
    statute: string;
    section: string;
    route_type: string;
    relevance: number;
  }>;
  citations: ChatCitation[];
  related_cases: CasePrecedent[];
  suggested_flow_id?: string | null;
  followups: string[];
  ist_timestamp: string;
  memory_turns?: number;
}

export async function sendChatQuery(payload: {
  session_id: string;
  message: string;
  category: PortalId;
  language: LanguageCode;
  case_context?: CasePrecedent | null;
  state_context?: {
    stateName: string;
    actName: string;
    registrarTitle: string;
    disputeSection: string;
  } | null;
  document?: AttachedDocumentPayload | null;
}): Promise<ChatApiResponse> {
  try {
    const res = await fetch(apiUrl("/api/chat"), {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(payload),
    });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return await res.json();
  } catch {
    return {
      reply:
        "The NyayaSetu backend is momentarily restarting. Your question has been noted—please retry in a moment, or explore the Guided Flows and Emergency Helplines (NALSA 15100 · Women 181 · Childline 1098 · Cyber 1930).",
      route: payload.category === "cooperative" ? "governance_procedural" : "legal_constitutional",
      citations: [],
      related_cases: [],
      suggested_flow_id: null,
      followups: [
        "What are my voting rights in a cooperative society?",
        "Explain the 5 Constitutional Writs under Articles 32 and 226",
      ],
      ist_timestamp: formatCurrentIst(),
    };
  }
}

export async function advanceGuidedFlow(payload: {
  session_id: string;
  flow_id: string;
  step_index: number;
  answer?: string | null;
  answers?: Record<string, string>;
  action: "start" | "next" | "back" | "submit";
  language?: LanguageCode;
  state_context?: {
    actName: string;
    registrarTitle: string;
    disputeSection: string;
  } | null;
}): Promise<FlowStepResponse> {
  const res = await fetch(apiUrl("/api/flow/step"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload),
  });
  if (!res.ok) throw new Error(`Flow step failed (${res.status})`);
  return res.json();
}

export async function searchLegalCases(params: {
  q?: string;
  category?: string;
  court?: string;
  year?: string;
}): Promise<{ total: number; cases: CasePrecedent[]; ist_timestamp: string }> {
  const qs = new URLSearchParams();
  if (params.q) qs.set("q", params.q);
  if (params.category && params.category !== "all") qs.set("category", params.category);
  if (params.court && params.court !== "all") qs.set("court", params.court);
  if (params.year && params.year !== "all") qs.set("year", params.year);

  const res = await fetch(apiUrl(`/api/cases/search?${qs.toString()}`), {
    method: "GET",
    headers: { Accept: "application/json" },
  });
  if (!res.ok) throw new Error(`Case search failed (${res.status})`);
  return res.json();
}

export async function searchLiveOnlineCases(
  query: string,
  language: LanguageCode
): Promise<LiveCaseSearchResponse> {
  const res = await fetch(apiUrl("/api/cases/live-search"), {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query, language }),
  });
  if (!res.ok) throw new Error(`Live online case search failed (${res.status})`);
  return res.json();
}
