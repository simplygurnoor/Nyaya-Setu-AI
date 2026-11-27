import React, { useEffect, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  MessageSquare,
  Search,
  X,
} from "lucide-react";
import { CasePrecedent, LanguageCode, PortalId } from "../types";
import { searchLegalCases } from "../services/api";
import { PORTALS, UI_I18N } from "../data/portalsAndI18n";
import { useHorizontalScroll } from "../utils/exportAndSwipe";

interface CaseSearchWorkspaceProps {
  initialCategory?: PortalId | "all";
  language: LanguageCode;
  bookmarkedIds: string[];
  onToggleBookmark: (item: CasePrecedent) => void;
  onAskAboutCase: (item: CasePrecedent) => void;
}

const COURT_LEVELS = [
  "All Courts",
  "Supreme Court",
  "High Court",
  "Cooperative Tribunal",
  "Consumer Commission",
];

const YEAR_RANGES = ["All Years", "2020+", "2010-2019", "Pre-2010"];

const EXAMPLE_QUERIES = [
  "cooperative board cancelled my membership without notice",
  "fundamental right to free legal aid",
  "workplace harassment employer failed to form ICC",
  "landlord refusing to return security deposit",
  "defective product no return e-commerce refund",
];

export const CaseSearchWorkspace: React.FC<CaseSearchWorkspaceProps> = ({
  initialCategory = "all",
  language,
  bookmarkedIds,
  onToggleBookmark,
  onAskAboutCase,
}) => {
  const [query, setQuery] = useState("");
  const [category, setCategory] = useState<string>(initialCategory);
  const [court, setCourt] = useState<string>("All Courts");
  const [year, setYear] = useState<string>("All Years");
  const [cases, setCases] = useState<CasePrecedent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastIst, setLastIst] = useState<string>("");

  const portalFilterRef = useHorizontalScroll<HTMLDivElement>();
  const courtFilterRef = useHorizontalScroll<HTMLDivElement>();
  const yearFilterRef = useHorizontalScroll<HTMLDivElement>();

  const t = UI_I18N[language];

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    let active = true;
    const timer = window.setTimeout(async () => {
      setLoading(true);
      try {
        const res = await searchLegalCases({
          q: query,
          category,
          court: court === "All Courts" ? "all" : court,
          year: year === "All Years" ? "all" : year,
        });
        if (active) {
          setCases(res.cases);
          setLastIst(res.ist_timestamp);
        }
      } catch {
        if (active) setCases([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 180);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, category, court, year]);

  return (
    <div className="space-y-6 animate-slide-up pb-14">
      {/* Search Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-xs text-amber-700 font-medium">
              AI Precedent Finder · TF-IDF Legal Retrieval Engine
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-0.5">
              AI Case Search &amp; Indian Precedents
            </h1>
          </div>
          {lastIst && (
            <span className="text-xs font-mono-tabular text-slate-500">
              Updated {lastIst}
            </span>
          )}
        </div>

        {/* Search Input */}
        <div className="relative">
          <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
          <input
            type="text"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.searchCasesPlaceholder}
            className="w-full pl-11 pr-10 py-3.5 text-sm rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none transition-colors min-h-[48px]"
          />
          {query && (
            <button
              type="button"
              onClick={() => setQuery("")}
              className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
              aria-label="Clear search query"
            >
              <X className="w-4 h-4" />
            </button>
          )}
        </div>

        {/* Plain-Language Sample Queries */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs text-slate-500 mr-1">Try:</span>
          {EXAMPLE_QUERIES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => setQuery(ex)}
              className="text-xs px-2.5 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-slate-200 hover:text-slate-900 transition-colors cursor-pointer"
            >
              {ex}
            </button>
          ))}
        </div>

        {/* Interactive Filter Controls */}
        <div className="pt-4 border-t border-slate-200 space-y-3">
          {/* Category Filter */}
          <div
            ref={portalFilterRef}
            data-horizontal-scroll="true"
            className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x"
          >
            <span className="text-xs font-medium text-slate-500 w-16 shrink-0">
              Portal
            </span>
            <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
              <button
                type="button"
                onClick={() => setCategory("all")}
                className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  category === "all"
                    ? "bg-white text-slate-900 shadow-xs"
                    : "text-slate-600 hover:text-slate-900"
                }`}
              >
                All Portals
              </button>
              {PORTALS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => setCategory(p.id)}
                  className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                    category === p.id
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-600 hover:text-slate-900"
                  }`}
                >
                  {p.shortName}
                </button>
              ))}
            </div>
          </div>

          {/* Court Level & Year Filter Row */}
          <div className="flex flex-col sm:flex-row sm:items-center gap-3">
            <div
              ref={courtFilterRef}
              data-horizontal-scroll="true"
              className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x"
            >
              <span className="text-xs font-medium text-slate-500 w-16 shrink-0">
                Court
              </span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {COURT_LEVELS.map((cl) => (
                  <button
                    key={cl}
                    type="button"
                    onClick={() => setCourt(cl)}
                    className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      court === cl
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {cl}
                  </button>
                ))}
              </div>
            </div>

            <div
              ref={yearFilterRef}
              data-horizontal-scroll="true"
              className="flex items-center gap-2 overflow-x-auto no-scrollbar touch-pan-x"
            >
              <span className="text-xs font-medium text-slate-500 sm:w-10 shrink-0">
                Year
              </span>
              <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg">
                {YEAR_RANGES.map((yr) => (
                  <button
                    key={yr}
                    type="button"
                    onClick={() => setYear(yr)}
                    className={`px-2.5 py-1.5 text-xs font-medium font-mono-tabular rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                      year === yr
                        ? "bg-white text-slate-900 shadow-xs"
                        : "text-slate-600 hover:text-slate-900"
                    }`}
                  >
                    {yr}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500 px-1">
        <span className="font-mono-tabular font-medium text-slate-700">
          {loading ? "Searching legal precedents..." : `${cases.length} Matching Precedents`}
        </span>
        {(query || category !== "all" || court !== "All Courts" || year !== "All Years") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setCourt("All Courts");
              setYear("All Years");
            }}
            className="text-amber-700 hover:text-amber-800 font-medium cursor-pointer"
          >
            Reset all filters
          </button>
        )}
      </div>

      {/* Results List */}
      {loading ? (
        <div className="space-y-4">
          {[1, 2, 3].map((i) => (
            <div
              key={i}
              className="h-44 rounded-xl bg-white border border-slate-200 p-5 space-y-3"
            >
              <div className="h-3.5 w-1/3 rounded bg-slate-200 animate-skeleton" />
              <div className="h-5 w-2/3 rounded bg-slate-200 animate-skeleton" />
              <div className="h-3.5 w-full rounded bg-slate-100 animate-skeleton" />
              <div className="h-3.5 w-5/6 rounded bg-slate-100 animate-skeleton" />
            </div>
          ))}
        </div>
      ) : cases.length === 0 ? (
        <div className="bg-white border border-slate-200 rounded-xl p-10 text-center space-y-3">
          <h3 className="text-base font-semibold text-slate-900">
            No exact matching case precedents found
          </h3>
          <p className="text-sm text-slate-600 max-w-md mx-auto">
            Try broader plain-language keywords (e.g., &ldquo;voting rights&rdquo;, &ldquo;domestic violence&rdquo;, &ldquo;RTI&rdquo;, &ldquo;consumer refund&rdquo;) or reset filters.
          </p>
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setCourt("All Courts");
              setYear("All Years");
            }}
            className="px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold cursor-pointer"
          >
            Show All Precedents
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {cases.map((item) => {
            const isSaved = bookmarkedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-xl p-5 sm:p-6 space-y-3.5 hover:border-slate-300 transition-colors animate-slide-up"
              >
                {/* Clean Unboxed Metadata Line */}
                <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500">
                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1">
                    <span className="font-semibold text-[#0F172A]">
                      {item.court}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular font-medium text-amber-700">
                      {item.year}
                    </span>
                    <span aria-hidden="true">·</span>
                    <span className="font-mono-tabular">{item.citation}</span>
                  </div>
                  <span className="text-[11px] font-medium text-emerald-700">
                    {item.court_level}
                  </span>
                </div>

                {/* Case Title */}
                <h2 className="text-lg font-semibold text-slate-900 leading-snug">
                  {item.case_title}
                </h2>

                {/* Plain-Language Summary */}
                <p className="text-sm text-slate-700 leading-relaxed">
                  {item.summary}
                </p>

                {/* Key Legal Principle */}
                <div className="p-3.5 rounded-lg bg-slate-50 border border-slate-200/80 text-sm text-slate-800 leading-relaxed">
                  <span className="font-semibold text-[#0F172A]">
                    Key Legal Principle:{" "}
                  </span>
                  {item.legal_principle}
                </div>

                {/* Statutes & Actions Footer */}
                <div className="pt-2 flex flex-wrap items-center justify-between gap-3">
                  <div className="text-xs text-slate-500">
                    Statutes: {item.statutes_involved.join(" · ")}
                  </div>

                  <div className="flex items-center gap-2.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => onToggleBookmark(item)}
                      className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg border text-xs font-medium transition-colors cursor-pointer min-h-[40px] ${
                        isSaved
                          ? "bg-amber-50 border-amber-300 text-amber-900"
                          : "bg-white border-slate-200 text-slate-700 hover:bg-slate-50"
                      }`}
                    >
                      {isSaved ? (
                        <>
                          <BookmarkCheck className="w-3.5 h-3.5 text-amber-700" />
                          <span>Bookmarked</span>
                        </>
                      ) : (
                        <>
                          <Bookmark className="w-3.5 h-3.5 text-slate-500" />
                          <span>Bookmark</span>
                        </>
                      )}
                    </button>

                    <button
                      type="button"
                      onClick={() => onAskAboutCase(item)}
                      className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-semibold hover:bg-slate-800 transition-colors cursor-pointer min-h-[40px]"
                    >
                      <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                      <span>Ask AI About This Case</span>
                    </button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      )}
    </div>
  );
};
