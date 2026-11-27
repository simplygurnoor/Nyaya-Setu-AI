import React, { useEffect, useState } from "react";
import {
  Bookmark,
  BookmarkCheck,
  ExternalLink,
  Globe,
  Loader2,
  MessageSquare,
  Search,
  X,
} from "lucide-react";
import {
  CasePrecedent,
  LanguageCode,
  LiveCaseSearchResponse,
  PortalId,
} from "../types";
import { searchLegalCases, searchLiveOnlineCases } from "../services/api";
import { PORTALS, UI_I18N } from "../data/portalsAndI18n";
import { useHorizontalScroll } from "../utils/exportAndSwipe";

interface CaseSearchWorkspaceProps {
  initialCategory?: PortalId | "all";
  initialQuery?: string;
  onClearInitialQuery?: () => void;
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
  "Vijay Mallya loan default",
  "Kesavananda Bharati basic structure",
  "D.K. Basu police arrest guidelines",
  "Nirbhaya women safety judgment",
  "Bulldozer justice demolition",
  "Bhopal gas tragedy compensation",
  "Nirav Modi PNB scam",
  "cooperative expulsion without notice",
];

function renderMarkdownBlock(text: string) {
  return text.split("\n").map((line, idx) => {
    const trimmed = line.trim();
    if (!trimmed) return <div key={idx} className="h-2" />;
    if (trimmed.startsWith("### ")) {
      return (
        <h3
          key={idx}
          className="text-base font-semibold text-slate-900 font-display mt-1"
        >
          {trimmed.slice(4)}
        </h3>
      );
    }
    const parts = trimmed.split(/(\*\*[^*]+\*\*)/g);
    const rendered = parts.map((part, pIdx) =>
      part.startsWith("**") && part.endsWith("**") ? (
        <strong key={pIdx} className="font-semibold text-slate-900">
          {part.slice(2, -2)}
        </strong>
      ) : (
        <React.Fragment key={pIdx}>{part}</React.Fragment>
      )
    );
    return (
      <p key={idx} className="text-sm text-slate-700 leading-relaxed">
        {rendered}
      </p>
    );
  });
}

export const CaseSearchWorkspace: React.FC<CaseSearchWorkspaceProps> = ({
  initialCategory = "all",
  initialQuery = "",
  onClearInitialQuery,
  language,
  bookmarkedIds,
  onToggleBookmark,
  onAskAboutCase,
}) => {
  const [query, setQuery] = useState(initialQuery);
  const [category, setCategory] = useState<string>(initialCategory);
  const [court, setCourt] = useState<string>("All Courts");
  const [year, setYear] = useState<string>("All Years");
  const [cases, setCases] = useState<CasePrecedent[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [lastIst, setLastIst] = useState<string>("");

  // Live Online Indian Court & Personal Case Search (Google Search Grounding)
  const [liveSearching, setLiveSearching] = useState<boolean>(false);
  const [liveResult, setLiveResult] = useState<LiveCaseSearchResponse | null>(null);
  const [liveError, setLiveError] = useState<string | null>(null);
  const lastAutoLiveQueryRef = React.useRef<string>("");

  const portalFilterRef = useHorizontalScroll<HTMLDivElement>();
  const courtFilterRef = useHorizontalScroll<HTMLDivElement>();
  const yearFilterRef = useHorizontalScroll<HTMLDivElement>();

  const t = UI_I18N[language];

  useEffect(() => {
    setCategory(initialCategory);
  }, [initialCategory]);

  useEffect(() => {
    if (initialQuery) {
      setQuery(initialQuery);
      setCategory("all");
      setCourt("All Courts");
      setYear("All Years");
      onClearInitialQuery?.();
    }
  }, [initialQuery, onClearInitialQuery]);

  const runLiveOnlineSearch = async (overrideQuery?: string) => {
    const q = (overrideQuery ?? query).trim();
    if (!q) return;
    lastAutoLiveQueryRef.current = q.toLowerCase();
    setLiveSearching(true);
    setLiveError(null);
    setLiveResult(null);
    try {
      const res = await searchLiveOnlineCases(q, language);
      if (res.error && !res.summary) {
        setLiveError(res.error);
      } else {
        setLiveResult(res);
      }
    } catch {
      setLiveError(
        "Unable to reach live online judgment search right now. You can also search directly on judgments.ecourts.gov.in."
      );
    } finally {
      setLiveSearching(false);
    }
  };

  useEffect(() => {
    let active = true;
    const trimmed = query.trim();
    if (!trimmed) {
      lastAutoLiveQueryRef.current = "";
    }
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
          // Automatically run live AI online case lookup when no local landmark matches exist
          if (
            res.cases.length === 0 &&
            trimmed.length >= 3 &&
            lastAutoLiveQueryRef.current !== trimmed.toLowerCase()
          ) {
            runLiveOnlineSearch(trimmed);
          }
        }
      } catch {
        if (active) setCases([]);
      } finally {
        if (active) setLoading(false);
      }
    }, 260);

    return () => {
      active = false;
      window.clearTimeout(timer);
    };
  }, [query, category, court, year]);

  const handleSelectExample = (ex: string) => {
    setCategory("all");
    setCourt("All Courts");
    setYear("All Years");
    setLiveResult(null);
    setLiveError(null);
    lastAutoLiveQueryRef.current = "";
    setQuery(ex);
  };

  return (
    <div className="space-y-6 animate-slide-up pb-14">
      {/* Search Header */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <div className="text-xs text-amber-700 font-medium">
              90+ Famous &amp; Infamous Indian Judgments + Automatic Live Online AI Case Lookup
            </div>
            <h1 className="text-2xl sm:text-3xl font-semibold text-slate-900 mt-0.5">
              AI Case Search &amp; Online Judgments
            </h1>
            <p className="text-sm text-slate-600 mt-1.5 leading-relaxed max-w-3xl">
              Search any famous, infamous, Supreme Court, High Court, financial scam, Cooperative Tribunal, or personal case—if it isn&apos;t in the verified local archive, AI automatically searches online legal records for an accurate verdict.
            </p>
          </div>
          {lastIst && (
            <span className="text-xs font-mono-tabular text-slate-500">
              Updated {lastIst}
            </span>
          )}
        </div>

        {/* Search Input + Live Online Search Button */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            if (query.trim()) runLiveOnlineSearch(query);
          }}
          className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
        >
          <div className="relative flex-1 min-w-0">
            <Search className="w-4 h-4 text-slate-400 absolute left-4 top-1/2 -translate-y-1/2 pointer-events-none" />
            <input
              type="text"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={
                t.searchCasesPlaceholder ||
                "Search any case, party name, CNR number, or legal issue..."
              }
              className="w-full pl-11 pr-10 py-3.5 text-sm rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none transition-colors min-h-[48px]"
            />
            {query && (
              <button
                type="button"
                onClick={() => {
                  setQuery("");
                  setLiveResult(null);
                  setLiveError(null);
                }}
                className="absolute right-3 top-1/2 -translate-y-1/2 p-1.5 text-slate-400 hover:text-slate-700 cursor-pointer"
                aria-label="Clear search query"
              >
                <X className="w-4 h-4" />
              </button>
            )}
          </div>

          <button
            type="submit"
            disabled={!query.trim() || liveSearching}
            className="inline-flex items-center justify-center gap-2 px-5 py-3.5 rounded-xl bg-[#0F172A] text-white text-xs sm:text-sm font-semibold hover:bg-slate-800 disabled:opacity-50 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[48px] active:scale-[0.98]"
          >
            {liveSearching ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin text-amber-400" />
                <span>Searching Online...</span>
              </>
            ) : (
              <>
                <Globe className="w-4 h-4 text-amber-400" />
                <span>Search Live Online</span>
              </>
            )}
          </button>
        </form>

        {/* Official Indian Court Portals Bar (For Any Citizen's Personal Case Lookup) */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200/80 text-xs">
          <span className="text-slate-600">
            Looking up your own personal District / High Court case by CNR or Party Name?
          </span>
          <div className="flex flex-wrap items-center gap-3">
            <a
              href="https://judgments.ecourts.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline"
            >
              <span>eCourts Judgments</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://services.ecourts.gov.in"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline"
            >
              <span>eCourts Case Status</span>
              <ExternalLink className="w-3 h-3" />
            </a>
            <a
              href="https://indiankanoon.org"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex items-center gap-1 font-semibold text-amber-800 hover:underline"
            >
              <span>Indian Kanoon</span>
              <ExternalLink className="w-3 h-3" />
            </a>
          </div>
        </div>

        {/* Plain-Language & Landmark Try Queries (Auto-Resets Filters so Every Chip Works!) */}
        <div className="flex flex-wrap items-center gap-2">
          <span className="text-xs font-medium text-slate-500 mr-1">Try:</span>
          {EXAMPLE_QUERIES.map((ex) => (
            <button
              key={ex}
              type="button"
              onClick={() => handleSelectExample(ex)}
              className="text-xs px-3 py-1.5 rounded-lg bg-slate-100 text-slate-700 hover:bg-amber-100 hover:text-amber-950 transition-colors cursor-pointer min-h-[34px] active:scale-95"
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
            className="flex items-center gap-2 overflow-x-auto no-scrollbar"
          >
            <span className="text-xs font-medium text-slate-500 w-14 shrink-0">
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
              className="flex items-center gap-2 overflow-x-auto no-scrollbar"
            >
              <span className="text-xs font-medium text-slate-500 w-14 shrink-0">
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
              className="flex items-center gap-2 overflow-x-auto no-scrollbar"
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

      {/* Live Online Web Judgment Search Result Card */}
      {liveSearching && (
        <section className="bg-white border border-amber-300 rounded-2xl p-6 space-y-3 animate-slide-up">
          <div className="flex items-center gap-2 text-xs font-semibold text-amber-800">
            <Loader2 className="w-4 h-4 animate-spin" />
            <span>Searching live Supreme Court, High Court, Indian Kanoon &amp; eCourts records...</span>
          </div>
          <div className="h-3.5 w-2/3 rounded bg-slate-200 animate-skeleton" />
          <div className="h-3.5 w-full rounded bg-slate-100 animate-skeleton" />
          <div className="h-3.5 w-5/6 rounded bg-slate-100 animate-skeleton" />
        </section>
      )}

      {liveError && (
        <section className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-xs text-amber-900 flex items-center justify-between gap-3">
          <span>{liveError}</span>
          <button
            type="button"
            onClick={() => setLiveError(null)}
            className="text-amber-700 hover:text-amber-950 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </section>
      )}

      {liveResult && liveResult.summary && (
        <section className="bg-white border-2 border-emerald-200 rounded-2xl p-6 sm:p-7 space-y-4 animate-slide-up">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div className="flex items-center gap-2 text-xs font-semibold text-emerald-700">
              <Globe className="w-4 h-4" />
              <span>Live Online Indian Judgment Lookup · &ldquo;{liveResult.query}&rdquo;</span>
            </div>
            <button
              type="button"
              onClick={() => setLiveResult(null)}
              className="text-xs text-slate-500 hover:text-slate-800 cursor-pointer"
            >
              Dismiss
            </button>
          </div>

          <div className="space-y-2">{renderMarkdownBlock(liveResult.summary)}</div>

          {liveResult.sources.length > 0 && (
            <div className="pt-3 border-t border-slate-100 space-y-2">
              <div className="text-xs font-semibold text-slate-800">
                Verified Online Sources &amp; Official Links
              </div>
              <div className="flex flex-wrap gap-2">
                {liveResult.sources.map((src) => (
                  <a
                    key={src.uri}
                    href={src.uri}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-1.5 text-xs px-3 py-1.5 rounded-lg bg-slate-50 border border-slate-200 text-slate-700 hover:border-amber-500 hover:text-slate-900 transition-colors max-w-full"
                  >
                    <span className="truncate max-w-[260px]">{src.title}</span>
                    <ExternalLink className="w-3 h-3 shrink-0 text-amber-700" />
                  </a>
                ))}
              </div>
            </div>
          )}
        </section>
      )}

      {/* Results Header */}
      <div className="flex items-center justify-between text-xs text-slate-500">
        <span className="font-mono-tabular font-medium text-slate-700">
          {loading ? "Searching legal precedents..." : `${cases.length} Verified Indian Precedents`}
        </span>
        {(query || category !== "all" || court !== "All Courts" || year !== "All Years") && (
          <button
            type="button"
            onClick={() => {
              setQuery("");
              setCategory("all");
              setCourt("All Courts");
              setYear("All Years");
              setLiveResult(null);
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
        <div className="bg-white border border-slate-200 rounded-2xl p-8 sm:p-10 text-center space-y-4">
          <h3 className="text-base font-semibold text-slate-900">
            Not in the local landmark archive — search live online Indian courts!
          </h3>
          <p className="text-sm text-slate-600 max-w-lg mx-auto leading-relaxed">
            If you are looking up a specific High Court ruling, recent judgment, or a personal citizen case (&ldquo;{query}&rdquo;), tap below to search live online Indian legal databases immediately.
          </p>
          <div className="flex flex-wrap items-center justify-center gap-3">
            {query.trim() && (
              <button
                type="button"
                onClick={() => runLiveOnlineSearch(query)}
                disabled={liveSearching}
                className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-amber-600 text-white text-xs font-semibold hover:bg-amber-700 cursor-pointer min-h-[42px]"
              >
                <Globe className="w-4 h-4" />
                <span>Search Live Online for &ldquo;{query.slice(0, 32)}&rdquo;</span>
              </button>
            )}
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setCategory("all");
                setCourt("All Courts");
                setYear("All Years");
                setLiveResult(null);
                lastAutoLiveQueryRef.current = "";
              }}
              className="px-4 py-2.5 rounded-xl bg-[#0F172A] text-white text-xs font-semibold cursor-pointer min-h-[42px]"
            >
              Show All 90+ Landmark Cases
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {cases.map((item) => {
            const isSaved = bookmarkedIds.includes(item.id);
            return (
              <article
                key={item.id}
                className="bg-white border border-slate-200 rounded-2xl p-5 sm:p-6 space-y-3.5 hover:border-slate-300 transition-colors animate-slide-up"
              >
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

                <h2 className="text-lg font-semibold text-slate-900 leading-snug">
                  {item.case_title}
                </h2>

                <p className="text-sm text-slate-700 leading-relaxed">
                  {item.summary}
                </p>

                <div className="p-3.5 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-slate-800 leading-relaxed">
                  <span className="font-semibold text-[#0F172A]">
                    Key Legal Principle:{" "}
                  </span>
                  {item.legal_principle}
                </div>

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
