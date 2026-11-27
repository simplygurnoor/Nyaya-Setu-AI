import React, { useEffect, useState } from "react";
import {
  ArrowLeft,
  ArrowRight,
  BookmarkCheck,
  Check,
  Copy,
  Download,
  FileDown,
  FileText,
  Globe,
  Loader2,
  MapPin,
  Printer,
  RotateCcw,
  Share2,
} from "lucide-react";
import {
  FlowStepResponse,
  FlowSummary,
  LanguageCode,
  SavedDraft,
} from "../types";
import { advanceGuidedFlow } from "../services/api";
import { STATE_COOP_ACTS } from "../data/indianStatesAndChecklists";
import { LANGUAGES } from "../data/portalsAndI18n";
import {
  buildWhatsAppShareUrl,
  downloadDraftAsDoc,
  downloadDraftAsTxt,
} from "../utils/exportAndSwipe";
import { AshokaEmblem } from "./AshokaEmblem";

interface GuidedFlowsWorkspaceProps {
  sessionId: string;
  flows: FlowSummary[];
  initialFlowId: string | null;
  language: LanguageCode;
  selectedStateCode: string;
  onSelectStateCode: (code: string) => void;
  onClearInitialFlow: () => void;
  onSaveDraft: (draft: SavedDraft) => void;
}

const CATEGORY_LABELS: Record<string, string> = {
  cooperative: "Cooperative Societies",
  constitution: "Constitutional & Civic",
  women: "Women's Safety",
  children: "Child Protection",
  civil: "Consumer & Civil",
};

export const GuidedFlowsWorkspace: React.FC<GuidedFlowsWorkspaceProps> = ({
  sessionId,
  flows,
  initialFlowId,
  language,
  selectedStateCode,
  onSelectStateCode,
  onClearInitialFlow,
  onSaveDraft,
}) => {
  const [activeFlowState, setActiveFlowState] = useState<FlowStepResponse | null>(null);
  const [currentAnswer, setCurrentAnswer] = useState<string>("");
  const [loading, setLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState<boolean>(false);
  const [savedConfirmed, setSavedConfirmed] = useState<boolean>(false);
  const [showEnglishCopy, setShowEnglishCopy] = useState<boolean>(false);

  const selectedStateAct =
    STATE_COOP_ACTS.find((s) => s.code === selectedStateCode) || STATE_COOP_ACTS[0];
  const langMeta = LANGUAGES.find((l) => l.code === language) || LANGUAGES[0];

  const startFlow = async (flowId: string) => {
    setLoading(true);
    setError(null);
    setCopied(false);
    setSavedConfirmed(false);
    setShowEnglishCopy(false);
    try {
      const resp = await advanceGuidedFlow({
        session_id: sessionId,
        flow_id: flowId,
        step_index: 0,
        action: "start",
        language,
        state_context: {
          actName: selectedStateAct.actName,
          registrarTitle: selectedStateAct.registrarTitle,
          disputeSection: selectedStateAct.disputeSection,
        },
      });
      setActiveFlowState(resp);
      setCurrentAnswer("");
    } catch {
      setError("Could not start this guided procedure. Please retry.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (initialFlowId) {
      startFlow(initialFlowId);
      onClearInitialFlow();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [initialFlowId]);

  const handleNext = async (overrideAnswer?: string) => {
    if (!activeFlowState) return;
    const value = (overrideAnswer ?? currentAnswer).trim();
    if (!value) {
      setError("Please select an option or enter details to continue.");
      return;
    }

    setLoading(true);
    setError(null);
    try {
      const resp = await advanceGuidedFlow({
        session_id: sessionId,
        flow_id: activeFlowState.flow_id,
        step_index: activeFlowState.step_index,
        answer: value,
        answers: activeFlowState.answers,
        action: "next",
        language,
        state_context: {
          actName: selectedStateAct.actName,
          registrarTitle: selectedStateAct.registrarTitle,
          disputeSection: selectedStateAct.disputeSection,
        },
      });
      setActiveFlowState(resp);
      setShowEnglishCopy(false);
      if (!resp.completed && resp.current_step) {
        setCurrentAnswer(resp.answers[resp.current_step.key] || "");
      } else {
        setCurrentAnswer("");
      }
    } catch {
      setError("Unable to advance step right now. Please try again.");
    } finally {
      setLoading(false);
    }
  };

  const handleBack = async () => {
    if (!activeFlowState || activeFlowState.step_index === 0) return;
    setLoading(true);
    setError(null);
    try {
      const resp = await advanceGuidedFlow({
        session_id: sessionId,
        flow_id: activeFlowState.flow_id,
        step_index: activeFlowState.step_index,
        answers: activeFlowState.answers,
        action: "back",
        language,
      });
      setActiveFlowState(resp);
      if (resp.current_step) {
        setCurrentAnswer(resp.answers[resp.current_step.key] || "");
      }
    } catch {
      setError("Unable to go back right now.");
    } finally {
      setLoading(false);
    }
  };

  const activeDraftText =
    activeFlowState?.result
      ? showEnglishCopy && activeFlowState.result.english_draft_text
        ? activeFlowState.result.english_draft_text
        : activeFlowState.result.draft_text
      : "";

  const handleCopyDraft = async () => {
    if (!activeDraftText) return;
    try {
      await navigator.clipboard.writeText(activeDraftText);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2400);
    } catch {
      setCopied(false);
    }
  };

  const handleSaveToLibrary = () => {
    if (!activeFlowState?.result) return;
    onSaveDraft({
      id: `${activeFlowState.flow_id}-${Date.now()}`,
      flow_id: activeFlowState.flow_id,
      draft_title: activeFlowState.result.draft_title,
      verdict: activeFlowState.result.verdict,
      draft_text: activeDraftText,
      ist_timestamp: activeFlowState.ist_timestamp,
    });
    setSavedConfirmed(true);
  };

  if (!activeFlowState) {
    return (
      <div className="space-y-8 animate-slide-up pb-14">
        <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
          <div>
            <div className="text-xs text-amber-700 font-medium">
              Multilingual Stateful Procedure Wizards · {langMeta.native} ({langMeta.label})
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
              Step-by-Step Guided Flows
            </h1>
            <p className="text-sm sm:text-base text-slate-600 mt-2 max-w-3xl leading-relaxed">
              Every wizard question and final legal letter automatically adapts to your chosen language (<strong>{langMeta.native}</strong>) and State Cooperative Act—with one-tap bilingual English copy, Word (.DOC), .TXT, Print, and WhatsApp sharing.
            </p>
          </div>

          <div className="pt-4 border-t border-slate-200 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
            <div className="flex items-center gap-2 text-xs text-slate-600">
              <MapPin className="w-4 h-4 text-amber-600 shrink-0" />
              <span>
                Active Cooperative Act:{" "}
                <strong className="text-slate-900">{selectedStateAct.actName}</strong>
              </span>
            </div>
            <select
              aria-label="Select State Cooperative Act"
              value={selectedStateCode}
              onChange={(e) => onSelectStateCode(e.target.value)}
              className="px-3.5 py-2 text-xs font-medium rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none min-h-[40px] cursor-pointer"
            >
              {STATE_COOP_ACTS.map((st) => (
                <option key={st.code} value={st.code}>
                  {st.state}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          {flows.map((flow, index) => (
            <div
              key={flow.id}
              className="bg-white border border-slate-200 rounded-2xl p-6 flex flex-col justify-between gap-5 hover:border-slate-300 transition-colors"
            >
              <div>
                <div className="flex items-center justify-between gap-2 text-xs text-slate-500 mb-2">
                  <span className="font-medium text-amber-700">
                    0{index + 1}. {CATEGORY_LABELS[flow.category] || flow.category}
                  </span>
                  <span className="font-mono-tabular">
                    {flow.total_steps} steps
                  </span>
                </div>
                <h3 className="text-base font-semibold text-slate-900 leading-snug">
                  {flow.title}
                </h3>
                <p className="text-sm text-slate-600 mt-2 leading-relaxed">
                  {flow.description}
                </p>
              </div>

              <button
                type="button"
                onClick={() => startFlow(flow.id)}
                disabled={loading}
                className="self-start inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer min-h-[44px] disabled:opacity-60"
              >
                {loading ? (
                  <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                ) : (
                  <FileText className="w-4 h-4 text-amber-400" />
                )}
                <span>Start in {langMeta.native}</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </button>
            </div>
          ))}
        </div>
      </div>
    );
  }

  const progressPct = Math.round(
    ((activeFlowState.completed
      ? activeFlowState.total_steps
      : activeFlowState.step_index + 1) /
      activeFlowState.total_steps) *
      100
  );

  // Completed Official Draft View (Bilingual Toggle + Export Tools)
  if (activeFlowState.completed && activeFlowState.result) {
    const res = activeFlowState.result;
    return (
      <div className="space-y-6 animate-slide-up pb-14">
        <div className="flex flex-wrap items-center justify-between gap-3 no-print">
          <button
            type="button"
            onClick={() => setActiveFlowState(null)}
            className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer min-h-[42px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>All Guided Procedures</span>
          </button>

          <div className="flex flex-wrap items-center gap-2">
            {res.english_draft_text && (
              <button
                type="button"
                onClick={() => setShowEnglishCopy((v) => !v)}
                className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-amber-50 border border-amber-300 text-amber-950 text-xs font-semibold hover:bg-amber-100 transition-colors cursor-pointer min-h-[40px]"
              >
                <Globe className="w-3.5 h-3.5 text-amber-700" />
                <span>
                  {showEnglishCopy
                    ? `Show ${langMeta.native} Draft`
                    : "View English Filing Copy"}
                </span>
              </button>
            )}

            <button
              type="button"
              onClick={handleCopyDraft}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer min-h-[40px]"
            >
              {copied ? (
                <>
                  <Check className="w-4 h-4 text-emerald-600" />
                  <span>Copied</span>
                </>
              ) : (
                <>
                  <Copy className="w-4 h-4 text-slate-500" />
                  <span>Copy</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={() => downloadDraftAsTxt(res.draft_title, activeDraftText)}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer min-h-[40px]"
            >
              <Download className="w-4 h-4 text-slate-500" />
              <span>.TXT</span>
            </button>

            <button
              type="button"
              onClick={() =>
                downloadDraftAsDoc(
                  res.draft_title,
                  res.verdict,
                  activeDraftText,
                  activeFlowState.ist_timestamp
                )
              }
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-white border border-slate-200 text-slate-800 text-xs font-semibold hover:bg-slate-50 transition-colors cursor-pointer min-h-[40px]"
            >
              <FileDown className="w-4 h-4 text-amber-600" />
              <span>Word (.DOC)</span>
            </button>

            <a
              href={buildWhatsAppShareUrl(res.draft_title, activeDraftText)}
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-50 border border-emerald-200 text-emerald-800 text-xs font-semibold hover:bg-emerald-100 transition-colors min-h-[40px]"
            >
              <Share2 className="w-4 h-4" />
              <span>WhatsApp</span>
            </a>

            <button
              type="button"
              onClick={() => window.print()}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer min-h-[40px]"
            >
              <Printer className="w-4 h-4 text-amber-400" />
              <span>Print / PDF</span>
            </button>

            <button
              type="button"
              onClick={handleSaveToLibrary}
              disabled={savedConfirmed}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-emerald-700 text-white text-xs font-semibold hover:bg-emerald-800 disabled:opacity-75 transition-colors cursor-pointer min-h-[40px]"
            >
              <BookmarkCheck className="w-4 h-4" />
              <span>{savedConfirmed ? "Saved" : "Save"}</span>
            </button>

            <button
              type="button"
              onClick={() => startFlow(activeFlowState.flow_id)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-slate-600 hover:text-slate-900 text-xs font-medium cursor-pointer min-h-[40px]"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Redo</span>
            </button>
          </div>
        </div>

        <article
          id="printable-legal-draft"
          className="bg-white border border-slate-300 rounded-2xl p-6 sm:p-8 space-y-6"
        >
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-slate-200">
            <div className="flex items-center gap-4">
              <AshokaEmblem size="md" tone="navy" showMotto={true} />
              <div>
                <div className="text-xs font-mono-tabular text-slate-500">
                  NyayaSetu AI · Official Citizen Legal Draft
                  {res.translated_language && !showEnglishCopy
                    ? ` · ${langMeta.native}`
                    : ""}
                </div>
                <h2 className="text-xl font-semibold text-slate-900 mt-0.5">
                  {res.draft_title}
                </h2>
                <div className="text-xs text-emerald-700 font-semibold mt-1">
                  {res.verdict}
                </div>
              </div>
            </div>
            <div className="text-xs font-mono-tabular text-slate-500 sm:text-right">
              <div>IST Timestamp</div>
              <div className="font-semibold text-slate-800">
                {activeFlowState.ist_timestamp}
              </div>
            </div>
          </div>

          <pre className="whitespace-pre-wrap font-mono text-xs sm:text-[13px] leading-relaxed text-slate-800 bg-slate-50 border border-slate-200 rounded-xl p-5 overflow-x-auto">
            {activeDraftText}
          </pre>

          <div className="pt-4 border-t border-slate-200 no-print">
            <h3 className="text-sm font-semibold text-slate-900 mb-2">
              Recommended Filing &amp; Submission Checklist
            </h3>
            <ol className="list-decimal pl-5 space-y-1.5 text-sm text-slate-700">
              {res.next_actions.map((act, idx) => (
                <li key={idx}>{act}</li>
              ))}
            </ol>
          </div>
        </article>
      </div>
    );
  }

  const step = activeFlowState.current_step;

  return (
    <div className="max-w-3xl mx-auto space-y-6 animate-slide-up pb-14">
      <div className="flex items-center justify-between">
        <button
          type="button"
          onClick={() => setActiveFlowState(null)}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-600 hover:text-slate-900 cursor-pointer min-h-[42px]"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>Back to All Procedures</span>
        </button>
        <span className="text-xs font-mono-tabular text-slate-500">
          {langMeta.native} · {activeFlowState.ist_timestamp}
        </span>
      </div>

      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="space-y-3">
          <div className="flex items-center justify-between text-xs">
            <span className="font-semibold text-amber-700">
              Step {activeFlowState.step_index + 1} of {activeFlowState.total_steps}
            </span>
            <span className="font-mono-tabular text-slate-500">
              {progressPct}% Complete
            </span>
          </div>
          <div className="h-2 w-full rounded-full bg-slate-100 overflow-hidden">
            <div
              className="h-full bg-amber-600 rounded-full transition-all duration-300"
              style={{ width: `${progressPct}%` }}
            />
          </div>
          <h2 className="text-xl font-semibold text-slate-900 pt-1">
            {activeFlowState.title}
          </h2>
          {activeFlowState.flow_id.startsWith("coop_") && (
            <div className="text-xs text-slate-500">
              Jurisdiction: <strong className="text-slate-800">{selectedStateAct.actName}</strong>
            </div>
          )}
        </div>

        {step && (
          <div className="space-y-4">
            <label className="block text-base font-medium text-slate-800 leading-snug">
              {step.prompt}
            </label>

            {step.type === "choice" && step.options && (
              <div className="grid grid-cols-1 gap-2.5">
                {step.options.map((option) => {
                  const selected = currentAnswer === option;
                  return (
                    <button
                      key={option}
                      type="button"
                      onClick={() => {
                        setCurrentAnswer(option);
                        setError(null);
                      }}
                      className={`text-left px-4 py-3.5 rounded-xl border text-sm font-medium transition-all cursor-pointer min-h-[48px] flex items-center justify-between gap-3 ${
                        selected
                          ? "bg-[#0F172A] text-white border-[#0F172A]"
                          : "bg-slate-50 text-slate-800 border-slate-200 hover:border-amber-400 hover:bg-white"
                      }`}
                    >
                      <span>{option}</span>
                      {selected && <Check className="w-4 h-4 text-amber-400 shrink-0" />}
                    </button>
                  );
                })}
              </div>
            )}

            {step.type === "text" && (
              <input
                type="text"
                value={currentAnswer}
                onChange={(e) => {
                  setCurrentAnswer(e.target.value);
                  setError(null);
                }}
                placeholder={step.placeholder}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none text-sm min-h-[48px]"
              />
            )}

            {step.type === "textarea" && (
              <textarea
                rows={4}
                value={currentAnswer}
                onChange={(e) => {
                  setCurrentAnswer(e.target.value);
                  setError(null);
                }}
                placeholder={step.placeholder}
                className="w-full px-4 py-3 rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none text-sm leading-relaxed"
              />
            )}

            {error && (
              <p className="text-xs font-medium text-red-700">{error}</p>
            )}
          </div>
        )}

        <div className="flex items-center justify-between pt-4 border-t border-slate-200">
          <button
            type="button"
            onClick={handleBack}
            disabled={activeFlowState.step_index === 0 || loading}
            className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-slate-700 text-sm font-medium hover:bg-slate-50 disabled:opacity-40 disabled:cursor-not-allowed cursor-pointer min-h-[44px]"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>Back</span>
          </button>

          <button
            type="button"
            onClick={() => handleNext()}
            disabled={loading}
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer min-h-[44px]"
          >
            {loading && <Loader2 className="w-4 h-4 animate-spin text-amber-400" />}
            <span>
              {activeFlowState.step_index + 1 === activeFlowState.total_steps
                ? `Generate Draft (${langMeta.native})`
                : "Next Step"}
            </span>
            <ArrowRight className="w-4 h-4 text-amber-400" />
          </button>
        </div>
      </div>
    </div>
  );
};
