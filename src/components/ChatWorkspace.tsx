import React, { useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  BookOpen,
  FileText,
  Mic,
  MicOff,
  RotateCcw,
  Send,
  Share2,
  Volume2,
  VolumeX,
  X,
} from "lucide-react";
import {
  CasePrecedent,
  ChatMessage,
  LanguageCode,
  PortalId,
} from "../types";
import { PORTALS, UI_I18N } from "../data/portalsAndI18n";
import { SPEECH_LANG_MAP } from "../data/indianStatesAndChecklists";
import {
  buildWhatsAppShareUrl,
  useHorizontalScroll,
} from "../utils/exportAndSwipe";

interface ChatWorkspaceProps {
  activePortal: PortalId;
  onSelectPortal: (portal: PortalId) => void;
  language: LanguageCode;
  messages: ChatMessage[];
  sending: boolean;
  activeCaseContext: CasePrecedent | null;
  onClearCaseContext: () => void;
  onSendMessage: (text: string) => void;
  onClearChat: () => void;
  onLaunchFlow: (flowId: string) => void;
}

const ROUTE_LABEL: Record<string, string> = {
  governance_procedural: "Governance & Cooperative Procedure",
  legal_constitutional: "Constitutional & Statutory Law",
  guided_flow: "Guided Procedure Flow",
  case_search: "Judicial Precedent Retrieval",
};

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

    if (trimmed.startsWith("• ") || trimmed.startsWith("→ ")) {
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
  activePortal,
  onSelectPortal,
  language,
  messages,
  sending,
  activeCaseContext,
  onClearCaseContext,
  onSendMessage,
  onClearChat,
  onLaunchFlow,
}) => {
  const [input, setInput] = useState("");
  const [listening, setListening] = useState(false);
  const [voiceNote, setVoiceNote] = useState<string | null>(null);
  const [speakingMsgId, setSpeakingMsgId] = useState<string | null>(null);

  const recognitionRef = useRef<BrowserSpeechRecognition | null>(null);
  const endRef = useRef<HTMLDivElement | null>(null);
  const portalBarRef = useHorizontalScroll<HTMLDivElement>();
  const promptsBarRef = useHorizontalScroll<HTMLDivElement>();

  const portalMeta = PORTALS.find((p) => p.id === activePortal) || PORTALS[0];
  const t = UI_I18N[language];

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: "smooth" });
  }, [messages, sending]);

  // Stop speech synthesis & recognition cleanly on unmount
  useEffect(() => {
    return () => {
      recognitionRef.current?.stop();
      if ("speechSynthesis" in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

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

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = input.trim();
    if (!trimmed || sending) return;
    if (listening && recognitionRef.current) {
      recognitionRef.current.stop();
      setListening(false);
    }
    setInput("");
    onSendMessage(trimmed);
  };

  return (
    <div className="flex flex-col h-[calc(100dvh-146px)] lg:h-[calc(100vh-100px)] bg-white border border-slate-200 rounded-2xl overflow-hidden animate-slide-up">
      {/* Compact Context Bar with Horizontal Trackpad/Finger Scroll */}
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
                className={`px-3 py-1.5 text-xs font-medium rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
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

        <div className="flex items-center gap-3 text-xs text-slate-500 shrink-0">
          <span className="font-mono-tabular">
            Memory: {messages.length} turns
          </span>
          <button
            type="button"
            onClick={() => {
              if ("speechSynthesis" in window) window.speechSynthesis.cancel();
              setSpeakingMsgId(null);
              onClearChat();
            }}
            className="inline-flex items-center gap-1 text-slate-600 hover:text-slate-900 cursor-pointer"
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
        {messages.map((msg) => {
          const isUser = msg.role === "user";
          const isSpeaking = speakingMsgId === msg.id;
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
                className={`max-w-[92%] sm:max-w-[82%] rounded-2xl px-4 sm:px-5 py-4 ${
                  isUser
                    ? "bg-[#0F172A] text-white"
                    : "bg-slate-50 border border-slate-200 text-slate-800"
                }`}
              >
                {isUser ? (
                  <p className="text-sm leading-relaxed whitespace-pre-wrap">
                    {msg.content}
                  </p>
                ) : (
                  <div className="space-y-1.5">
                    {renderFormattedLines(msg.content)}

                    {/* Voice Read-Aloud & WhatsApp Share Utility Row */}
                    <div className="pt-3 flex flex-wrap items-center gap-3 text-xs">
                      <button
                        type="button"
                        onClick={() => toggleReadAloud(msg)}
                        className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer min-h-[34px] ${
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
                          `${portalMeta.shortName} Legal Guidance`,
                          stripMarkdownForSpeech(msg.content)
                        )}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-600 hover:text-emerald-700 hover:border-emerald-300 transition-colors min-h-[34px]"
                      >
                        <Share2 className="w-3.5 h-3.5" />
                        <span>Share on WhatsApp</span>
                      </a>
                    </div>

                    {/* Verified Statute Citations */}
                    {msg.citations && msg.citations.length > 0 && (
                      <div className="mt-4 pt-3 border-t border-slate-200">
                        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-emerald-700 mb-1.5">
                          <BookOpen className="w-3.5 h-3.5" />
                          <span>Verified Statutory References</span>
                        </div>
                        <div className="space-y-1">
                          {msg.citations.map((cit) => (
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

                    {/* Suggested Guided Flow Action */}
                    {msg.suggested_flow_id && (
                      <div className="mt-3 pt-3 border-t border-slate-200">
                        <button
                          type="button"
                          onClick={() => onLaunchFlow(msg.suggested_flow_id!)}
                          className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 transition-colors cursor-pointer min-h-[38px]"
                        >
                          <FileText className="w-3.5 h-3.5" />
                          <span>Open Step-by-Step Guided Draft Wizard</span>
                          <ArrowRight className="w-3.5 h-3.5" />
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
                            className="text-left text-xs px-3 py-1.5 rounded-lg bg-white border border-slate-200 text-slate-700 hover:border-amber-400 hover:text-slate-900 transition-colors cursor-pointer"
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

        {sending && (
          <div className="flex flex-col items-start animate-slide-up">
            <div className="text-[11px] text-slate-500 mb-1 px-1">
              NyayaSetu AI · Retrieving statutes &amp; precedents...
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
      {messages.length <= 1 && (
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

      {/* Message Composer with Built-in Voice Input Mic */}
      <form
        onSubmit={handleSubmit}
        className="p-3 sm:p-4 border-t border-slate-200 bg-white shrink-0"
      >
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
              listening
                ? `Listening (${SPEECH_LANG_MAP[language]})... Speak your legal question`
                : t.askPlaceholder
            }
            className="flex-1 min-w-0 px-4 py-3 text-sm rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none transition-colors min-h-[46px]"
          />

          <button
            type="submit"
            disabled={!input.trim() || sending}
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
