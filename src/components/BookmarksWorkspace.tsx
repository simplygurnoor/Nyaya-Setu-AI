import React, { useState } from "react";
import {
  Check,
  Copy,
  Download,
  FileDown,
  FileText,
  MessageSquare,
  Scale,
  Share2,
  Trash2,
} from "lucide-react";
import { CasePrecedent, SavedDraft } from "../types";
import {
  buildWhatsAppShareUrl,
  downloadDraftAsDoc,
  downloadDraftAsTxt,
} from "../utils/exportAndSwipe";

interface BookmarksWorkspaceProps {
  bookmarkedCases: CasePrecedent[];
  savedDrafts: SavedDraft[];
  onRemoveBookmark: (caseId: string) => void;
  onRemoveDraft: (draftId: string) => void;
  onAskAboutCase: (item: CasePrecedent) => void;
  onGoToCaseSearch: () => void;
  onGoToFlows: () => void;
}

export const BookmarksWorkspace: React.FC<BookmarksWorkspaceProps> = ({
  bookmarkedCases,
  savedDrafts,
  onRemoveBookmark,
  onRemoveDraft,
  onAskAboutCase,
  onGoToCaseSearch,
  onGoToFlows,
}) => {
  const [copiedDraftId, setCopiedDraftId] = useState<string | null>(null);

  const handleCopy = async (draft: SavedDraft) => {
    try {
      await navigator.clipboard.writeText(draft.draft_text);
      setCopiedDraftId(draft.id);
      window.setTimeout(() => setCopiedDraftId(null), 2000);
    } catch {
      setCopiedDraftId(null);
    }
  };

  return (
    <div className="space-y-8 animate-slide-up pb-14">
      <div className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="text-xs text-amber-700 font-medium">
          Personal Civic Records · Saved Locally &amp; Linked to Active Session
        </div>
        <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-1">
          Saved Bookmarks &amp; Official Drafts
        </h1>
        <p className="text-sm text-slate-600 mt-1.5">
          Return to bookmarked Indian court precedents and download or share previously generated RTI, grievance, or legal notice drafts.
        </p>
      </div>

      {/* Bookmarked Cases */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <Scale className="w-4 h-4 text-amber-600" />
          <span>Bookmarked Case Precedents ({bookmarkedCases.length})</span>
        </h2>

        {bookmarkedCases.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No bookmarked case precedents yet. Save any Supreme Court, High Court, or Cooperative Tribunal ruling from AI Case Search.
            </p>
            <button
              type="button"
              onClick={onGoToCaseSearch}
              className="px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold cursor-pointer min-h-[42px]"
            >
              Browse AI Case Search
            </button>
          </div>
        ) : (
          <div className="space-y-3.5">
            {bookmarkedCases.map((c) => (
              <div
                key={c.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 flex flex-col sm:flex-row sm:items-start justify-between gap-4"
              >
                <div className="space-y-1">
                  <div className="text-xs text-slate-500 font-mono-tabular">
                    {c.court} · {c.year} · {c.citation}
                  </div>
                  <h3 className="text-base font-semibold text-slate-900">
                    {c.case_title}
                  </h3>
                  <p className="text-sm text-slate-600 leading-relaxed">
                    {c.legal_principle}
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0">
                  <button
                    type="button"
                    onClick={() => onAskAboutCase(c)}
                    className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold cursor-pointer min-h-[40px]"
                  >
                    <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                    <span>Ask AI</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onRemoveBookmark(c.id)}
                    className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200 cursor-pointer min-h-[40px]"
                    aria-label="Remove bookmark"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
      </section>

      {/* Saved Official Drafts */}
      <section className="space-y-4">
        <h2 className="text-lg font-semibold text-slate-900 flex items-center gap-2">
          <FileText className="w-4 h-4 text-amber-600" />
          <span>Saved Legal &amp; RTI Drafts ({savedDrafts.length})</span>
        </h2>

        {savedDrafts.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-2xl p-8 text-center space-y-3">
            <p className="text-sm text-slate-600">
              No saved drafts yet. Complete any step-by-step Guided Procedure to generate and save official RTI, grievance, or legal notice drafts.
            </p>
            <button
              type="button"
              onClick={onGoToFlows}
              className="px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold cursor-pointer min-h-[42px]"
            >
              Open Guided Flows
            </button>
          </div>
        ) : (
          <div className="space-y-4">
            {savedDrafts.map((d) => (
              <div
                key={d.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-4"
              >
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="text-xs font-mono-tabular text-slate-500">
                      Saved {d.ist_timestamp}
                    </div>
                    <h3 className="text-base font-semibold text-slate-900 mt-0.5">
                      {d.draft_title}
                    </h3>
                    <div className="text-xs text-emerald-700 font-medium mt-0.5">
                      {d.verdict}
                    </div>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => handleCopy(d)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer min-h-[40px]"
                    >
                      {copiedDraftId === d.id ? (
                        <>
                          <Check className="w-3.5 h-3.5 text-emerald-600" />
                          <span>Copied</span>
                        </>
                      ) : (
                        <>
                          <Copy className="w-3.5 h-3.5" />
                          <span>Copy</span>
                        </>
                      )}
                    </button>
                    <button
                      type="button"
                      onClick={() => downloadDraftAsTxt(d.draft_title, d.draft_text)}
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer min-h-[40px]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>.TXT</span>
                    </button>
                    <button
                      type="button"
                      onClick={() =>
                        downloadDraftAsDoc(
                          d.draft_title,
                          d.verdict,
                          d.draft_text,
                          d.ist_timestamp
                        )
                      }
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-slate-200 text-slate-700 text-xs font-medium hover:bg-slate-50 cursor-pointer min-h-[40px]"
                    >
                      <FileDown className="w-3.5 h-3.5 text-amber-600" />
                      <span>.DOC</span>
                    </button>
                    <a
                      href={buildWhatsAppShareUrl(d.draft_title, d.draft_text)}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border border-emerald-200 bg-emerald-50 text-emerald-800 text-xs font-medium hover:bg-emerald-100 min-h-[40px]"
                    >
                      <Share2 className="w-3.5 h-3.5" />
                      <span>WhatsApp</span>
                    </a>
                    <button
                      type="button"
                      onClick={() => onRemoveDraft(d.id)}
                      className="p-2 rounded-lg border border-slate-200 text-slate-500 hover:text-red-700 hover:border-red-200 cursor-pointer min-h-[40px]"
                      aria-label="Delete saved draft"
                    >
                      <Trash2 className="w-4 h-4" />
                    </button>
                  </div>
                </div>
                <pre className="whitespace-pre-wrap font-mono text-xs bg-slate-50 border border-slate-200 rounded-xl p-4 max-h-60 overflow-y-auto text-slate-700">
                  {d.draft_text}
                </pre>
              </div>
            ))}
          </div>
        )}
      </section>
    </div>
  );
};
