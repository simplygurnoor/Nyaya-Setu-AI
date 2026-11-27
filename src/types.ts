export type PortalId = "cooperative" | "constitution" | "women" | "children" | "civil";

export type WorkspaceView = "portals" | "chat" | "flows" | "cases" | "bookmarks";

export type LanguageCode = "en" | "hi" | "pa" | "mr" | "ta" | "te" | "bn" | "gu";

export interface LawArticle {
  id: string;
  category: PortalId;
  route_type: "governance_procedural" | "legal_constitutional";
  title: string;
  statute: string;
  section: string;
  summary: string;
  key_points: string[];
  remedy: string;
  helpline?: string;
  tags: string[];
  related_flow_id?: string | null;
}

export interface CasePrecedent {
  id: string;
  category: PortalId;
  case_title: string;
  citation: string;
  court: string;
  court_level: "Supreme Court" | "High Court" | "Cooperative Tribunal" | "Consumer Commission";
  year: number;
  summary: string;
  legal_principle: string;
  statutes_involved: string[];
  tags: string[];
}

export interface ChatCitation {
  id: string;
  title: string;
  statute: string;
  section: string;
  category: string;
}

export interface RetrievedChunk {
  id: string;
  title: string;
  statute: string;
  section: string;
  route_type: string;
  relevance: number;
}

export interface AttachedDocumentPayload {
  name: string;
  mimeType: string;
  base64Data?: string;
  textContent?: string;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  ist_timestamp: string;
  route?: "governance_procedural" | "legal_constitutional" | "guided_flow" | "case_search";
  route_reason?: string;
  knowledge_base?: string;
  rag_mode?: "hybrid_gemini_rag" | "tfidf_rag";
  rag_warning?: string | null;
  retrieved_chunks?: RetrievedChunk[];
  citations?: ChatCitation[];
  related_cases?: CasePrecedent[];
  suggested_flow_id?: string | null;
  followups?: string[];
  case_context_title?: string;
  document_name?: string;
  flow_draft?: {
    flow_id: string;
    draft_title: string;
    verdict: string;
    draft_text: string;
    english_draft_text?: string;
    translated_language?: string;
    next_actions: string[];
  };
}

export interface FlowSummary {
  id: string;
  category: PortalId;
  title: string;
  short_title: string;
  description: string;
  total_steps: number;
}

export interface FlowStepDef {
  key: string;
  prompt: string;
  type: "choice" | "text" | "textarea";
  options?: string[];
  placeholder: string;
}

export interface FlowDraftResult {
  draft_title: string;
  verdict: string;
  draft_text: string;
  english_draft_text?: string;
  translated_language?: string;
  next_actions: string[];
}

export interface FlowStepResponse {
  flow_id: string;
  title: string;
  completed: boolean;
  step_index: number;
  total_steps: number;
  current_step?: FlowStepDef;
  answers: Record<string, string>;
  result?: FlowDraftResult;
  language?: LanguageCode;
  ist_timestamp: string;
}

export interface LiveCaseSearchResponse {
  query: string;
  summary: string;
  sources: Array<{ title: string; uri: string }>;
  error?: string | null;
  ist_timestamp: string;
}

export interface SavedDraft {
  id: string;
  flow_id: string;
  draft_title: string;
  verdict: string;
  draft_text: string;
  ist_timestamp: string;
}

export interface CitizenProfile {
  name: string;
  contact: string;
  signed_in: boolean;
  signed_in_ist?: string;
}

export interface HealthStatus {
  status: "online" | "fallback";
  ist_time: string;
  total_laws: number;
  total_cases: number;
  total_flows?: number;
  engine?: string;
}
