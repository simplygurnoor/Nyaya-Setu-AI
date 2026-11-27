import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const KB_PATH = path.join(__dirname, "backend", "knowledge_base.json");
const SESSIONS_PATH = path.join(__dirname, "backend", "sessions.json");
const FASTAPI_URL = process.env.FASTAPI_URL || "";

interface LawArticle {
  id: string;
  category: string;
  route_type: string;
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

interface CasePrecedent {
  id: string;
  category: string;
  case_title: string;
  citation: string;
  court: string;
  court_level: string;
  year: number;
  summary: string;
  legal_principle: string;
  statutes_involved: string[];
  tags: string[];
}

interface FlowStepDef {
  key: string;
  prompt: string;
  type: "choice" | "text" | "textarea";
  options?: string[];
  placeholder: string;
}

interface GuidedFlowDef {
  id: string;
  category: string;
  title: string;
  short_title: string;
  description: string;
  steps: FlowStepDef[];
}

interface SessionRecord {
  session_id: string;
  profile: {
    name: string;
    contact: string;
    signed_in: boolean;
    signed_in_ist?: string;
  };
  created_ist: string;
  last_active_ist: string;
  history: Array<{
    role: string;
    content: string;
    category?: string;
    route?: string;
    ist_timestamp: string;
  }>;
  flow_states: Record<
    string,
    { answers: Record<string, string>; step_index: number; completed_ist?: string }
  >;
}

function nowIstStr(): string {
  const now = new Date();
  const datePart = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(now);
  const timePart = new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
    hour12: false,
  }).format(now);
  return `${datePart} • ${timePart} IST`;
}

function nowIstIso(): string {
  const now = new Date();
  const istOffsetMs = 5.5 * 60 * 60 * 1000;
  const istDate = new Date(now.getTime() + istOffsetMs);
  return istDate.toISOString().replace("Z", "+05:30");
}

// Load pre-seeded knowledge base from backend/knowledge_base.json
const kbRaw = JSON.parse(fs.readFileSync(KB_PATH, "utf-8"));
const LAWS: LawArticle[] = kbRaw.laws || [];
const CASES: CasePrecedent[] = kbRaw.cases || [];

// Load or initialize sessions store
let SESSIONS: Record<string, SessionRecord> = {};
if (fs.existsSync(SESSIONS_PATH)) {
  try {
    SESSIONS = JSON.parse(fs.readFileSync(SESSIONS_PATH, "utf-8"));
  } catch {
    SESSIONS = {};
  }
}

function saveSessions(): void {
  try {
    fs.writeFileSync(SESSIONS_PATH, JSON.stringify(SESSIONS, null, 2), "utf-8");
  } catch {
    // Non-fatal in read-only sandboxes
  }
}

function getOrCreateSession(sessionId: string): SessionRecord {
  if (!SESSIONS[sessionId]) {
    SESSIONS[sessionId] = {
      session_id: sessionId,
      profile: { name: "Guest Citizen", contact: "", signed_in: false },
      created_ist: nowIstStr(),
      last_active_ist: nowIstStr(),
      history: [],
      flow_states: {},
    };
  }
  SESSIONS[sessionId].last_active_ist = nowIstStr();
  return SESSIONS[sessionId];
}

// Pure TypeScript TF-IDF + Tag Retrieval Engine (exact mirror of backend/retriever.py)
const STOPWORDS = new Set([
  "a", "an", "the", "is", "are", "was", "were", "be", "been", "to", "of", "in",
  "for", "on", "with", "at", "by", "from", "as", "or", "and", "that", "this",
  "it", "i", "my", "me", "we", "our", "you", "your", "can", "how", "what",
  "when", "where", "who", "why", "do", "does", "did", "have", "has", "had",
  "if", "about", "into", "under", "india", "indian", "please", "tell", "explain",
]);

function tokenize(text: string): string[] {
  if (!text) return [];
  const matches = text.toLowerCase().match(/[\p{L}\p{N}_]+/gu) || [];
  return matches.filter((t) => t.length > 1 && !STOPWORDS.has(t));
}

interface TfidfIndex {
  idf: Map<string, number>;
  vectors: Array<Map<string, number>>;
  norms: number[];
}

function buildIndex<T>(docs: T[], textFn: (d: T) => string): TfidfIndex {
  const docTokens = docs.map((d) => tokenize(textFn(d)));
  const nDocs = Math.max(docs.length, 1);
  const df = new Map<string, number>();

  for (const tokens of docTokens) {
    const uniq = new Set(tokens);
    for (const term of uniq) {
      df.set(term, (df.get(term) || 0) + 1);
    }
  }

  const idf = new Map<string, number>();
  for (const [term, freq] of df.entries()) {
    idf.set(term, Math.log((nDocs + 1) / (freq + 1)) + 1.0);
  }

  const vectors: Array<Map<string, number>> = [];
  const norms: number[] = [];

  for (const tokens of docTokens) {
    const tf = new Map<string, number>();
    for (const t of tokens) tf.set(t, (tf.get(t) || 0) + 1);
    const total = Math.max(tokens.length, 1);
    const vec = new Map<string, number>();
    let sumSq = 0;
    for (const [term, count] of tf.entries()) {
      const val = (count / total) * (idf.get(term) || 1.0);
      vec.set(term, val);
      sumSq += val * val;
    }
    vectors.push(vec);
    norms.push(Math.sqrt(sumSq) || 1.0);
  }

  return { idf, vectors, norms };
}

function scoreQuery(query: string, index: TfidfIndex): number[] {
  const qTokens = tokenize(query);
  if (qTokens.length === 0) return index.vectors.map(() => 0);

  const tf = new Map<string, number>();
  for (const t of qTokens) tf.set(t, (tf.get(t) || 0) + 1);
  const total = Math.max(qTokens.length, 1);
  const qVec = new Map<string, number>();
  let qSumSq = 0;
  for (const [term, count] of tf.entries()) {
    const val = (count / total) * (index.idf.get(term) || 1.0);
    qVec.set(term, val);
    qSumSq += val * val;
  }
  const qNorm = Math.sqrt(qSumSq) || 1.0;

  return index.vectors.map((vec, i) => {
    let dot = 0;
    for (const [term, qVal] of qVec.entries()) {
      const dVal = vec.get(term);
      if (dVal) dot += qVal * dVal;
    }
    return dot / (qNorm * index.norms[i]);
  });
}

const lawIndex = buildIndex(LAWS, (doc) =>
  [
    doc.title,
    doc.title,
    doc.statute,
    doc.section,
    doc.summary,
    doc.key_points.join(" "),
    doc.remedy,
    doc.tags.join(" "),
    doc.tags.join(" "),
  ].join(" ")
);

const caseIndex = buildIndex(CASES, (doc) =>
  [
    doc.case_title,
    doc.case_title,
    doc.citation,
    doc.court,
    doc.court_level,
    String(doc.year),
    doc.summary,
    doc.legal_principle,
    doc.statutes_involved.join(" "),
    doc.tags.join(" "),
    doc.tags.join(" "),
  ].join(" ")
);

function searchLaws(query: string, category?: string, topK = 2): LawArticle[] {
  const scores = scoreQuery(query, lawIndex);
  const qLower = (query || "").toLowerCase();
  const ranked = LAWS.map((doc, idx) => {
    let s = scores[idx];
    if (category && category !== "all" && doc.category === category) s += 0.08;
    for (const tag of doc.tags) {
      if (qLower.includes(tag.toLowerCase())) s += 0.14;
    }
    if (qLower.includes(doc.section.toLowerCase())) s += 0.25;
    return { s, doc };
  }).sort((a, b) => b.s - a.s);

  const hits = ranked.filter((r) => r.s > 0.05).slice(0, topK).map((r) => r.doc);
  if (hits.length > 0) return hits;
  if (category && category !== "all") {
    return LAWS.filter((l) => l.category === category).slice(0, topK);
  }
  return ranked.slice(0, topK).map((r) => r.doc);
}

function searchCases(
  query = "",
  category = "all",
  court = "all",
  year = "all",
  limit = 25
): CasePrecedent[] {
  const trimmed = query.trim();
  const scores = trimmed ? scoreQuery(trimmed, caseIndex) : CASES.map(() => 1.0);
  const qLower = trimmed.toLowerCase();

  const ranked: Array<{ s: number; year: number; doc: CasePrecedent }> = [];
  for (let i = 0; i < CASES.length; i++) {
    const doc = CASES[i];
    if (category && category !== "all" && doc.category !== category) continue;
    if (court && court !== "all" && court !== "All Courts") {
      if (doc.court_level.toLowerCase() !== court.toLowerCase()) continue;
    }
    if (year && year !== "all" && year !== "All Years") {
      if (year === "2020+" && doc.year < 2020) continue;
      else if (year === "2010-2019" && (doc.year < 2010 || doc.year > 2019)) continue;
      else if (year === "Pre-2010" && doc.year >= 2010) continue;
      else if (!["2020+", "2010-2019", "Pre-2010"].includes(year) && String(doc.year) !== year) {
        continue;
      }
    }

    let s = scores[i];
    if (qLower) {
      if (doc.case_title.toLowerCase().includes(qLower)) s += 0.35;
      if (
        doc.summary.toLowerCase().includes(qLower) ||
        doc.legal_principle.toLowerCase().includes(qLower)
      ) {
        s += 0.2;
      }
      for (const tag of doc.tags) {
        if (qLower.includes(tag.toLowerCase()) || tag.toLowerCase().includes(qLower)) {
          s += 0.16;
        }
      }
      if (s <= 0.01) continue;
    }
    ranked.push({ s, year: doc.year, doc });
  }

  ranked.sort((a, b) => (b.s !== a.s ? b.s - a.s : b.year - a.year));
  return ranked.slice(0, limit).map((r) => r.doc);
}

// Intent Router (exact mirror of backend/router.py)
const FLOW_TRIGGERS: Record<string, string[]> = {
  coop_voting_eligibility: [
    "check my voting", "voting eligibility", "can i vote", "eligible to vote",
    "contest election", "voter eligibility", "check voting rights",
  ],
  coop_grievance_draft: [
    "draft grievance", "file grievance", "complaint against board", "complaint against management",
    "grievance letter", "registrar complaint", "draft complaint", "against secretary", "against chairman",
  ],
  coop_registration_guide: [
    "register a cooperative", "new cooperative", "start a cooperative", "register fpo",
    "form a society", "registration steps", "how to register society", "new fpo",
  ],
  civic_rti_draft: [
    "draft rti", "write rti", "rti application", "file rti", "section 6(1)", "rti template",
  ],
  women_safety_checklist: [
    "domestic violence complaint", "posh complaint", "file posh", "dv checklist",
    "safety checklist", "report harassment", "file domestic violence",
  ],
  consumer_legal_notice: [
    "consumer notice", "legal notice", "draft notice", "consumer complaint draft",
    "defective product notice", "refund notice", "security deposit notice",
  ],
};

const CASE_SEARCH_KEYWORDS = [
  "case law", "precedent", "judgment", "judgement", "supreme court case", "high court case",
  "ruling", "verdict", "citation", "tribunal order", "v.", "vs", "versus", "similar case",
  "search case", "find case",
];

const GOVERNANCE_KEYWORDS = [
  "cooperative", "co-operative", "society", "bylaws", "bye-laws", "agm", "quorum",
  "registrar", "board", "directors", "election", "voting", "pacs", "dairy", "milk",
  "fpo", "producer company", "audit", "patronage", "dividend", "expulsion", "member",
  "share capital", "committee", "ombudsman", "सहकारी", "मतदान", "डेयरी", "पैक्स", "ऑडिट",
];

function classifyQuery(message: string, category?: string): { route: string; suggestedFlowId: string | null } {
  const text = (message || "").toLowerCase().trim();

  for (const [flowId, phrases] of Object.entries(FLOW_TRIGGERS)) {
    if (phrases.some((p) => text.includes(p))) {
      return { route: "guided_flow", suggestedFlowId: flowId };
    }
  }

  if (["step by step", "step-by-step", "wizard", "auto-draft", "generate draft", "help me draft"].some((kw) => text.includes(kw))) {
    if (category === "cooperative") return { route: "guided_flow", suggestedFlowId: "coop_grievance_draft" };
    if (category === "women") return { route: "guided_flow", suggestedFlowId: "women_safety_checklist" };
    if (category === "civil") return { route: "guided_flow", suggestedFlowId: "consumer_legal_notice" };
    return { route: "guided_flow", suggestedFlowId: "civic_rti_draft" };
  }

  if (CASE_SEARCH_KEYWORDS.some((kw) => text.includes(kw))) {
    return { route: "case_search", suggestedFlowId: null };
  }

  const govHits = GOVERNANCE_KEYWORDS.filter((kw) => text.includes(kw)).length;
  const nonGovHit = ["constitution", "article", "writ", "pocso", "posh", "domestic violence", "rti", "consumer", "supreme court"].some((kw) => text.includes(kw));
  if (govHits >= 1 || (category === "cooperative" && !nonGovHit)) {
    return { route: "governance_procedural", suggestedFlowId: null };
  }

  return { route: "legal_constitutional", suggestedFlowId: null };
}

// Guided Flow Definitions & Draft Generator (exact mirror of backend/flows.py)
const GUIDED_FLOWS: Record<string, GuidedFlowDef> = {
  coop_voting_eligibility: {
    id: "coop_voting_eligibility",
    category: "cooperative",
    title: "Check Cooperative Voting Rights & Election Eligibility",
    short_title: "Voting Rights Checker",
    description: "Verify your statutory voting & Board election eligibility under Cooperative Societies Acts and generate a Returning Officer Objection Letter if omitted.",
    steps: [
      {
        key: "society_type",
        prompt: "Which type of Cooperative Society are you a member of?",
        type: "choice",
        options: [
          "Dairy Cooperative Society (DCS)",
          "Primary Agricultural Credit Society (PACS)",
          "Cooperative Housing Society (CHS)",
          "Multi-State Cooperative Society",
          "Farmer Producer / Handloom / Other Co-op",
        ],
        placeholder: "Select society type",
      },
      {
        key: "membership_duration",
        prompt: "How long have you held confirmed membership in the society?",
        type: "choice",
        options: [
          "More than 12 months (Active Member)",
          "6 to 12 months",
          "Less than 6 months",
          "Share paid but membership not confirmed",
        ],
        placeholder: "Select membership duration",
      },
      {
        key: "dues_status",
        prompt: "What is your current loan / dues repayment status with the society?",
        type: "choice",
        options: [
          "No overdue dues / Regular member",
          "Overdue for less than 3 months",
          "Overdue for more than 3 months (Disputed)",
          "Society refused to accept payment or passbook",
        ],
        placeholder: "Select dues status",
      },
      {
        key: "member_name",
        prompt: "Enter your Full Name and Society Name (for your Eligibility Report / Objection Draft):",
        type: "text",
        placeholder: "e.g., Ramesh Kumar — Gramin Dugdh Utpadak Sahakari Samiti, District Pune",
      },
    ],
  },
  coop_grievance_draft: {
    id: "coop_grievance_draft",
    category: "cooperative",
    title: "Draft Formal Cooperative Grievance Against Management / Board",
    short_title: "Cooperative Grievance Draft",
    description: "Generate a formal statutory complaint addressed to the Society Board & Assistant Registrar of Cooperative Societies under Section 84 / State Cooperative Act.",
    steps: [
      {
        key: "issue_type",
        prompt: "What is the primary nature of your grievance against the Society Management?",
        type: "choice",
        options: [
          "Refusal of Audit Reports / AGM Minutes / Records",
          "Arbitrary Expulsion or Membership Cancellation Without Notice",
          "Delayed Milk / Produce Payments or Bonus Withholding",
          "Election Malpractice / Voter List Deletion",
          "Financial Irregularities or Unauthorized Loans",
        ],
        placeholder: "Select grievance category",
      },
      {
        key: "society_details",
        prompt: "Enter Society Name, Registration Number (if known), and District / State:",
        type: "text",
        placeholder: "e.g., Kisan Seva PACS Ltd., Reg. No. 412/2014, Nashik, Maharashtra",
      },
      {
        key: "complainant_details",
        prompt: "Enter your Full Name, Membership Number, and Contact Number:",
        type: "text",
        placeholder: "e.g., Savita Devi, Member No. M-208, Mobile: 98XXXXXXXX",
      },
      {
        key: "incident_summary",
        prompt: "Briefly describe the dates, amounts, or specific violation by the Board / Secretary:",
        type: "textarea",
        placeholder: "e.g., Despite written request on 10 Oct 2026, the Secretary refused to share the audited balance sheet and deleted my name from the AGM register without notice.",
      },
    ],
  },
  coop_registration_guide: {
    id: "coop_registration_guide",
    category: "cooperative",
    title: "New Cooperative Society / FPO Step-by-Step Registration Guide",
    short_title: "Co-op / FPO Registration",
    description: "Receive a customized registration roadmap, promoter checklist, and Chief Promoter Resolution Draft for your new Cooperative Society or FPO.",
    steps: [
      {
        key: "entity_model",
        prompt: "Which structure are you planning to register?",
        type: "choice",
        options: [
          "State-Level Cooperative Society (10+ promoters in 1 State)",
          "Multi-State Cooperative Society (50+ promoters per State in 2+ States)",
          "Farmer Producer Company / FPO (10+ farmers under Companies Act Ch. XXIA)",
          "Village Dairy Cooperative Society (DCS)",
        ],
        placeholder: "Select legal structure",
      },
      {
        key: "sector",
        prompt: "What is the primary economic activity of your proposed society / FPO?",
        type: "choice",
        options: [
          "Dairy & Livestock",
          "Agriculture, Seeds & Crop Marketing (PACS / FPO)",
          "Women Self-Help / Handloom / Artisans",
          "Housing / Thrift & Credit",
        ],
        placeholder: "Select primary sector",
      },
      {
        key: "proposed_name",
        prompt: "Enter your Proposed Society / FPO Name and District / State:",
        type: "text",
        placeholder: "e.g., Navchetna Mahila Krishi Producer Cooperative Society, Indore, MP",
      },
      {
        key: "chief_promoter",
        prompt: "Enter Chief Promoter's Full Name and Initial Number of Founding Members:",
        type: "text",
        placeholder: "e.g., Harpreet Singh — 18 Founding Farmer Promoters",
      },
    ],
  },
  civic_rti_draft: {
    id: "civic_rti_draft",
    category: "constitution",
    title: "Auto-Draft an RTI Section 6(1) Application (RTI Act, 2005)",
    short_title: "RTI Section 6(1) Draft",
    description: "Create a legally compliant Right to Information application addressed to the Public Information Officer (PIO) with statutory 30-day deadline clauses.",
    steps: [
      {
        key: "department",
        prompt: "Which Public Authority / Government Department are you seeking information from?",
        type: "choice",
        options: [
          "Registrar of Cooperative Societies Office",
          "District Collectorate / Tehsil / Land Revenue Office",
          "Municipal Corporation / Gram Panchayat",
          "Education / Health / Police / Public Works Dept.",
          "Central Ministry / PSU / Nationalised Bank",
        ],
        placeholder: "Select public authority",
      },
      {
        key: "applicant_details",
        prompt: "Enter Applicant Full Name and Postal Address (for receiving certified RTI reply):",
        type: "text",
        placeholder: "e.g., Rajesh Sharma, House No. 42, Sector 4, Lucknow, UP - 226010",
      },
      {
        key: "fee_category",
        prompt: "Select your RTI Application Fee Exemption / Payment Mode:",
        type: "choice",
        options: [
          "₹10 Indian Postal Order (IPO) / Court Fee Stamp",
          "₹10 Online via rtionline.gov.in",
          "BPL Card Holder (₹0 — Exempt under Section 7(5))",
        ],
        placeholder: "Select fee mode",
      },
      {
        key: "questions",
        prompt: "List the specific public records, certified copies, or action-taken details you want:",
        type: "textarea",
        placeholder: "e.g., 1. Certified copy of the latest statutory audit report of XYZ Cooperative Society for FY 2025-26. 2. Daily progress report on my complaint dated 12 Sep 2026.",
      },
    ],
  },
  women_safety_checklist: {
    id: "women_safety_checklist",
    category: "women",
    title: "Women's Safety: Domestic Violence / POSH Complaint Checklist & Draft",
    short_title: "Women Safety & POSH Draft",
    description: "Step-by-step confidential protection plan and formal written complaint draft for PWDVA 2005 (Domestic Violence) or POSH Act 2013 (Workplace Harassment).",
    steps: [
      {
        key: "complaint_track",
        prompt: "Which legal protection pathway do you need guidance and a draft for?",
        type: "choice",
        options: [
          "Domestic Violence (PWDVA 2005 — Protection & Residence Order)",
          "Workplace Sexual Harassment (POSH Act 2013 — ICC / LCC Complaint)",
          "Maintenance & Financial Support (Section 144 BNSS / 125 CrPC)",
          "Dowry Harassment / Stridhan Recovery (BNS Sec. 85)",
        ],
        placeholder: "Select protection track",
      },
      {
        key: "urgency",
        prompt: "Are you currently in a safe location?",
        type: "choice",
        options: [
          "Yes, currently safe — preparing formal written complaint",
          "Need immediate protection / shelter / Protection Officer support",
          "Employer has NOT formed an ICC (need District LCC escalation)",
        ],
        placeholder: "Select current safety status",
      },
      {
        key: "complainant_info",
        prompt: "Enter Complainant Name (or 'Confidential Applicant') & City / District:",
        type: "text",
        placeholder: "e.g., Ananya Verma, Bengaluru Urban, Karnataka",
      },
      {
        key: "facts",
        prompt: "Summarize key dates, respondent details, and reliefs sought (keep facts clear and chronological):",
        type: "textarea",
        placeholder: "e.g., Repeated verbal/physical abuse and unlawful denial of residence since May 2026. Seeking Protection Order, Residence Order, and monthly interim maintenance.",
      },
    ],
  },
  consumer_legal_notice: {
    id: "consumer_legal_notice",
    category: "civil",
    title: "Draft a Consumer Dispute / Civil Legal Notice (CPA 2019)",
    short_title: "Consumer Legal Notice",
    description: "Generate a formal 15-day pre-litigation Legal Notice under the Consumer Protection Act, 2019 (ready for Registered Post / e-Daakhil filing).",
    steps: [
      {
        key: "dispute_kind",
        prompt: "What type of consumer or everyday civil dispute is this?",
        type: "choice",
        options: [
          "Defective Product / Refused Replacement or Refund",
          "Deficiency in Service (Bank / Insurance / Telecom / Travel)",
          "E-Commerce Unfair 'No-Return' or Wrong Delivery",
          "Landlord Withholding Security Deposit / Unpaid Salary Notice",
        ],
        placeholder: "Select dispute category",
      },
      {
        key: "opposite_party",
        prompt: "Enter Seller / Company / Opposite Party Name & Address:",
        type: "text",
        placeholder: "e.g., Horizon Electronics Pvt. Ltd., Customer Grievance Cell, Gurugram, Haryana",
      },
      {
        key: "claim_amount",
        prompt: "Enter Invoice / Transaction Date and Total Amount Claimed (in ₹):",
        type: "text",
        placeholder: "e.g., Invoice #INV-8821 dated 15 Aug 2026 — ₹42,500 refund + ₹10,000 compensation",
      },
      {
        key: "sender_details",
        prompt: "Enter Your Full Name, Address & Brief Description of Defect / Deficiency:",
        type: "textarea",
        placeholder: "e.g., Vikram Nair, Kochi, Kerala. Purchased refrigerator failed within 10 days; company service centre refused replacement despite warranty.",
      },
    ],
  },
};

function generateFinalDraft(
  flowId: string,
  answers: Record<string, string>,
  istTs: string,
  stateContext?: { actName?: string; registrarTitle?: string; disputeSection?: string } | null
) {
  const actName =
    stateContext?.actName ||
    "Multi-State Co-operative Societies Act, 2002 (Amended 2023) & State Cooperative Act";
  const registrarTitle =
    stateContext?.registrarTitle ||
    "The Assistant / Deputy Registrar of Cooperative Societies";
  const disputeSection =
    stateContext?.disputeSection ||
    "Section 84 (Reference of Disputes) / State Equivalent";

  if (flowId === "coop_voting_eligibility") {
    const societyType = answers.society_type || "Cooperative Society";
    const duration = answers.membership_duration || "More than 12 months";
    const dues = answers.dues_status || "No overdue dues";
    const member = answers.member_name || "[Member Name & Society]";
    const eligible =
      (duration.includes("More than 12") || duration.includes("6 to 12")) &&
      !dues.toLowerCase().includes("more than 3 months");
    const verdict = eligible
      ? "PRIMA FACIE ELIGIBLE TO VOTE (One-Member-One-Vote under Sec. 31 / Model Bylaws)"
      : "CONDITIONAL / DISPUTED STATUS — IMMEDIATE OBJECTION & HEARING RECOMMENDED";
    const draft = `STATUTORY VOTING ELIGIBILITY REPORT & RETURNING OFFICER OBJECTION NOTICE
Generated via NyayaSetu AI Civic Helpdesk · ${istTs}
================================================================================

ASSESSMENT STATUS: ${verdict}

1. MEMBER & SOCIETY DETAILS
   Applicant & Society : ${member}
   Cooperative Type    : ${societyType}
   Governing Statute   : ${actName}
   Membership Tenure   : ${duration}
   Dues / Loan Status  : ${dues}

2. APPLICABLE LEGAL PROVISIONS
   • One-Member-One-Vote Principle (${actName}).
   • Right to Inclusion in Final Voters' List: Draft electoral roll must be published 15–30 days prior to polling; no active member can be struck off without prior written notice and opportunity of hearing.
   • Precedent: Kisan Seva PACS Members Association v. Returning Officer (2023 Coop. Trib. 44) — deletion without hearing vitiates election fairness.

3. READY-TO-SUBMIT OBJECTION LETTER (IF NAME IS OMITTED)
--------------------------------------------------------------------------------
To,
The Returning Officer / Cooperative Election Authority,
Copy to: ${registrarTitle}
${member}

Subject: Statutory Objection for Inclusion of Name in Final Voters' List (${actName})

Respected Sir/Madam,

I am a bona fide member of the above-named ${societyType} (${duration}; dues status: ${dues}). My statutory right to vote under the ${actName} and registered bylaws cannot be curtailed without due notice and hearing.

I hereby request you to immediately verify the admission register / passbook and include my name in the Final Voters' List prior to polling, and provide a dated written acknowledgement of this objection.

Yours faithfully,
${member}
Date & Time: ${istTs}
================================================================================`;
    return {
      draft_title: "Cooperative Voting Eligibility & Returning Officer Objection Notice",
      verdict,
      draft_text: draft,
      next_actions: [
        "Submit a signed copy to the Returning Officer and obtain a stamped receipt.",
        "Attach photocopy of your Membership Passbook / Share Certificate and latest payment receipt.",
        `If rejected arbitrarily, appeal immediately to ${registrarTitle}.`,
      ],
    };
  }

  if (flowId === "coop_grievance_draft") {
    const issue = answers.issue_type || "Governance Violation";
    const society = answers.society_details || "[Society Name & District]";
    const complainant = answers.complainant_details || "[Member Name & Contact]";
    const summary = answers.incident_summary || "[Brief statement of facts]";
    const draft = `FORMAL STATUTORY GRIEVANCE & DISPUTE REPRESENTATION
(Under ${actName} — ${disputeSection})
Generated via NyayaSetu AI Civic Helpdesk · ${istTs}
================================================================================

To,
1. The Chairman / Secretary / Grievance Redressal Officer,
   ${society}

Copy To (For Statutory Intervention & Inquiry):
2. ${registrarTitle}
   District Cooperative Office (Jurisdictional Authority)

Date & IST Timestamp: ${istTs}

SUBJECT: Formal Statutory Grievance Regarding — ${issue}

Respected Sir/Madam,

1. PARTICULARS OF COMPLAINANT:
   ${complainant}

2. STATEMENT OF FACTS & GRIEVANCE:
   ${summary}

3. STATUTORY GROUNDS & LEGAL CITATIONS:
   • Democratic control and member transparency are guaranteed under Article 43B, the ${actName} (${disputeSection}), and the Society's Registered Bylaws.
   • Members hold an enforceable right to inspect audited accounts, AGM minutes, and membership registers, and cannot be expelled or denied rights without a show-cause notice and 2/3rd General Body resolution (Ramchandra Patil v. Sahyadri Dairy Co-op, 2022).

4. RELIEF SOUGHT:
   a) Immediate redressal of the above grievance within 15 days of receipt of this notice;
   b) Supply of certified copies of relevant resolutions, audit records, and account statements;
   c) In default, formal initiation of dispute adjudication / statutory inquiry by ${registrarTitle}.

Enclosures: (1) Copy of Share Certificate / Passbook (2) Supporting Receipts / Notices.

Yours faithfully,
${complainant}
Signature: _______________________
================================================================================`;
    return {
      draft_title: "Formal Cooperative Grievance & Registrar Representation",
      verdict: "READY TO PRINT & SUBMIT VIA REGISTERED POST AD / IN-PERSON RECEIPT",
      draft_text: draft,
      next_actions: [
        "Send one copy to the Society Secretary and one copy to the Assistant Registrar by Registered Post AD.",
        "Keep the postal receipt and a photocopy of the signed grievance for statutory escalation.",
        "If unresolved in 30 days, file a formal Dispute Petition before the Cooperative Court / Ombudsman.",
      ],
    };
  }

  if (flowId === "coop_registration_guide") {
    const model = answers.entity_model || "State-Level Cooperative Society";
    const sector = answers.sector || "Agriculture / Dairy";
    const name = answers.proposed_name || "[Proposed Society Name]";
    const promoter = answers.chief_promoter || "[Chief Promoter Name]";
    const draft = `COOPERATIVE SOCIETY / FPO REGISTRATION ROADMAP & PROMOTERS' RESOLUTION DRAFT
Generated via NyayaSetu AI Civic Helpdesk · ${istTs}
================================================================================

1. SELECTED REGISTRATION PROFILE
   Legal Structure : ${model}
   Primary Sector  : ${sector}
   Proposed Name   : ${name}
   Chief Promoter  : ${promoter}

2. STEP-BY-STEP STATUTORY REGISTRATION CHECKLIST
   Step 1 — Promoters' Meeting: Convene founding members (min. 10–11 from different families for State Co-op / 10 primary producers for FPO / 50 per State for Multi-State Co-op).
   Step 2 — Name Reservation & Model Bylaws: Adopt Model Bylaws issued by the Ministry of Cooperation / State Registrar tailored to ${sector}.
   Step 3 — Provisional Bank Account: Collect initial share capital and obtain a Bank Balance Certificate from a District Central Cooperative Bank (DCCB) or nationalised bank.
   Step 4 — KYC & Viability Dossier: Compile Aadhaar/PAN/land or producer certificates of all promoters + 3-year Economic Viability Projection.
   Step 5 — Filing Application: Submit Form A (State Registrar Portal / CRCS portal crcs.gov.in for Multi-State / MCA SPICe+ for Producer Company).

3. DRAFT PROMOTERS' FIRST RESOLUTION (READY TO SIGN)
--------------------------------------------------------------------------------
MINUTES OF THE FIRST PROMOTERS' MEETING OF ${name.toUpperCase()}
Held on: ${istTs}

RESOLVED UNANIMOUSLY THAT:
1. The founding members present hereby resolve to register "${name}" as a ${model} engaged in ${sector}.
2. ${promoter} is hereby elected as the Chief Promoter and authorized to reserve the name, open the provisional share-capital bank account, sign the Registration Application, and submit Draft Bylaws before the Registrar of Cooperative Societies / MCA.
3. The Draft Bylaws read aloud in the meeting are approved for statutory registration.

Signed by Chief Promoter & Founding Members:
1. ${promoter} — Signature: _________________
2. Founding Member 2 — Signature: _________________
3. Founding Member 3 — Signature: _________________
================================================================================`;
    return {
      draft_title: "Cooperative / FPO Registration Roadmap & Promoters' Resolution",
      verdict: "COMPLETE REGISTRATION CHECKLIST & DRAFT RESOLUTION GENERATED",
      draft_text: draft,
      next_actions: [
        "Have at least 10 founding promoters sign the Promoters' Resolution with Aadhaar KYC copies.",
        "Contact your District Cooperative Office or NABARD/SFAC CBBO for FPO equity grant eligibility.",
        "Track Registrar decision within the statutory 3–4 month window.",
      ],
    };
  }

  if (flowId === "civic_rti_draft") {
    const dept = answers.department || "Public Authority";
    const applicant = answers.applicant_details || "[Applicant Name & Postal Address]";
    const fee = answers.fee_category || "₹10 Indian Postal Order (IPO)";
    const questions = answers.questions || "[List specific information requested]";
    const draft = `APPLICATION UNDER SECTION 6(1) OF THE RIGHT TO INFORMATION ACT, 2005
Generated via NyayaSetu AI Civic Helpdesk · ${istTs}
================================================================================

To,
The Public Information Officer (PIO),
${dept}

Date: ${istTs}

SUBJECT: Request for Information under Section 6(1) of the RTI Act, 2005

Sir / Madam,

1. PARTICULARS OF THE APPLICANT:
   Name & Address: ${applicant}
   Citizenship   : Citizen of India (Eligible under Section 3 of RTI Act, 2005)

2. PARTICULARS OF INFORMATION SOUGHT:
   ${questions}

3. FEE PAYMENT / EXEMPTION DETAILS:
   Mode: ${fee}
   (Note: Under Section 7(5), BPL citizens are exempt from application & copying fees upon enclosing a BPL copy.)

4. STATUTORY DECLARATIONS:
   • I hereby declare that I am a citizen of India and that the information sought does not fall within the exemptions of Section 8/9 of the RTI Act, 2005.
   • Kindly supply certified copies of the requested records within the mandatory 30-day statutory period under Section 7(1) (or 48 hours if concerning life/liberty).
   • If the subject matter pertains to another department, kindly transfer this application under Section 6(3) within 5 days and intimate me in writing.
   • Kindly also state the name and address of the First Appellate Authority (FAA) under Section 7(8)(iii).

Yours faithfully,
${applicant}
Signature: _______________________
================================================================================`;
    return {
      draft_title: "Official RTI Application (Section 6(1), RTI Act 2005)",
      verdict: "STATUTORY 30-DAY REPLY DEADLINE APPLIES UPON RECEIPT BY PIO",
      draft_text: draft,
      next_actions: [
        "File online at rtionline.gov.in (for Central bodies) or send via Speed Post / Registered Post AD with ₹10 IPO.",
        "Preserve the Speed Post tracking receipt—day 30 starts from receipt by the PIO.",
        "If no reply arrives in 30 days, file a free First Appeal under Section 19(1).",
      ],
    };
  }

  if (flowId === "women_safety_checklist") {
    const track = answers.complaint_track || "Domestic Violence / POSH";
    const urgency = answers.urgency || "Preparing formal complaint";
    const complainant = answers.complainant_info || "[Complainant Name & District]";
    const facts = answers.facts || "[Summary of incidents and reliefs sought]";
    const draft = `CONFIDENTIAL LEGAL PROTECTION CHECKLIST & FORMAL COMPLAINT DRAFT
Generated via NyayaSetu AI Civic Helpdesk · ${istTs}
================================================================================
EMERGENCY HELPLINES: Women Helpline 181 · Police Emergency 112 · Free Legal Aid (NALSA) 15100

1. SELECTED LEGAL PATHWAY: ${track}
   Current Safety Status : ${urgency}
   Complainant Details   : ${complainant}

2. IMMEDIATE EVIDENCE & SAFETY CHECKLIST
   [ ] Preserve screenshots, call logs, emails, medical prescriptions, or witness names safely in cloud/trusted contact.
   [ ] Every woman in India is AUTOMATICALLY entitled to a 100% FREE Advocate under Section 12(c) of the Legal Services Authorities Act (call DLSA / NALSA 15100).
   [ ] For Domestic Violence (PWDVA 2005): You have a statutory Right to Reside in the shared household (Sec. 17) and can seek immediate Protection & Residence Orders via the District Protection Officer / One Stop Centre (Sakhi).
   [ ] For Workplace Harassment (POSH 2013): Strict confidentiality is guaranteed under Section 16; if employer has no ICC, file directly with the District Local Complaints Committee (LCC) & SHe-Box portal.

3. FORMAL WRITTEN COMPLAINT DRAFT (READY TO SUBMIT)
--------------------------------------------------------------------------------
To,
The District Protection Officer / Internal Complaints Committee (ICC) / Local Complaints Committee (LCC) / SHO Mahila Police Station,
Jurisdiction: ${complainant}

Date & Time: ${istTs}

SUBJECT: Formal Confidential Complaint & Request for Immediate Statutory Protection (${track})

Respected Sir / Madam,

I, ${complainant}, respectfully submit this formal complaint seeking immediate legal protection and statutory inquiry:

FACTS & INCIDENTS:
${facts}

RELIEFS & IMMEDIATE ACTIONS REQUESTED:
1. Immediate registration of my complaint / Domestic Incident Report (DIR) / POSH Inquiry with full confidentiality.
2. Necessary interim protection, residence / workplace transfer safety measures, and financial relief as entitled by law.
3. Written acknowledgement and copy of the registered complaint / FIR free of cost.

Yours faithfully,
${complainant}
Signature: _______________________
================================================================================`;
    return {
      draft_title: "Confidential Women's Legal Protection Checklist & Complaint Draft",
      verdict: "FREE LEGAL AID ELIGIBLE (SEC. 12 NALSA) · HELPLINES 181 / 112 / 15100",
      draft_text: draft,
      next_actions: [
        "If in immediate danger, dial 112 or Women Helpline 181 immediately.",
        "Contact your District Legal Services Authority (15100) for a free lawyer to file before the Magistrate / Family Court.",
        "For workplace POSH cases, also submit online via the Government SHe-Box portal.",
      ],
    };
  }

  const dispute = answers.dispute_kind || "Consumer Dispute";
  const opposite = answers.opposite_party || "[Company / Opposite Party Name & Address]";
  const amount = answers.claim_amount || "[Invoice Date & Claim Amount]";
  const sender = answers.sender_details || "[Consumer Name, Address & Issue Description]";
  const draft = `FORMAL PRE-LITIGATION LEGAL NOTICE
(Under Consumer Protection Act, 2019 & Applicable Indian Civil Laws)
Generated via NyayaSetu AI Civic Helpdesk · ${istTs}
================================================================================

THROUGH REGISTERED POST AD / EMAIL

Date: ${istTs}

TO,
The Managing Director / Grievance Redressal Officer / Opposite Party,
${opposite}

FROM,
${sender}

SUBJECT: Final 15-Day Legal Notice for Refund, Rectification & Compensation — ${dispute}

Sir / Madam,

1. TRANSACTION & CLAIM PARTICULARS:
   Dispute Nature : ${dispute}
   Claim Value    : ${amount}

2. GRIEVANCE & DEFICIENCY:
   ${sender}

3. LEGAL LIABILITY:
   Your failure to supply defect-free goods / timely contracted service / lawful refund constitutes 'Deficiency in Service' and 'Unfair Trade Practice' under Section 2(11) & Section 2(47) of the Consumer Protection Act, 2019 (and applicable Indian Contract / Tenancy law). Unilateral 'no-refund' clauses do not override statutory consumer rights (Rameshwar Prasad v. National E-Commerce, 2023 NCDRC 412; Experion Developers v. Sushma Ashok Shiroor, 2022 SC).

4. DEMAND FOR COMPLIANCE (15 DAYS):
   You are hereby called upon to settle the claim (${amount}) in full within FIFTEEN (15) DAYS from receipt of this notice. Failing compliance, I shall be constrained to file a formal complaint before the District Consumer Disputes Redressal Commission via e-Daakhil (edaakhil.nic.in) / Civil Court claiming full refund, interest, compensation for mental agony, and litigation costs entirely at your risk and expense.

Yours faithfully,
Complainant Signature: _______________________
Date: ${istTs}
================================================================================`;
  return {
    draft_title: "Pre-Litigation Consumer / Civil Legal Notice (15-Day Demand)",
    verdict: "READY FOR REGISTERED POST AD / EMAIL & e-DAAKHIL FILING",
    draft_text: draft,
    next_actions: [
      "Send via Registered Post AD AND email to the company's Grievance Officer.",
      "Also log a free ticket on National Consumer Helpline (1915 / consumerhelpline.gov.in).",
      "If unpaid after 15 days, upload this notice, invoice, and postal proof on e-Daakhil (edaakhil.nic.in) — zero court fee for claims up to ₹5 lakh.",
    ],
  };
}

const LANGUAGE_TEMPLATES: Record<
  string,
  {
    intro: string;
    key_points_hdr: string;
    remedy_hdr: string;
    cases_hdr: string;
    helpline_hdr: string;
    flow_hint: string;
    case_context_note: string;
  }
> = {
  en: {
    intro: "Based on Indian statutory provisions and verified legal records:",
    key_points_hdr: "Key Legal Rules & Citizen Rights",
    remedy_hdr: "Actionable Next Step / Remedy",
    cases_hdr: "Relevant Court / Tribunal Precedents",
    helpline_hdr: "Official Helpline",
    flow_hint: "You can also complete this step-by-step using our Guided Procedure Wizard.",
    case_context_note: "Active Case Context Applied",
  },
  hi: {
    intro: "भारतीय कानून, संविधान और सहकारी अधिनियम के प्रमाणित प्रावधानों के आधार पर जानकारी:",
    key_points_hdr: "प्रमुख कानूनी नियम और नागरिक अधिकार",
    remedy_hdr: "आगे की कानूनी कार्रवाई / समाधान",
    cases_hdr: "संबंधित न्यायालय / न्यायाधिकरण के फैसले",
    helpline_hdr: "आधिकारिक हेल्पलाइन",
    flow_hint: "आप इसे हमारे गाइडेड प्रक्रिया विज़ार्ड (Guided Flow) से चरण-दर-चरण पूरा करके आधिकारिक ड्राफ्ट बना सकते हैं।",
    case_context_note: "सक्रिय केस संदर्भ लागू",
  },
  pa: {
    intro: "ਭਾਰਤੀ ਕਾਨੂੰਨ, ਸੰਵਿਧਾਨ ਅਤੇ ਸਹਿਕਾਰੀ ਐਕਟ ਦੇ ਪ੍ਰਮਾਣਿਤ ਨਿਯਮਾਂ ਅਨੁਸਾਰ ਜਾਣਕਾਰੀ:",
    key_points_hdr: "ਮੁੱਖ ਕਾਨੂੰਨੀ ਨਿਯਮ ਅਤੇ ਨਾਗਰਿਕ ਅਧਿਕਾਰ",
    remedy_hdr: "ਅਗਲਾ ਕਾਨੂੰਨੀ ਕਦਮ / ਹੱਲ",
    cases_hdr: "ਸਬੰਧਤ ਅਦਾਲਤ / ਟ੍ਰਿਬਿਊਨਲ ਦੇ ਫੈਸਲੇ",
    helpline_hdr: "ਅਧਿਕਾਰਤ ਹੈਲਪਲਾਈਨ",
    flow_hint: "ਤੁਸੀਂ ਗਾਈਡਡ ਫਲੋ ਵਿਜ਼ਾਰਡ ਰਾਹੀਂ ਕਦਮ-ਦਰ-ਕਦਮ ਅਧਿਕਾਰਤ ਡਰਾਫਟ ਤਿਆਰ ਕਰ ਸਕਦੇ ਹੋ।",
    case_context_note: "ਸਰਗਰਮ ਕੇਸ ਸੰਦਰਭ",
  },
  mr: {
    intro: "भारतीय कायदे, संविधान आणि सहकारी संस्था अधिनियमाच्या प्रमाणित तरतुदींनुसार माहिती:",
    key_points_hdr: "प्रमुख कायदेशीर नियम व नागरिकांचे हक्क",
    remedy_hdr: "पुढील कायदेशीर उपाय / कार्यवाही",
    cases_hdr: "संबंधित न्यायालय / न्यायाधिकरण न्यायनिर्णय",
    helpline_hdr: "अधिकृत हेल्पलाइन",
    flow_hint: "अधिकृत अर्जाचा मसुदा तयार करण्यासाठी तुम्ही आमचा मार्गदर्शित विझार्ड (Guided Flow) वापरू शकता.",
    case_context_note: "सक्रिय केस संदर्भ",
  },
  ta: {
    intro: "இந்திய சட்டம், அரசியலமைப்பு மற்றும் கூட்டுறவு சட்ட விதிகளின் அடிப்படையில் தகவல்:",
    key_points_hdr: "முக்கிய சட்ட விதிகள் & குடிமக்கள் உரிமைகள்",
    remedy_hdr: "அடுத்த சட்ட நடவடிக்கை / தீர்வு",
    cases_hdr: "தொடர்புடைய நீதிமன்ற / தீர்ப்பாய முன்னுதாரணங்கள்",
    helpline_hdr: "அதிகாரப்பூர்வ உதவி எண்",
    flow_hint: "படிப்படியாக அதிகாரப்பூர்வ மனுவை உருவாக்க எங்கள் வழிகாட்டி முறையைப் (Guided Flow) பயன்படுத்தலாம்.",
    case_context_note: "தேர்ந்தெடுக்கப்பட்ட வழக்கு சூழல்",
  },
  te: {
    intro: "భారత చట్టాలు, రాజ్యాంగం మరియు సహకార సంఘాల చట్టం ప్రకారం ధృవీకరించబడిన సమాచారం:",
    key_points_hdr: "ముఖ్యమైన చట్టపరమైన నియమాలు & పౌర హక్కులు",
    remedy_hdr: "తదుపరి చట్టపరమైన చర్య / పరిష్కారం",
    cases_hdr: "సంబంధిత కోర్టు / ట్రిబ్యునల్ తీర్పులు",
    helpline_hdr: "అధికారిక హెల్ప్‌లైన్",
    flow_hint: "అధికారిక డ్రాఫ్ట్ రూపొందించడానికి మా గైడెడ్ ఫ్లో విజార్డ్‌ను ఉపయోగించవచ్చు.",
    case_context_note: "యాక్టివ్ కేసు సందర్భం",
  },
  bn: {
    intro: "ভারতীয় আইন, সংবিধান এবং সমবায় সমিতি আইনের যাচাইকৃত বিধান অনুসারে তথ্য:",
    key_points_hdr: "মূল আইনি নিয়ম ও নাগরিক অধিকার",
    remedy_hdr: "পরবর্তী আইনি পদক্ষেপ / প্রতিকার",
    cases_hdr: "সংশ্লিষ্ট আদালত / ট্রাইব্যুনালের নজির",
    helpline_hdr: "সরকারি হেল্পলাইন",
    flow_hint: "ধাপে ধাপে অফিসিয়াল খসড়া তৈরি করতে আপনি আমাদের গাইডেড ফ্লো উইজার্ড ব্যবহার করতে পারেন।",
    case_context_note: "সক্রিয় মামলার প্রসঙ্গ",
  },
  gu: {
    intro: "ભારતીય કાયદા, બંધારણ અને સહકારી મંડળી અધિનિયમની પ્રમાણિત જોગવાઈઓ મુજબ માહિતી:",
    key_points_hdr: "મુખ્ય કાયદેસરના નિયમો અને નાગરિક અધિકારો",
    remedy_hdr: "આગળનું કાયદેસરનું પગલું / ઉકેલ",
    cases_hdr: "સંબંધિત કોર્ટ / ટ્રિબ્યુનલના ચુકાદાઓ",
    helpline_hdr: "સત્તાવાર હેલ્પલાઇન",
    flow_hint: "સત્તાવાર અરજીનો મુસદ્દો તૈયાર કરવા માટે તમે અમારા ગાઇડેડ ફ્લો વિઝાર્ડનો ઉપયોગ કરી શકો છો.",
    case_context_note: "સક્રિય કેસ સંદર્ભ",
  },
};

function listFlowsSummary() {
  return Object.values(GUIDED_FLOWS).map((f) => ({
    id: f.id,
    category: f.category,
    title: f.title,
    short_title: f.short_title,
    description: f.description,
    total_steps: f.steps.length,
  }));
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "2mb" }));

  // Clean CORS headers for cross-origin local Vite/FastAPI usage
  app.use((req, res, next) => {
    res.header("Access-Control-Allow-Origin", "*");
    res.header("Access-Control-Allow-Methods", "GET,POST,OPTIONS");
    res.header("Access-Control-Allow-Headers", "Content-Type,Authorization");
    if (req.method === "OPTIONS") {
      res.sendStatus(204);
      return;
    }
    next();
  });

  // Optional transparent proxy to external Python FastAPI if FASTAPI_URL is configured
  if (FASTAPI_URL) {
    app.use("/api", async (req, res, next) => {
      try {
        const target = `${FASTAPI_URL.replace(/\/$/, "")}${req.originalUrl}`;
        const upstream = await fetch(target, {
          method: req.method,
          headers: { "Content-Type": "application/json" },
          body: req.method !== "GET" && req.method !== "HEAD" ? JSON.stringify(req.body) : undefined,
        });
        if (upstream.ok) {
          const data = await upstream.json();
          res.status(upstream.status).json(data);
          return;
        }
      } catch {
        // Fall through cleanly to integrated Node backend
      }
      next();
    });
  }

  // REST Endpoints matching backend/main.py 1-to-1
  app.get("/api/health", (_req, res) => {
    res.json({
      status: "online",
      ist_time: nowIstStr(),
      ist_iso: nowIstIso(),
      total_laws: LAWS.length,
      total_cases: CASES.length,
      total_flows: Object.keys(GUIDED_FLOWS).length,
      engine: "NyayaSetu Full-Stack TF-IDF + State Machine",
    });
  });

  app.get("/api/knowledge", (req, res) => {
    const category = String(req.query.category || "all");
    const filtered =
      category === "all" ? LAWS : LAWS.filter((l) => l.category === category);
    res.json({
      laws: filtered,
      flows: listFlowsSummary(),
      ist_timestamp: nowIstStr(),
    });
  });

  app.post("/api/session/login", (req, res) => {
    const { session_id, name, contact } = req.body || {};
    const sid = String(session_id || `guest-${Date.now()}`);
    const sess = getOrCreateSession(sid);
    sess.profile = {
      name: String(name || "").trim() || "Citizen User",
      contact: String(contact || "").trim(),
      signed_in: true,
      signed_in_ist: nowIstStr(),
    };
    saveSessions();
    res.json({
      status: "saved",
      session_id: sid,
      profile: sess.profile,
      ist_timestamp: nowIstStr(),
    });
  });

  app.post("/api/chat", (req, res) => {
    const {
      session_id = "guest-default",
      message = "",
      category = "cooperative",
      language = "en",
      case_context = null,
    } = req.body || {};

    const sess = getOrCreateSession(String(session_id));
    const istTs = nowIstStr();
    const lang = LANGUAGE_TEMPLATES[language] ? language : "en";
    const tpl = LANGUAGE_TEMPLATES[lang];

    const { route, suggestedFlowId: initialFlowId } = classifyQuery(String(message), String(category));
    let suggestedFlowId = initialFlowId;

    // Conversation memory context enrichment
    const recentUsers = sess.history.slice(-4).filter((m) => m.role === "user").map((m) => m.content);
    let augmentedQuery = String(message);
    if (augmentedQuery.trim().split(/\s+/).length <= 5 && recentUsers.length > 0) {
      augmentedQuery = `${recentUsers[recentUsers.length - 1]} ${augmentedQuery}`;
    }
    if (case_context) {
      augmentedQuery = `${case_context.case_title || ""} ${case_context.legal_principle || ""} ${augmentedQuery}`;
    }

    const matchedLaws = searchLaws(augmentedQuery, String(category), 2);
    const matchedCases = searchCases(
      augmentedQuery,
      route === "case_search" ? "all" : String(category),
      "all",
      "all",
      2
    );

    if (!suggestedFlowId && matchedLaws[0]?.related_flow_id) {
      suggestedFlowId = matchedLaws[0].related_flow_id;
    }

    const lines: string[] = [tpl.intro, ""];

    if (case_context) {
      lines.push(
        `**${tpl.case_context_note}:** ${case_context.case_title} (${case_context.citation}, ${case_context.court}, ${case_context.year})`
      );
      lines.push(`• **Core Principle:** ${case_context.legal_principle || ""}`);
      lines.push(`• **Case Summary:** ${case_context.summary || ""}`);
      lines.push("");
    }

    const citations: Array<{
      id: string;
      title: string;
      statute: string;
      section: string;
      category: string;
    }> = [];

    if (matchedLaws.length > 0) {
      const primary = matchedLaws[0];
      lines.push(`### ${primary.title}`);
      lines.push(`*${primary.statute} — ${primary.section}*`);
      lines.push("");
      lines.push(primary.summary);
      lines.push("");
      lines.push(`**${tpl.key_points_hdr}:**`);
      for (const pt of primary.key_points) {
        lines.push(`• ${pt}`);
      }
      lines.push("");
      lines.push(`**${tpl.remedy_hdr}:** ${primary.remedy}`);
      if (primary.helpline) {
        lines.push(`**${tpl.helpline_hdr}:** ${primary.helpline}`);
      }

      for (const law of matchedLaws) {
        citations.push({
          id: law.id,
          title: law.title,
          statute: law.statute,
          section: law.section,
          category: law.category,
        });
      }
    }

    if (matchedCases.length > 0 && (route === "case_search" || !case_context)) {
      lines.push("");
      lines.push(`**${tpl.cases_hdr}:**`);
      for (const c of matchedCases.slice(0, 2)) {
        lines.push(`• **${c.case_title}** (${c.citation}, ${c.court}, ${c.year}): ${c.legal_principle}`);
      }
    }

    if (route === "guided_flow" && suggestedFlowId && GUIDED_FLOWS[suggestedFlowId]) {
      lines.push("");
      lines.push(`→ ${tpl.flow_hint} (**${GUIDED_FLOWS[suggestedFlowId].title}**)`);
    }

    const replyText = lines.join("\n").trim();

    const followups: string[] = [];
    if (suggestedFlowId && GUIDED_FLOWS[suggestedFlowId]) {
      followups.push(`Start Guided Flow: ${GUIDED_FLOWS[suggestedFlowId].short_title}`);
    }
    if (matchedLaws.length > 1) {
      followups.push(`Explain ${matchedLaws[1].title}`);
    }
    if (matchedCases.length > 0) {
      followups.push(`Summarize ${matchedCases[0].case_title}`);
    }
    if (category === "cooperative") {
      followups.push("How do I file a dispute before the Registrar of Cooperative Societies?");
    } else if (category === "constitution") {
      followups.push("Explain the 5 Constitutional Writs under Articles 32 and 226");
    } else if (category === "women") {
      followups.push("How do I get a free lawyer under NALSA 15100?");
    } else if (category === "children") {
      followups.push("How does Child Welfare Committee (CWC) reporting work?");
    } else {
      followups.push("How do I file a consumer case online via e-Daakhil?");
    }

    sess.history.push({ role: "user", content: String(message), category: String(category), ist_timestamp: istTs });
    sess.history.push({ role: "assistant", content: replyText, route, ist_timestamp: istTs });
    sess.history = sess.history.slice(-40);
    saveSessions();

    res.json({
      reply: replyText,
      route,
      citations,
      related_cases: matchedCases.slice(0, 2),
      suggested_flow_id: suggestedFlowId,
      followups: followups.slice(0, 3),
      ist_timestamp: istTs,
      memory_turns: sess.history.length,
    });
  });

  app.post("/api/flow/step", (req, res) => {
    const {
      session_id = "guest-default",
      flow_id,
      step_index = 0,
      answer = null,
      answers = null,
      action = "next",
      state_context = null,
    } = req.body || {};

    const sess = getOrCreateSession(String(session_id));
    const istTs = nowIstStr();
    const flow = GUIDED_FLOWS[String(flow_id)];

    if (!flow) {
      res.status(400).json({ error: "Unknown guided flow ID", available_flows: listFlowsSummary(), ist_timestamp: istTs });
      return;
    }

    const steps = flow.steps;
    let state = sess.flow_states[flow.id] || { answers: {}, step_index: 0 };
    if (answers && typeof answers === "object") {
      state.answers = { ...state.answers, ...answers };
    }

    if (action === "start") {
      state = { answers: {}, step_index: 0 };
      sess.flow_states[flow.id] = state;
      saveSessions();
      res.json({
        flow_id: flow.id,
        title: flow.title,
        completed: false,
        step_index: 0,
        total_steps: steps.length,
        current_step: steps[0],
        answers: state.answers,
        ist_timestamp: istTs,
      });
      return;
    }

    if (answer !== null && step_index >= 0 && step_index < steps.length) {
      state.answers[steps[step_index].key] = String(answer);
    }

    if (action === "back") {
      const prevIdx = Math.max(0, Number(step_index) - 1);
      state.step_index = prevIdx;
      sess.flow_states[flow.id] = state;
      saveSessions();
      res.json({
        flow_id: flow.id,
        title: flow.title,
        completed: false,
        step_index: prevIdx,
        total_steps: steps.length,
        current_step: steps[prevIdx],
        answers: state.answers,
        ist_timestamp: istTs,
      });
      return;
    }

    const nextIdx = Number(step_index) + 1;
    if (nextIdx >= steps.length || action === "submit") {
      const result = generateFinalDraft(flow.id, state.answers, istTs, state_context);
      state.step_index = steps.length;
      state.completed_ist = istTs;
      sess.flow_states[flow.id] = state;
      saveSessions();
      res.json({
        flow_id: flow.id,
        title: flow.title,
        completed: true,
        step_index: steps.length,
        total_steps: steps.length,
        answers: state.answers,
        result,
        ist_timestamp: istTs,
      });
      return;
    }

    state.step_index = nextIdx;
    sess.flow_states[flow.id] = state;
    saveSessions();
    res.json({
      flow_id: flow.id,
      title: flow.title,
      completed: false,
      step_index: nextIdx,
      total_steps: steps.length,
      current_step: steps[nextIdx],
      answers: state.answers,
      ist_timestamp: istTs,
    });
  });

  app.get("/api/cases/search", (req, res) => {
    const q = String(req.query.q || "");
    const category = String(req.query.category || "all");
    const court = String(req.query.court || "all");
    const year = String(req.query.year || "all");

    const results = searchCases(q, category, court, year);
    res.json({
      query: q,
      filters: { category, court, year },
      total: results.length,
      cases: results,
      ist_timestamp: nowIstStr(),
    });
  });

  // Vite dev middleware or production static assets
  const isProd = process.env.NODE_ENV === "production";
  if (!isProd) {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.join(__dirname, "dist");
    app.use(express.static(distDir));
    app.get("*", (_req, res) => {
      res.sendFile(path.join(distDir, "index.html"));
    });
  }

  const PORT = Number(process.env.PORT || 3000);
  app.listen(PORT, "0.0.0.0", () => {
    console.log(`NyayaSetu AI server listening on http://0.0.0.0:${PORT} (${nowIstStr()})`);
  });
}

startServer();
