import React, { useEffect, useRef, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  Bookmark,
  BookOpen,
  Check,
  ChevronDown,
  ChevronUp,
  Copy,
  Download,
  FileText,
  GitBranch,
  Languages,
  Mic,
  MicOff,
  Paperclip,
  RotateCcw,
  Send,
  Share2,
  Sparkles,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  AttachedDocumentPayload,
  CasePrecedent,
  ChatMessage,
  FlowStepResponse,
  LanguageCode,
  PortalId,
  SavedDraft,
} from "../types";
import { PORTALS, UI_I18N } from "../data/portalsAndI18n";
import {
  SPEECH_LANG_MAP,
  STATE_COOP_ACTS,
} from "../data/indianStatesAndChecklists";
import { advanceGuidedFlow } from "../services/api";
import {
  buildWhatsAppShareUrl,
  downloadDraftAsDoc,
  downloadDraftAsTxt,
  useHorizontalScroll,
} from "../utils/exportAndSwipe";

interface ChatWorkspaceProps {
  sessionId: string;
  activePortal: PortalId;
  onSelectPortal: (portal: PortalId) => void;
  language: LanguageCode;
  selectedStateCode: string;
  messages: ChatMessage[];
  sending: boolean;
  activeCaseContext: CasePrecedent | null;
  onClearCaseContext: () => void;
  onSendMessage: (text: string, doc?: AttachedDocumentPayload | null) => void;
  onAppendMessages: (newMessages: ChatMessage[]) => void;
  onSaveDraft: (draft: SavedDraft) => void;
  onClearChat: () => void;
  onLaunchFlow: (flowId: string) => void;
  onOpenDemoDrawer: () => void;
}

const ROUTE_LABEL: Record<string, string> = {
  governance_procedural: "Governance & Bylaws RAG",
  legal_constitutional: "Legal & Rights RAG",
  guided_flow: "Guided Procedure Flow",
  case_search: "Judicial Precedent RAG",
};

const QUICK_TRACK_FLOWS = [
  {
    id: "coop_voting_eligibility",
    label: "Check Voting Rights",
    sub: "Election & voter roll",
  },
  {
    id: "coop_grievance_draft",
    label: "File Board Grievance",
    sub: "Sec. 84 / Registrar notice",
  },
  {
    id: "coop_registration_guide",
    label: "Register Co-op / FPO",
    sub: "Step-by-step roadmap",
  },
];

interface BrowserSpeechRecognition {
  lang: string;
  interimResults: boolean;
  maxAlternatives: number;
  onresult: ((ev: { results: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null;
  onerror: (() => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
}

function getSpeechRecognitionCtor(): (new () => BrowserSpeechRecognition) | null {
  const w = window as unknown as {
    SpeechRecognition?: new () => BrowserSpeechRecognition;
    webkitSpeechRecognition?: new () => BrowserSpeechRecognition;
  };
  return w.SpeechRecognition || w.webkitSpeechRecognition || null;
}

function stripMarkdownForSpeech(text: string): string {
  return text
    .replace(/###\s*/g, "")
    .replace(/\*\*/g, "")
    .replace(/\*/g, "")
    .replace(/[•→]/g, " ")
    .replace(/\s+/g, " ")
    .trim();
}

function renderFormattedLines(content: string) {
  return content.split("\n").map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-2" />;

    if (trimmed.startsWith("### ")) {
      return (
        <h4
          key={idx}
          className="text-base font-semibold text-slate-900 mt-1 mb-0.5 font-display"
        >
          {trimmed.slice(4)}
        </h4>
      );
    }

    if (trimmed.startsWith("*") && trimmed.endsWith("*") && !trimmed.startsWith("**")) {
      return (
        <p key={idx} className="text-xs italic text-emerald-700 font-medium mb-1">
          {trimmed.slice(1, -1)}
        </p>
      );
    }

    const parts = trimmed.split(/(\*\*[^*]+\*\*)/g);
    const rendered = parts.map((part, pIdx) => {
      if (part.startsWith("**") && part.endsWith("**")) {
        return (
          <strong key={pIdx} className="font-semibold text-slate-900">
            {part.slice(2, -2)}
          </strong>
        );
      }
      return <React.Fragment key={pIdx}>{part}</React.Fragment>;
    });

    if (trimmed.startsWith("• ") || trimmed.startsWith("→ ") || trimmed.startsWith("- ")) {
      return (
        <p key={idx} className="text-sm text-slate-700 leading-relaxed pl-2">
          {rendered}
        </p>
      );
    }

    return (
      <p key={idx} className="text-sm text-slate-700 leading-relaxed">
        {rendered}
      </p>
    );
  });
}

export const ChatWorkspace: React.FC<ChatWorkspaceProps> = ({
  sessionId,
  activePortal,
  onSelectPortal,
  language,
  selectedStateCode,
  messages,
  sending,
  activeCaseContext,
  onClearCaseContext,
  onSendMessage,
  onAppendMessages,
  onSaveDraft,
  onClearChat,
  onLaunchFlow,
  onOpenDemoDrawer,
}) => {
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);
  const [expandedSourcesId, setExpandedSourcesId] = useState<string | null>(null);

  // Document Q&A Upload / Paste State (Bylaws, AGM / Expulsion Notices, Challans)
  const [attachedDoc, setAttachedDoc] = useState<AttachedDocumentPayload | null>(null);
  const [pasteBoxOpen, setPasteBoxOpen] = useState(false);
  const [pastedDocTitle, setPastedDocTitle] = useState("Society Bylaws / Notice");
  const [pastedDocText, setPastedDocText] = useState("");
  const [docError, setDocError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  // In-Chat Guided State Machine
  const [inlineFlow, setInlineFlow] = useState<FlowStepResponse | null>(null);
  const [flowStepInput, setFlowStepInput] = useState("");
  const [flowBusy, setFlowBusy] = useState(false);
  const [flowError, setFlowError] = useState<string | null>(null);
  const [copiedDraftId, setCopiedDraftId] = useState<string | null>(null);
  const [savedDraftIds, setSavedDraftIds] = useState<Record<string, boolean>>({});
  const [showEnglishDraftIds, setShowEnglishDraftIds] = useState<Record<string, boolean>>({});

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const portalBarRef = useHorizontalScroll<HTMLDivElement>();
  const promptsBarRef = useHorizontalScroll<HTMLDivElement>();

  const portalMeta = PORTALS.find((p) => p.id === activePortal) || PORTALS[0];
  const activeStateAct =
    STATE_COOP_ACTS.find((s) => s.code === selectedStateCode) || STATE_COOP_ACTS[0];
  const t = UI_I18N[language];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending, inlineFlow]);

  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  const startInlineFlow = async (flowId: string) => {
    setFlowError(null);
    setFlowBusy(true);
    try {
      const resp = await advanceGuidedFlow({
        session_id: sessionId,
        flow_id: flowId,
        step_index: 0,
        action: "start",
        language,
      });
      setInlineFlow(resp);
      setFlowStepInput("");
    } catch {
      setFlowError("Unable to launch the guided flow right now. Please retry.");
    } finally {
      setFlowBusy(false);
    }
  };

  const submitInlineFlowStep = async (answerOverride?: string) => {
    if (!inlineFlow || !inlineFlow.current_step) return;
    const value = (answerOverride ?? flowStepInput).trim();
    if (!value) {
      setFlowError("Please choose an option or enter your details to continue.");
      return;
    }

    setFlowError(null);
    setFlowBusy(true);
    const isFinal = inlineFlow.step_index + 1 >= inlineFlow.total_steps;

    try {
      const resp = await advanceGuidedFlow({
        session_id: sessionId,
        flow_id: inlineFlow.flow_id,
        step_index: inlineFlow.step_index,
        answer: value,
        answers: inlineFlow.answers,
        action: isFinal ? "submit" : "next",
        language,
        state_context: {
          actName: activeStateAct.actName,
          registrarTitle: activeStateAct.registrarTitle,
          disputeSection: activeStateAct.disputeSection,
        },
      });

      if (resp.completed && resp.result) {
        const summaryLines = [
          `### ${resp.result.draft_title}`,
          `*${resp.result.verdict}*`,
          "",
          "**Recommended Next Actions:**",
          ...resp.result.next_actions.map((a) => `• ${a}`),
        ].join("\n");

        const completedMsg: ChatMessage = {
          id: `flow-done-${Date.now()}`,
          role: "assistant",
          content: summaryLines,
          ist_timestamp: resp.ist_timestamp,
          route: "guided_flow",
          route_reason: `Completed ${resp.total_steps}-step guided state machine (${activeStateAct.state})`,
          knowledge_base: "Guided Procedure State Machine + Cooperative Act",
          flow_draft: {
            flow_id: resp.flow_id,
            draft_title: resp.result.draft_title,
            verdict: resp.result.verdict,
            draft_text: resp.result.draft_text,
            english_draft_text: resp.result.english_draft_text,
            translated_language: resp.result.translated_language,
            next_actions: resp.result.next_actions,
          },
          followups: [
            "What documents should I attach when submitting this?",
            "What if the society ignores my written notice after 15 days?",
          ],
        };

        onAppendMessages([completedMsg]);
        setInlineFlow(null);
        setFlowStepInput("");
      } else {
        setInlineFlow(resp);
        const existing = resp.current_step ? resp.answers[resp.current_step.key] || "" : "";
        setFlowStepInput(existing);
      }
    } catch {
      setFlowError("Step submission failed. Please try again.");
    } finally {
      setFlowBusy(false);
    }
  };

  const stepBackInlineFlow = async () => {
    if (!inlineFlow || inlineFlow.step_index <= 0) return;
    setFlowError(null);
    setFlowBusy(true);
    try {
      const resp = await advanceGuidedFlow({
        session_id: sessionId,
        flow_id: inlineFlow.flow_id,
        step_index: inlineFlow.step_index,
        answers: inlineFlow.answers,
        action: "back",
        language,
      });
      setInlineFlow(resp);
      const existing = resp.current_step ? resp.answers[resp.current_step.key] || "" : "";
      setFlowStepInput(existing);
    } finally {
      setFlowBusy(false);
    }
  };

  const toggleVoiceInput = () => {
    setVoiceNote(null);
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
      return;
    }

    const Ctor = getSpeechRecognitionCtor();
    if (!Ctor) {
      setVoiceNote("Voice dictation is not supported in this browser. Try Chrome, Edge, or Safari.");
      return;
    }

    try {
      const recognition = new Ctor();
      recognition.lang = SPEECH_LANG_MAP[language] || "en-IN";
      recognition.interimResults = false;
      recognition.maxAlternatives = 1;

      recognition.onresult = (ev) => {
        const transcript = ev.results?.[0]?.[0]?.transcript || "";
        if (transcript) {
          setInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
        }
      };

      recognition.onerror = () => {
        setListening(false);
        setVoiceNote("Could not capture audio. Please check microphone permission and try again.");
      };

      recognition.onend = () => {
        setListening(false);
      };

      recognitionRef.current = recognition;
      setListening(true);
      recognition.start();
    } catch {
      setListening(false);
      setVoiceNote("Unable to start voice recognition right now.");
    }
  };

  const toggleReadAloud = (msg: ChatMessage) => {
    if (!("speechSynthesis" in window)) {
      setVoiceNote("Read-aloud is not supported in this browser.");
      return;
    }

    if (speakingMsgId === msg.id) {
      window.speechSynthesis.cancel();
      setSpeakingMsgId(null);
      return;
    }

    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(stripMarkdownForSpeech(msg.content));
    utterance.lang = SPEECH_LANG_MAP[language] || "en-IN";
    utterance.rate = 0.96;
    utterance.onend = () => setSpeakingMsgId(null);
    utterance.onerror = () => setSpeakingMsgId(null);

    setSpeakingMsgId(msg.id);
    window.speechSynthesis.speak(utterance);
  };

  const handleCopyDraft = async (msgId: string, text: string) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedDraftId(msgId);
      setTimeout(() => setCopiedDraftId((curr) => (curr === msgId ? null : curr)), 2000);
    } catch {
      // Clipboard blocked in restricted frame
    }
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    setDocError(null);
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;

    const maxBytes = 4 * 1024 * 1024;
    if (file.size > maxBytes) {
      setDocError("File is larger than 4 MB. Please upload a smaller PDF, photo, or paste the text.");
      return;
    }

    const isText = file.type.startsWith("text/") || file.name.toLowerCase().endsWith(".txt");
    const isPdfOrImage =
      file.type === "application/pdf" ||
      file.type.startsWith("image/") ||
      /\.(pdf|png|jpe?g|webp)$/i.test(file.name);

    if (!isText && !isPdfOrImage) {
      setDocError("Supported formats: PDF, JPG/PNG/WEBP photo, or .TXT document.");
      return;
    }

    const reader = new FileReader();
    if (isText) {
      reader.onload = () => {
        const textVal = typeof reader.result === "string" ? reader.result : "";
        setAttachedDoc({
          name: file.name,
          mimeType: "text/plain",
          textContent: textVal.slice(0, 18000),
        });
        setPasteBoxOpen(false);
      };
      reader.onerror = () => setDocError("Unable to read that text file.");
      reader.readAsText(file);
    } else {
      reader.onload = () => {
        const resultStr = typeof reader.result === "string" ? reader.result : "";
        const base64 = resultStr.includes(",") ? resultStr.split(",")[1] : resultStr;
        setAttachedDoc({
          name: file.name,
          mimeType: file.type || (file.name.toLowerCase().endsWith(".pdf") ? "application/pdf" : "image/jpeg"),
          base64Data: base64,
        });
        setPasteBoxOpen(false);
      };
      reader.onerror = () => setDocError("Unable to read that file. Please try another file.");
      reader.readAsDataURL(file);
    }
  };

  const handleAttachPastedText = () => {
    const cleaned = pastedDocText.trim();
    if (!cleaned) {
      setDocError("Paste your society bylaws, AGM notice, expulsion letter, or challan text first.");
      return;
    }
    setDocError(null);
    setAttachedDoc({
      name: (pastedDocTitle.trim() || "Pasted Society Notice") + ".txt",
      mimeType: "text/plain",
      textContent: cleaned.slice(0, 18000),
    });
    setPastedDocText("");
    setPasteBoxOpen(false);
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if ((!trimmed && !attachedDoc) || sending) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
    const finalMessage =
      trimmed ||
      "Please check this attached society bylaw / notice against the Cooperative Societies Act and Indian law. Highlight any illegal clauses and tell me my exact next steps.";
    const docToSend = attachedDoc;
    setInput("");
    setAttachedDoc(null);
    setDocError(null);
    onSendMessage(finalMessage, docToSend);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-146px)] lg:h-[calc(100vh-100px)] bg-white border border-slate-200 rounded-2xl overflow-hidden animate-slide-up">
      {/* Compact Context Bar with Horizontal Scroll */}
      <div className="px-4 py-3 border-b border-slate-200 bg-slate-50/70 flex flex-wrap items-center justify-between gap-3 shrink-0">
        <div
          ref={portalBarRef}
          data-horizontal-scroll="true"
          className="flex items-center gap-1.5 overflow-x-auto no-scrollbar max-w-full"
        >
          {PORTALS.map((p) => {
            const active = p.id === activePortal;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => onSelectPortal(p.id)}
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] active:scale-95 ${
                  active
                    ? "bg-[#0F172A] text-white"
                    : "text-slate-600 hover:text-slate-900 hover:bg-slate-200/70"
                }`}
              >
                {p.shortName}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2.5 text-xs text-slate-500 shrink-0">
          <button
            type="button"
            onClick={onOpenDemoDrawer}
            className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-amber-50 border border-amber-200 text-amber-900 font-medium hover:bg-amber-100 transition-colors cursor-pointer min-h-[34px]"
          >
            <Sparkles className="w-3.5 h-3.5 text-amber-600" />
            <span>Try Demos</span>
          </button>
          <span className="hidden md:inline text-slate-600 font-medium">
            {activeStateAct.state.split(" /")[0]}
          </span>
          <span className="hidden sm:inline font-mono-tabular">
            Memory: {messages.length} turns
          </span>
          <button
            type="button"
            onClick={() => {
              if ("speechSynthesis" in window) window.speechSynthesis.cancel();
              setSpeakingMsgId(null);
              setInlineFlow(null);
              setAttachedDoc(null);
              onClearChat();
            }}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer min-h-[32px] px-1.5"
            title="Start a fresh conversation"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Reset</span>
          </button>
        </div>
      </div>

      {/* Active Case Context Banner */}
      {activeCaseContext && (
        <div className="px-4 py-2.5 bg-amber-50/80 border-b border-amber-200/80 flex items-center justify-between gap-3 shrink-0">
          <div className="text-xs text-amber-950 truncate">
            <span className="font-semibold">Case Context Loaded: </span>
            <span>
              {activeCaseContext.case_title} ({activeCaseContext.citation})
            </span>
          </div>
          <button
            type="button"
            onClick={onClearCaseContext}
            className="p-1 text-amber-800 hover:text-amber-950 cursor-pointer shrink-0"
            aria-label="Remove loaded case context"
          >
            <X className="w-4 h-4" />
          </button>
        </div>
      )}

      {/* Scrollable Conversation Thread */}
      <div className="flex-1 overflow-y-auto px-4 sm:px-6 py-6 space-y-6 overscroll-contain">
        {/* Track A Quick Guided Workflows Strip (shown on fresh chat) */}
        {messages.length <= 1 && !inlineFlow && (
          <div className="bg-slate-50/90 border border-slate-200 rounded-2xl p-4 sm:p-5">
            <div className="flex items-center justify-between gap-2 mb-3">
              <div>
                <div className="text-xs font-semibold text-slate-900">
                  Start a Guided Cooperative Procedure in Chat
                </div>
                <div className="text-[11px] text-slate-500 mt-0.5">
                  Interactive step-by-step assistant using {activeStateAct.actName}
                </div>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
              {QUICK_TRACK_FLOWS.map((qf) => (
                <button
                  key={qf.id}
                  type="button"
                  onClick={() => startInlineFlow(qf.id)}
                  className="text-left p-3 rounded-xl bg-white border border-slate-200 hover:border-amber-500 transition-colors cursor-pointer active:scale-[0.98]"
                >
                  <div className="text-xs font-semibold text-slate-900 flex items-center justify-between gap-2">
                    <span>{qf.label}</span>
                    <ArrowRight className="w-3.5 h-3.5 text-amber-600 shrink-0" />
                  </div>
                  <div className="text-[11px] text-slate-500 mt-0.5">{qf.sub}</div>
                </button>
              ))}
            </div>
          </div>
        )}

        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const isSpeaking = speakingMsgId === msg.id;
          const sourcesOpen = expandedSourcesId === msg.id;
          return (
            <div
              key={msg.id}
              className={`flex flex-col animate-slide-up ${
                isUser ? "items-end" : "items-start"
              }`}
            >
              <div className="flex flex-wrap items-center gap-2 text-[11px] text-slate-500 mb-1.5 px-1">
                <span className="font-semibold text-slate-700">
                  {isUser ? "You" : "NyayaSetu AI"}
                </span>
                {msg.route && (
                  <>
                    <span aria-hidden="true">·</span>
                    <span className="text-amber-700 font-medium">
                      {ROUTE_LABEL[msg.route] || msg.route}
                    </span>
                  </>
                )}
                <span aria-hidden="true">·</span>
                <span className="font-mono-tabular">{msg.ist_timestamp}</span>
              </div>

              <div
                className={`max-w-[94%] sm:max-w-[84%] rounded-2xl px-4 sm:px-5 py-4 ${
                  isUser
                    ? "bg-[#0F172A] text-white"
                    : "bg-slate-50 border border-slate-200 text-slate-800"
                }`}
              >
                {isUser ? (
                  <div className="space-y-2">
                    {msg.document_name && (
                      <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/10 border border-white/15 text-[11px] text-amber-300 font-medium">
                        <FileText className="w-3.5 h-3.5 shrink-0" />
                        <span className="truncate max-w-[240px]">
                          Attached: {msg.document_name}
                        </span>
                      </div>
                    )}
                    <p className="text-sm leading-relaxed whitespace-pre-wrap">
                      {msg.content}
                    </p>
                  </div>
                ) : (
                  <div className="space-y-2">
                    {msg.rag_warning && (
                      <div className="text-[11px] text-amber-900 bg-amber-50 border border-amber-200 rounded-lg px-3 py-2 mb-2">
                        {msg.rag_warning}
                      </div>
                    )}

                    {renderFormattedLines(msg.content)}

                    {/* Inline Completed Guided Flow Official Draft Box */}
                    {msg.flow_draft && (() => {
                      const hasEnglishCopy = Boolean(msg.flow_draft.english_draft_text);
                      const showingEnglish = Boolean(showEnglishDraftIds[msg.id]);
                      const displayedDraftText =
                        hasEnglishCopy && showingEnglish
                          ? msg.flow_draft.english_draft_text!
                          : msg.flow_draft.draft_text;

                      return (
                        <div className="mt-4 pt-4 border-t border-slate-200 space-y-3">
                          {hasEnglishCopy && (
                            <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
                              <span className="text-emerald-700 font-medium inline-flex items-center gap-1.5">
                                <Languages className="w-3.5 h-3.5" />
                                <span>
                                  {showingEnglish
                                    ? "Showing Official English Filing Copy"
                                    : "Translated Official Draft Ready"}
                                </span>
                              </span>
                              <button
                                type="button"
                                onClick={() =>
                                  setShowEnglishDraftIds((prev) => ({
                                    ...prev,
                                    [msg.id]: !prev[msg.id],
                                  }))
                                }
                                className="px-2.5 py-1 rounded-lg bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 font-medium cursor-pointer"
                              >
                                {showingEnglish
                                  ? "Show Translated Draft"
                                  : "View English Filing Copy"}
                              </button>
                            </div>
                          )}

                          <pre className="text-xs font-mono leading-relaxed text-slate-800 bg-white border border-slate-200 rounded-xl p-4 overflow-x-auto whitespace-pre-wrap max-h-72 overflow-y-auto">
                            {displayedDraftText}
                          </pre>
                          <div className="flex flex-wrap items-center gap-2">
                            <button
                              type="button"
                              onClick={() => handleCopyDraft(msg.id, displayedDraftText)}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-slate-800 cursor-pointer min-h-[38px]"
                            >
                              {copiedDraftId === msg.id ? (
                                <>
                                  <Check className="w-3.5 h-3.5 text-emerald-400" />
                                  <span>Copied</span>
                                </>
                              ) : (
                                <>
                                  <Copy className="w-3.5 h-3.5" />
                                  <span>Copy Draft</span>
                                </>
                              )}
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                downloadDraftAsDoc(
                                  msg.flow_draft!.draft_title,
                                  msg.flow_draft!.verdict,
                                  displayedDraftText,
                                  msg.ist_timestamp
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 cursor-pointer min-h-[38px]"
                            >
                              <Download className="w-3.5 h-3.5 text-amber-700" />
                              <span>Word (.doc)</span>
                            </button>

                            <button
                              type="button"
                              onClick={() =>
                                downloadDraftAsTxt(
                                  msg.flow_draft!.draft_title,
                                  displayedDraftText
                                )
                              }
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 cursor-pointer min-h-[38px]"
                            >
                              <FileText className="w-3.5 h-3.5" />
                              <span>.TXT</span>
                            </button>

                            <button
                              type="button"
                              onClick={() => {
                                onSaveDraft({
                                  id: `draft-${Date.now()}`,
                                  flow_id: msg.flow_draft!.flow_id,
                                  draft_title: msg.flow_draft!.draft_title,
                                  verdict: msg.flow_draft!.verdict,
                                  draft_text: displayedDraftText,
                                  ist_timestamp: msg.ist_timestamp,
                                });
                                setSavedDraftIds((prev) => ({ ...prev, [msg.id]: true }));
                              }}
                              disabled={savedDraftIds[msg.id]}
                              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 disabled:text-emerald-700 cursor-pointer min-h-[38px]"
                            >
                              <Bookmark className="w-3.5 h-3.5" />
                              <span>{savedDraftIds[msg.id] ? "Saved" : "Save Draft"}</span>
                            </button>
                          </div>
                        </div>
                      );
                    })()}

                    {/* Utility Row: Listen Aloud + WhatsApp Share + RAG Source Inspector */}
                    <div className="pt-3 flex flex-wrap items-center gap-2.5 text-xs">
                      <button
                        type="button"
                        onClick={() => toggleReadAloud(msg)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer min-h-[36px] ${
                          isSpeaking
                            ? "bg-amber-100 border-amber-300 text-amber-900 font-semibold"
                            : "bg-white border-slate-200 text-slate-600 hover:text-slate-900"
                        }`}
                      >
                        {isSpeaking ? (
                          <>
                            <VolumeX className="w-3.5 h-3.5" />
                            <span>Stop Audio</span>
                          </>
                        ) : (
                          <>
                            <Volume2 className="w-3.5 h-3.5 text-amber-600" />
                            <span>Listen Aloud</span>
                          </>
                        )}
                      </button>

                      <a
                        href={buildWhatsAppShareUrl(
                          msg.flow_draft?.draft_title || `${portalMeta.shortName} Legal Guidance`,
                          msg.flow_draft?.draft_text || stripMarkdownForSpeech(msg.content)
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 transition-colors min-h-[36px]"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share on WhatsApp</span>
                      </a>

                      {(msg.route_reason || (msg.retrieved_chunks && msg.retrieved_chunks.length > 0)) && (
                        <button
                          type="button"
                          onClick={() =>
                            setExpandedSourcesId((curr) => (curr === msg.id ? null : msg.id))
                          }
                          className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-slate-900 transition-colors cursor-pointer min-h-[36px]"
                        >
                          <GitBranch className="w-3.5 h-3.5 text-emerald-700" />
                          <span>
                            Routing &amp; Sources
                            {msg.retrieved_chunks?.length ? ` (${msg.retrieved_chunks.length})` : ""}
                          </span>
                          {sourcesOpen ? (
                            <ChevronUp className="w-3.5 h-3.5" />
                          ) : (
                            <ChevronDown className="w-3.5 h-3.5" />
                          )}
                        </button>
                      )}
                    </div>

                    {/* Expandable Transparent RAG Routing & Retrieved Chunks Inspector */}
                    {sourcesOpen && (
                      <div className="mt-2 p-3.5 rounded-xl bg-white border border-slate-200 space-y-2.5 text-xs">
                        {msg.knowledge_base && (
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span className="font-semibold text-slate-900">
                              Knowledge Base: {msg.knowledge_base}
                            </span>
                            {msg.rag_mode && (
                              <span className="font-mono-tabular text-[11px] text-emerald-700">
                                {msg.rag_mode === "hybrid_gemini_rag"
                                  ? "Hybrid Conversational RAG"
                                  : "TF-IDF Statute RAG"}
                              </span>
                            )}
                          </div>
                        )}
                        {msg.route_reason && (
                          <p className="text-slate-600 leading-relaxed">
                            <span className="font-medium text-slate-800">Router decision: </span>
                            {msg.route_reason}
                          </p>
                        )}
                        {msg.retrieved_chunks && msg.retrieved_chunks.length > 0 && (
                          <div className="pt-2 border-t border-slate-100 space-y-1.5">
                            <div className="text-[11px] font-semibold text-slate-500">
                              Retrieved Cooperative Act &amp; Bylaw Chunks
                            </div>
                            {msg.retrieved_chunks.map((ch) => (
                              <div
                                key={ch.id}
                                className="flex items-start justify-between gap-3 py-1"
                              >
                                <div>
                                  <div className="font-medium text-slate-800">{ch.title}</div>
                                  <div className="text-[11px] text-slate-500 font-mono-tabular">
                                    {ch.statute} · {ch.section}
                                  </div>
                                </div>
                                <span className="font-mono-tabular text-[11px] font-semibold text-emerald-700 shrink-0">
                                  {ch.relevance}%
                                </span>
                              </div>
                            ))}
                          </div>
                        )}
                      </div>
                    )}

                    {/* Verified Statute Citations */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-200">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 mb-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Verified Statutory References</span>
                        </div>
                        <div className="space-y-1">
                          {msg.citations.slice(0, 2).map((cit) => (
                            <div key={cit.id} className="text-xs text-slate-600">
                              <span className="font-medium text-slate-800">
                                {cit.title}
                              </span>
                              <span className="mx-1.5 text-slate-400">·</span>
                              <span className="font-mono-tabular text-[11px]">
                                {cit.statute} ({cit.section})
                              </span>
                            </div>
                          ))}
                        </div>
                      </div>
                    )}

                    {/* Suggested Guided Flow Actions: Run Right in Chat OR Full Wizard */}
                    {msg.suggested_flow_id && (
                      <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => startInlineFlow(msg.suggested_flow_id!)}
                          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors cursor-pointer min-h-[38px] active:scale-95"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Run Step-by-Step in Chat</span>
                          <ArrowRight className="w-3.5 h-3.5" />
                        </button>
                        <button
                          type="button"
                          onClick={() => onLaunchFlow(msg.suggested_flow_id!)}
                          className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-white border border-slate-300 text-slate-700 text-xs font-medium hover:bg-slate-100 transition-colors cursor-pointer min-h-[38px]"
                        >
                          <span>Open Full Wizard</span>
                        </button>
                      </div>
                    )}

                    {/* Follow-up Prompts */}
                    {msg.followups && msg.followups.length > 0 && (
                      <div className="mt-3 pt-3 border-t border-slate-200 flex flex-wrap gap-2">
                        {msg.followups.map((fu) => (
                          <button
                            key={fu}
                            type="button"
                            onClick={() => onSendMessage(fu)}
                            className="text-left text-xs px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-amber-400 hover:text-slate-900 transition-colors cursor-pointer active:scale-[0.98]"
                          >
                            {fu}
                          </button>
                        ))}
                      </div>
                    )}
                  </div>
                )}
              </div>
            </div>
          );
        })}

        {/* Active In-Chat Guided Procedure State Machine Card */}
        {inlineFlow && inlineFlow.current_step && (
          <div className="bg-amber-50/70 border border-amber-300 rounded-2xl p-4 sm:p-5 space-y-4 animate-slide-up">
            <div className="flex items-start justify-between gap-3">
              <div>
                <div className="text-[11px] font-mono-tabular font-semibold text-amber-800">
                  GUIDED FLOW · STEP {inlineFlow.step_index + 1} OF {inlineFlow.total_steps}
                </div>
                <h4 className="font-display text-base font-semibold text-slate-900 mt-0.5">
                  {inlineFlow.title}
                </h4>
              </div>
              <button
                type="button"
                onClick={() => {
                  setInlineFlow(null);
                  setFlowError(null);
                }}
                className="p-1.5 text-slate-500 hover:text-slate-900 cursor-pointer"
                aria-label="Exit guided flow"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="h-1.5 w-full bg-amber-200/70 rounded-full overflow-hidden">
              <div
                className="h-full bg-amber-600 transition-all duration-300"
                style={{
                  width: `${Math.round(
                    ((inlineFlow.step_index + 1) / inlineFlow.total_steps) * 100
                  )}%`,
                }}
              />
            </div>

            <p className="text-sm font-medium text-slate-900 leading-relaxed">
              {inlineFlow.current_step.prompt}
            </p>

            {inlineFlow.current_step.type === "choice" &&
            inlineFlow.current_step.options ? (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                {inlineFlow.current_step.options.map((opt) => (
                  <button
                    key={opt}
                    type="button"
                    disabled={flowBusy}
                    onClick={() => submitInlineFlowStep(opt)}
                    className="text-left px-3.5 py-3 rounded-xl bg-white border border-slate-200 hover:border-amber-500 hover:bg-amber-50/40 text-xs sm:text-sm text-slate-800 font-medium transition-colors cursor-pointer min-h-[44px] active:scale-[0.98] disabled:opacity-50"
                  >
                    {opt}
                  </button>
                ))}
              </div>
            ) : inlineFlow.current_step.type === "textarea" ? (
              <textarea
                rows={3}
                value={flowStepInput}
                onChange={(e) => setFlowStepInput(e.target.value)}
                placeholder={inlineFlow.current_step.placeholder}
                className="w-full px-3.5 py-3 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F172A] focus:outline-none"
              />
            ) : (
              <input
                type="text"
                value={flowStepInput}
                onChange={(e) => setFlowStepInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") {
                    e.preventDefault();
                    submitInlineFlowStep();
                  }
                }}
                placeholder={inlineFlow.current_step.placeholder}
                className="w-full px-3.5 py-3 text-sm rounded-xl border border-slate-300 bg-white focus:border-[#0F172A] focus:outline-none min-h-[44px]"
              />
            )}

            {flowError && (
              <p className="text-xs text-red-700 font-medium">{flowError}</p>
            )}

            <div className="flex items-center justify-between gap-2 pt-1">
              <button
                type="button"
                disabled={flowBusy || inlineFlow.step_index === 0}
                onClick={stepBackInlineFlow}
                className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-300 bg-white text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer min-h-[38px]"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back</span>
              </button>

              {inlineFlow.current_step.type !== "choice" && (
                <button
                  type="button"
                  disabled={flowBusy || !flowStepInput.trim()}
                  onClick={() => submitInlineFlowStep()}
                  className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 disabled:opacity-50 cursor-pointer min-h-[38px]"
                >
                  <span>
                    {inlineFlow.step_index + 1 >= inlineFlow.total_steps
                      ? "Generate Official Draft"
                      : "Next Step"}
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-amber-400" />
                </button>
              )}
            </div>
          </div>
        )}

        {sending && (
          <div className="flex flex-col items-start animate-slide-up">
            <div className="text-[11px] text-slate-500 mb-1 px-1">
              NyayaSetu AI · Routing query &amp; retrieving cooperative statutes...
            </div>
            <div className="w-full max-w-md rounded-2xl px-5 py-4 bg-slate-50 border border-slate-200 space-y-2.5">
              <div className="h-3.5 w-3/4 rounded bg-slate-200 animate-skeleton" />
              <div className="h-3 w-full rounded bg-slate-200 animate-skeleton" />
              <div className="h-3 w-5/6 rounded bg-slate-200 animate-skeleton" />
            </div>
          </div>
        )}

        <div ref={endRef} />
      </div>

      {/* Quick Prompts Row */}
      {messages.length <= 1 && !inlineFlow && (
        <div
          ref={promptsBarRef}
          data-horizontal-scroll="true"
          className="px-4 sm:px-6 py-2.5 border-t border-slate-100 bg-slate-50/50 flex items-center gap-2 overflow-x-auto no-scrollbar shrink-0"
        >
          {portalMeta.quickQuestions.map((q) => (
            <button
              key={q}
              type="button"
              onClick={() => onSendMessage(q)}
              className="text-xs px-3 py-2 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-amber-400 hover:text-slate-900 whitespace-nowrap shrink-0 transition-colors cursor-pointer"
            >
              {q}
            </button>
          ))}
        </div>
      )}

      {/* Message Composer with Document Q&A Upload/Paste + Voice Input Mic */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 border-t border-slate-200 bg-white shrink-0"
      >
        <input
          ref={fileInputRef}
          type="file"
          accept=".pdf,image/*,.txt"
          onChange={handleFileChange}
          className="hidden"
          aria-label="Upload society bylaws, notice PDF or photo"
        />

        {voiceNote && (
          <div className="mb-2 text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
            <span>{voiceNote}</span>
            <button
              type="button"
              onClick={() => setVoiceNote(null)}
              className="text-amber-700 hover:text-amber-900 cursor-pointer"
              aria-label="Dismiss voice message"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {docError && (
          <div className="mb-2 text-xs text-red-800 bg-red-50 border border-red-200 rounded-lg px-3 py-1.5 flex items-center justify-between gap-2">
            <span>{docError}</span>
            <button
              type="button"
              onClick={() => setDocError(null)}
              className="text-red-700 hover:text-red-900 cursor-pointer"
              aria-label="Dismiss document error"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>
        )}

        {attachedDoc && (
          <div className="mb-2.5 px-3 py-2 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-between gap-2 text-xs text-emerald-950">
            <div className="flex items-center gap-2 min-w-0">
              <FileText className="w-4 h-4 text-emerald-700 shrink-0" />
              <div className="truncate">
                <span className="font-semibold">Document Attached: </span>
                <span>{attachedDoc.name}</span>
                <span className="text-emerald-700 ml-1.5 hidden sm:inline">
                  (AI will audit against Cooperative Act &amp; Indian Law)
                </span>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setAttachedDoc(null)}
              className="p-1 text-emerald-800 hover:text-emerald-950 cursor-pointer shrink-0"
              aria-label="Remove attached document"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        )}

        {pasteBoxOpen && (
          <div className="mb-3 p-3.5 rounded-xl bg-slate-50 border border-slate-200 space-y-2.5">
            <div className="flex items-center justify-between gap-2">
              <span className="text-xs font-semibold text-slate-900">
                Paste Society Bylaws, AGM / Expulsion Notice, or Traffic Challan Text
              </span>
              <button
                type="button"
                onClick={() => setPasteBoxOpen(false)}
                className="p-1 text-slate-500 hover:text-slate-800 cursor-pointer"
                aria-label="Close paste document box"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
            <input
              type="text"
              value={pastedDocTitle}
              onChange={(e) => setPastedDocTitle(e.target.value)}
              placeholder="Document title (e.g., AGM Expulsion Notice)"
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-[#0F172A] focus:outline-none"
            />
            <textarea
              rows={3}
              value={pastedDocText}
              onChange={(e) => setPastedDocText(e.target.value)}
              placeholder="Paste the full text of your society bylaw clause, expulsion letter, or legal notice here..."
              className="w-full px-3 py-2 text-xs rounded-lg border border-slate-300 bg-white focus:border-[#0F172A] focus:outline-none"
            />
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setPasteBoxOpen(false)}
                className="px-3 py-1.5 text-xs rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-100 cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={handleAttachPastedText}
                className="px-3.5 py-1.5 text-xs font-semibold rounded-lg bg-[#0F172A] text-white hover:bg-slate-800 cursor-pointer"
              >
                Attach for Legal Check
              </button>
            </div>
          </div>
        )}

        {/* Document Q&A Quick Toolbar */}
        <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
          <div className="flex flex-wrap items-center gap-1.5">
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-amber-400 text-xs font-medium text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <Paperclip className="w-3.5 h-3.5 text-amber-700" />
              <span>Upload Bylaws / Notice (PDF or Photo)</span>
            </button>
            <button
              type="button"
              onClick={() => setPasteBoxOpen((o) => !o)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-slate-50 border border-slate-200 hover:border-amber-400 text-xs font-medium text-slate-700 hover:text-slate-900 transition-colors cursor-pointer"
            >
              <FileText className="w-3.5 h-3.5 text-slate-500" />
              <span>Paste Notice Text</span>
            </button>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={toggleVoiceInput}
            title={listening ? "Stop voice dictation" : `Speak in ${SPEECH_LANG_MAP[language]}`}
            aria-label={listening ? "Stop voice dictation" : "Voice input"}
            className={`inline-flex items-center justify-center rounded-xl border transition-colors cursor-pointer shrink-0 min-h-[46px] min-w-[46px] ${
              listening
                ? "bg-red-600 text-white border-red-600"
                : "bg-slate-50 text-slate-700 border-slate-300 hover:bg-slate-100"
            }`}
          >
            {listening ? <MicOff className="w-4 h-4" /> : <Mic className="w-4 h-4" />}
          </button>

          <input
            type="text"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            placeholder={
              attachedDoc
                ? `Ask a question about "${attachedDoc.name}" (or press Send for full statutory audit)...`
                : listening
                ? `Listening (${SPEECH_LANG_MAP[language]})... Speak your legal question`
                : t.askPlaceholder
            }
            className="flex-1 min-w-0 px-4 py-3 text-sm rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none transition-colors min-h-[46px]"
          />

          <button
            type="submit"
            disabled={(!input.trim() && !attachedDoc) || sending}
            className="inline-flex items-center gap-2 px-4 sm:px-5 py-3 rounded-xl bg-[#0F172A] text-white text-sm font-medium hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[46px]"
          >
            <Send className="w-4 h-4 text-amber-400" />
            <span className="hidden sm:inline">{t.sendBtn}</span>
          </button>
        </div>

        <p className="text-[11px] text-slate-500 mt-2 leading-snug">
          {t.disclaimer}
        </p>
      </form>
    </div>
  );
};
