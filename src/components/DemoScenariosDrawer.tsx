import React from "react";
import {
  ArrowRight,
  FileText,
  GitBranch,
  MessageSquare,
  Scale,
  Search,
  Shield,
  X,
} from "lucide-react";
import { LanguageCode, PortalId } from "../types";

export interface DemoScenario {
  id: string;
  title: string;
  subtitle: string;
  tag: string;
  language: LanguageCode;
  languageLabel: string;
  portal: PortalId;
  stateCode?: string;
  action: "chat" | "flow" | "cases" | "doc_demo";
  prompt?: string;
  flowId?: string;
  caseQuery?: string;
  sampleDocText?: string;
  sampleDocName?: string;
}

export const DEMO_SCENARIOS: DemoScenario[] = [
  {
    id: "hindi-dairy-voting",
    title: "Dairy Farmer Voting Rights & Milk Rules",
    subtitle: "Tests Governance/Bylaws RAG routing + natural Hindi conversational reply",
    tag: "Governance RAG · हिन्दी",
    language: "hi",
    languageLabel: "हिन्दी",
    portal: "cooperative",
    stateCode: "GJ",
    action: "chat",
    prompt: "डेयरी सहकारी समिति के चुनाव में मेरे मतदान अधिकार और दूध के भुगतान के नियम क्या हैं?",
  },
  {
    id: "marathi-expulsion-legal",
    title: "Board Expulsion Without Notice (Sec. 30)",
    subtitle: "Tests Legal/Rights RAG routing + Maharashtra Co-op Act + Ombudsman remedies",
    tag: "Legal Rights RAG · मराठी",
    language: "mr",
    languageLabel: "मराठी",
    portal: "cooperative",
    stateCode: "MH",
    action: "chat",
    prompt: "सहकारी संस्थेच्या संचालक मंडळाने कोणतीही नोटीस न देता माझे सभासदत्व रद्द केले — माझे कायदेशीर हक्क आणि लोकपाल तक्रार प्रक्रिया काय आहे?",
  },
  {
    id: "punjabi-fpo-flow",
    title: "New Cooperative / FPO Registration Wizard",
    subtitle: "Tests multilingual Punjabi Guided Flow state machine + translated resolution draft",
    tag: "Guided Flow · ਪੰਜਾਬੀ",
    language: "pa",
    languageLabel: "ਪੰਜਾਬੀ",
    portal: "cooperative",
    stateCode: "PB",
    action: "flow",
    flowId: "coop_registration_guide",
  },
  {
    id: "bylaw-notice-audit",
    title: "Audit a Sample Illegal Society Expulsion Notice",
    subtitle: "Tests Document Q&A by attaching a real sample notice and checking statutory violations",
    tag: "Document Q&A · English",
    language: "en",
    languageLabel: "English",
    portal: "cooperative",
    stateCode: "MH",
    action: "doc_demo",
    prompt: "Check this notice from my society secretary. Does it violate the Cooperative Societies Act or bylaws?",
    sampleDocName: "Sample_Secretary_Expulsion_Notice.txt",
    sampleDocText:
      "NOTICE OF IMMEDIATE EXPULSION\nDate: 24 Nov 2026\nFrom: Secretary, Gramin Dairy & Credit Co-operative Society Ltd.\nTo: Member #M-142\n\nNotice is hereby given that by order of the Chairman alone, your membership is cancelled with immediate effect from today because you questioned the 2025-26 audit accounts in the last meeting. You are barred from entering the AGM scheduled tomorrow (1-day notice) and your voting right is permanently forfeited.\n\nSigned: Secretary",
  },
  {
    id: "police-traffic-rights",
    title: "Police Raid, Traffic Challan & Road Rage Rights",
    subtitle: "Tests BNSS Sec. 105 video-recording mandate, DigiLocker Rule 139 & D.K. Basu rights",
    tag: "Citizen Rights · English",
    language: "en",
    languageLabel: "English",
    portal: "civil",
    action: "chat",
    prompt: "What are my exact rights during a police house raid, a traffic police stop when my licence is on DigiLocker, and a road rage incident?",
  },
  {
    id: "tamil-grievance-flow",
    title: "Board Grievance Draft in Tamil",
    subtitle: "Tests Tamil translated step-by-step grievance wizard with bilingual English/Tamil draft",
    tag: "Guided Flow · தமிழ்",
    language: "ta",
    languageLabel: "தமிழ்",
    portal: "cooperative",
    stateCode: "TN",
    action: "flow",
    flowId: "coop_grievance_draft",
  },
  {
    id: "famous-cases-search",
    title: "Famous & Infamous Indian Judgments Search",
    subtitle: "Tests AI Case Search across Kesavananda, D.K. Basu, Nirbhaya & live online eCourts lookup",
    tag: "Case Search · 45+ Cases",
    language: "en",
    languageLabel: "English",
    portal: "constitution",
    action: "cases",
    caseQuery: "D.K. Basu police arrest guidelines",
  },
];

interface DemoScenariosDrawerProps {
  open: boolean;
  onClose: () => void;
  onRunScenario: (scenario: DemoScenario) => void;
}

export const DemoScenariosDrawer: React.FC<DemoScenariosDrawerProps> = ({
  open,
  onClose,
  onRunScenario,
}) => {
  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-slate-950/50 backdrop-blur-[2px] flex justify-end"
      role="dialog"
      aria-modal="true"
      aria-labelledby="demo-drawer-title"
    >
      <div className="fixed inset-0" onClick={onClose} aria-hidden="true" />
      <aside className="relative z-10 w-full max-w-md bg-white h-full shadow-2xl border-l border-slate-200 flex flex-col animate-modal-in">
        <div className="px-5 py-4 bg-[#0F172A] text-white flex items-center justify-between gap-3 shrink-0">
          <div>
            <div className="text-[11px] font-mono-tabular text-amber-400">
              ONE-CLICK LIVE TEST SUITE
            </div>
            <h2 id="demo-drawer-title" className="font-display text-lg font-semibold">
              Try Demo Scenarios
            </h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer min-h-[40px] min-w-[40px] flex items-center justify-center"
            aria-label="Close demo scenarios"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="px-5 py-3 bg-amber-50/70 border-b border-amber-200/70 text-xs text-amber-950 leading-relaxed shrink-0">
          Tap any scenario to test <strong>Governance vs. Legal routing</strong>,{" "}
          <strong>multilingual RAG</strong>, <strong>Document Q&amp;A</strong>,{" "}
          <strong>translated Guided Flows</strong>, and <strong>Case Search</strong> in one click.
        </div>

        <div className="flex-1 overflow-y-auto p-4 space-y-3">
          {DEMO_SCENARIOS.map((sc) => (
            <button
              key={sc.id}
              type="button"
              onClick={() => {
                onRunScenario(sc);
                onClose();
              }}
              className="w-full text-left p-4 rounded-xl bg-slate-50 hover:bg-white border border-slate-200 hover:border-amber-500 transition-all cursor-pointer group active:scale-[0.99]"
            >
              <div className="flex items-center justify-between gap-2 mb-1.5">
                <span className="inline-flex items-center gap-1.5 text-[11px] font-semibold text-amber-800">
                  {sc.action === "chat" && <MessageSquare className="w-3.5 h-3.5" />}
                  {sc.action === "flow" && <GitBranch className="w-3.5 h-3.5" />}
                  {sc.action === "doc_demo" && <FileText className="w-3.5 h-3.5" />}
                  {sc.action === "cases" && <Search className="w-3.5 h-3.5" />}
                  <span>{sc.tag}</span>
                </span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </div>

              <div className="text-sm font-semibold text-slate-900 leading-snug">
                {sc.title}
              </div>
              <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                {sc.subtitle}
              </p>
            </button>
          ))}
        </div>

        <div className="px-5 py-3.5 border-t border-slate-200 bg-slate-50 text-[11px] text-slate-500 flex items-center justify-between shrink-0">
          <span className="inline-flex items-center gap-1.5">
            <Shield className="w-3.5 h-3.5 text-emerald-700" />
            <span>8 Indian Languages · Live RAG</span>
          </span>
          <span className="inline-flex items-center gap-1 font-mono-tabular">
            <Scale className="w-3.5 h-3.5 text-amber-700" />
            <span>45 Laws · 92 Cases</span>
          </span>
        </div>
      </aside>
    </div>
  );
};
