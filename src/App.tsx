import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  Bookmark,
  Building2,
  FileText,
  Globe,
  Landmark,
  Menu,
  MessageSquare,
  PanelLeftClose,
  PanelLeftOpen,
  PhoneCall,
  Scale,
  Search,
  Shield,
  Sparkles,
  User,
  Users,
  X,
} from "lucide-react";
import {
  AttachedDocumentPayload,
  CasePrecedent,
  ChatMessage,
  CitizenProfile,
  FlowSummary,
  HealthStatus,
  LanguageCode,
  LawArticle,
  PortalId,
  SavedDraft,
  WorkspaceView,
} from "./types";
import {
  JUDICIARY_HIERARCHY,
  LANGUAGES,
  PORTALS,
  UI_I18N,
} from "./data/portalsAndI18n";
import { STATE_COOP_ACTS } from "./data/indianStatesAndChecklists";
import {
  fetchHealth,
  fetchKnowledge,
  saveSessionLogin,
  sendChatQuery,
} from "./services/api";
import { AshokaEmblem } from "./components/AshokaEmblem";
import { formatCurrentIst, IstClock } from "./components/IstClock";
import { PortalWorkspace } from "./components/PortalWorkspace";
import { ChatWorkspace } from "./components/ChatWorkspace";
import { GuidedFlowsWorkspace } from "./components/GuidedFlowsWorkspace";
import { CaseSearchWorkspace } from "./components/CaseSearchWorkspace";
import { BookmarksWorkspace } from "./components/BookmarksWorkspace";
import { SignInModal } from "./components/SignInModal";
import {
  DemoScenario,
  DemoScenariosDrawer,
} from "./components/DemoScenariosDrawer";

const STORAGE_KEYS = {
  sessionId: "nyayasetu_session_id",
  profile: "nyayasetu_profile",
  bookmarks: "nyayasetu_bookmarks",
  drafts: "nyayasetu_drafts",
  chat: "nyayasetu_chat_history",
  language: "nyayasetu_language",
  stateCode: "nyayasetu_state_code",
  checkedDocs: "nyayasetu_checked_docs",
  fontScale: "nyayasetu_font_scale",
};

const SWIPE_VIEW_ORDER: WorkspaceView[] = ["portals", "chat", "flows", "cases"];
const FONT_SCALES = [94, 100, 110, 120];

function safeStorageGet(key: string): string | null {
  try {
    return window.localStorage.getItem(key);
  } catch {
    return null;
  }
}

function safeStorageSet(key: string, value: string): void {
  try {
    window.localStorage.setItem(key, value);
  } catch {
    // Ignore storage errors inside restricted iframes or private browsing
  }
}

function getOrCreateSessionId(): string {
  const existing = safeStorageGet(STORAGE_KEYS.sessionId);
  if (existing) return existing;
  const fresh = `citizen-${Math.random().toString(36).slice(2, 10)}`;
  safeStorageSet(STORAGE_KEYS.sessionId, fresh);
  return fresh;
}

function loadJson<T>(key: string, fallback: T): T {
  try {
    const raw = safeStorageGet(key);
    if (!raw) return fallback;
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

const PORTAL_NAV_ICON: Record<PortalId, React.ReactNode> = {
  cooperative: <Building2 className="w-4 h-4 shrink-0" />,
  constitution: <Landmark className="w-4 h-4 shrink-0" />,
  women: <Shield className="w-4 h-4 shrink-0" />,
  children: <Users className="w-4 h-4 shrink-0" />,
  civil: <Scale className="w-4 h-4 shrink-0" />,
};

export default function App() {
  const [sessionId] = useState<string>(() => getOrCreateSessionId());
  const [activeView, setActiveView] = useState<WorkspaceView>("portals");
  const [activePortal, setActivePortal] = useState<PortalId>("cooperative");
  const [language, setLanguage] = useState<LanguageCode>(() =>
    loadJson<LanguageCode>(STORAGE_KEYS.language, "en")
  );
  const [selectedStateCode, setSelectedStateCode] = useState<string>(() =>
    loadJson<string>(STORAGE_KEYS.stateCode, "MULTI")
  );
  const [checkedDocIds, setCheckedDocIds] = useState<string[]>(() =>
    loadJson<string[]>(STORAGE_KEYS.checkedDocs, [])
  );
  const [fontScaleIdx, setFontScaleIdx] = useState<number>(() =>
    loadJson<number>(STORAGE_KEYS.fontScale, 1)
  );

  const [sidebarCollapsed, setSidebarCollapsed] = useState<boolean>(false);
  const [mobileMenuOpen, setMobileMenuOpen] = useState<boolean>(false);
  const [signInOpen, setSignInOpen] = useState<boolean>(false);
  const [demoDrawerOpen, setDemoDrawerOpen] = useState<boolean>(false);
  const [sideRailsHiddenByScroll, setSideRailsHiddenByScroll] = useState<boolean>(false);

  const [health, setHealth] = useState<HealthStatus>({
    status: "online",
    ist_time: formatCurrentIst(),
    total_laws: 45,
    total_cases: 92,
  });

  const [laws, setLaws] = useState<LawArticle[]>([]);
  const [flows, setFlows] = useState<FlowSummary[]>([]);
  const [kbLoading, setKbLoading] = useState<boolean>(true);

  const [profile, setProfile] = useState<CitizenProfile>(() =>
    loadJson<CitizenProfile>(STORAGE_KEYS.profile, {
      name: "Guest Citizen",
      contact: "",
      signed_in: false,
    })
  );

  const [bookmarkedCases, setBookmarkedCases] = useState<CasePrecedent[]>(() =>
    loadJson<CasePrecedent[]>(STORAGE_KEYS.bookmarks, [])
  );

  const [savedDrafts, setSavedDrafts] = useState<SavedDraft[]>(() =>
    loadJson<SavedDraft[]>(STORAGE_KEYS.drafts, [])
  );

  const [messages, setMessages] = useState<ChatMessage[]>(() => {
    const stored = loadJson<ChatMessage[]>(STORAGE_KEYS.chat, []);
    if (stored.length > 0) return stored;
    return [
      {
        id: "welcome-msg",
        role: "assistant",
        content: UI_I18N.en.welcomeGreeting,
        ist_timestamp: formatCurrentIst(),
        followups: [
          "What are my voting rights in a cooperative society election?",
          "Explain the 5 Constitutional Writs under Articles 32 and 226",
          "How do I draft an RTI Section 6(1) application?",
        ],
      },
    ];
  });

  const [chatSending, setChatSending] = useState<boolean>(false);
  const [activeCaseContext, setActiveCaseContext] = useState<CasePrecedent | null>(null);
  const [pendingFlowId, setPendingFlowId] = useState<string | null>(null);
  const [caseSearchCategory, setCaseSearchCategory] = useState<PortalId | "all">("all");
  const [pendingCaseQuery, setPendingCaseQuery] = useState<string | null>(null);

  // Touch Swipe Gesture Tracking (Mobile & Touch Laptop)
  const touchStartRef = useRef<{ x: number; y: number; time: number; ignore: boolean } | null>(null);

  const t = UI_I18N[language];
  const activePortalMeta = useMemo(
    () => PORTALS.find((p) => p.id === activePortal) || PORTALS[0],
    [activePortal]
  );

  const navigateView = (view: WorkspaceView) => {
    setActiveView(view);
    if (typeof window !== "undefined") {
      window.scrollTo(0, 0);
    }
  };

  // Apply root font size scale cleanly for A- / A+ accessibility
  useEffect(() => {
    const safeIdx = Math.max(0, Math.min(FONT_SCALES.length - 1, fontScaleIdx));
    document.documentElement.style.fontSize = `${FONT_SCALES[safeIdx]}%`;
    safeStorageSet(STORAGE_KEYS.fontScale, JSON.stringify(safeIdx));
  }, [fontScaleIdx]);

  // Smoothly tuck away compact Left Legal Portals & Right Emergency Numbers panels on scroll
  useEffect(() => {
    const onScroll = () => {
      const y = window.scrollY || 0;
      setSideRailsHiddenByScroll((prev) => {
        if (!prev && y > 170) return true;
        if (prev && y < 90) return false;
        return prev;
      });
    };
    window.addEventListener("scroll", onScroll, { passive: true });
    onScroll();
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Laptop Keyboard Left/Right Quick View Switching (Alt + ArrowLeft / ArrowRight)
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (!e.altKey) return;
      if (e.key !== "ArrowLeft" && e.key !== "ArrowRight") return;
      const idx = SWIPE_VIEW_ORDER.indexOf(activeView);
      if (idx === -1) return;
      if (e.key === "ArrowRight" && idx < SWIPE_VIEW_ORDER.length - 1) {
        e.preventDefault();
        navigateView(SWIPE_VIEW_ORDER[idx + 1]);
      } else if (e.key === "ArrowLeft" && idx > 0) {
        e.preventDefault();
        navigateView(SWIPE_VIEW_ORDER[idx - 1]);
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [activeView]);

  // Persist state safely in localStorage
  useEffect(() => {
    safeStorageSet(STORAGE_KEYS.language, JSON.stringify(language));
  }, [language]);

  useEffect(() => {
    safeStorageSet(STORAGE_KEYS.stateCode, JSON.stringify(selectedStateCode));
  }, [selectedStateCode]);

  useEffect(() => {
    safeStorageSet(STORAGE_KEYS.checkedDocs, JSON.stringify(checkedDocIds));
  }, [checkedDocIds]);

  useEffect(() => {
    safeStorageSet(STORAGE_KEYS.profile, JSON.stringify(profile));
  }, [profile]);

  useEffect(() => {
    safeStorageSet(STORAGE_KEYS.bookmarks, JSON.stringify(bookmarkedCases));
  }, [bookmarkedCases]);

  useEffect(() => {
    safeStorageSet(STORAGE_KEYS.drafts, JSON.stringify(savedDrafts));
  }, [savedDrafts]);

  useEffect(() => {
    safeStorageSet(STORAGE_KEYS.chat, JSON.stringify(messages.slice(-30)));
  }, [messages]);

  // Poll /api/health & fetch pre-seeded Knowledge Base on mount
  useEffect(() => {
    let mounted = true;

    const loadInitial = async () => {
      setKbLoading(true);
      try {
        const [h, kb] = await Promise.all([fetchHealth(), fetchKnowledge("all")]);
        if (mounted) {
          setHealth(h);
          setLaws(kb.laws);
          setFlows(kb.flows);
        }
      } catch {
        if (mounted) {
          const h = await fetchHealth();
          setHealth(h);
        }
      } finally {
        if (mounted) setKbLoading(false);
      }
    };

    loadInitial();
    const interval = window.setInterval(async () => {
      const h = await fetchHealth();
      if (mounted) setHealth(h);
    }, 30000);

    return () => {
      mounted = false;
      window.clearInterval(interval);
    };
  }, []);

  const handleTouchStart = (e: React.TouchEvent<HTMLElement>) => {
    const target = e.target as HTMLElement | null;
    const insideInteractiveOrHorizontal = Boolean(
      target?.closest(
        "button, a, input, textarea, select, label, [role='button'], [data-horizontal-scroll='true'], .overflow-x-auto, pre"
      )
    );
    const touch = e.touches[0];
    if (!touch) return;
    touchStartRef.current = {
      x: touch.clientX,
      y: touch.clientY,
      time: Date.now(),
      ignore: insideInteractiveOrHorizontal,
    };
  };

  const handleTouchEnd = (e: React.TouchEvent<HTMLElement>) => {
    const start = touchStartRef.current;
    touchStartRef.current = null;
    if (!start || start.ignore) return;
    const touch = e.changedTouches[0];
    if (!touch) return;

    const elapsed = Date.now() - start.time;
    const dx = touch.clientX - start.x;
    const dy = touch.clientY - start.y;
    // Require a deliberate, quick horizontal swipe on blank area so taps and vertical scroll are never interfered with
    if (elapsed > 450 || Math.abs(dx) < 95 || Math.abs(dy) > 40) return;

    const idx = SWIPE_VIEW_ORDER.indexOf(activeView);
    if (idx === -1) return;
    if (dx < 0 && idx < SWIPE_VIEW_ORDER.length - 1) {
      navigateView(SWIPE_VIEW_ORDER[idx + 1]);
    } else if (dx > 0 && idx > 0) {
      navigateView(SWIPE_VIEW_ORDER[idx - 1]);
    }
  };

  const handleSendMessage = async (
    text: string,
    overridePortal?: PortalId,
    overrideCase?: CasePrecedent | null,
    attachedDoc?: AttachedDocumentPayload | null,
    overrideLanguage?: LanguageCode,
    overrideStateCode?: string
  ) => {
    const portalToUse = overridePortal || activePortal;
    const caseToUse = overrideCase !== undefined ? overrideCase : activeCaseContext;
    const langToUse = overrideLanguage || language;
    const stateCodeToUse = overrideStateCode || selectedStateCode;

    const userMsg: ChatMessage = {
      id: `u-${Date.now()}`,
      role: "user",
      content: text,
      ist_timestamp: formatCurrentIst(),
      case_context_title: caseToUse?.case_title,
      document_name: attachedDoc?.name,
    };

    setMessages((prev) => [...prev, userMsg]);
    setChatSending(true);

    try {
      const stateAct =
        STATE_COOP_ACTS.find((s) => s.code === stateCodeToUse) || STATE_COOP_ACTS[0];
      const resp = await sendChatQuery({
        session_id: sessionId,
        message: text,
        category: portalToUse,
        language: langToUse,
        case_context: caseToUse,
        document: attachedDoc || null,
        state_context: {
          stateName: stateAct.state,
          actName: stateAct.actName,
          registrarTitle: stateAct.registrarTitle,
          disputeSection: stateAct.disputeSection,
        },
      });

      const botMsg: ChatMessage = {
        id: `a-${Date.now()}`,
        role: "assistant",
        content: resp.reply,
        ist_timestamp: resp.ist_timestamp,
        route: resp.route,
        route_reason: resp.route_reason,
        knowledge_base: resp.knowledge_base,
        rag_mode: resp.rag_mode,
        rag_warning: resp.rag_warning,
        retrieved_chunks: resp.retrieved_chunks,
        citations: resp.citations,
        related_cases: resp.related_cases,
        suggested_flow_id: resp.suggested_flow_id,
        followups: resp.followups,
      };
      setMessages((prev) => [...prev, botMsg]);
    } finally {
      setChatSending(false);
    }
  };

  const handleRunDemoScenario = (scenario: DemoScenario) => {
    setLanguage(scenario.language);
    setActivePortal(scenario.portal);
    if (scenario.stateCode) {
      setSelectedStateCode(scenario.stateCode);
    }

    if (scenario.action === "chat" && scenario.prompt) {
      setActiveCaseContext(null);
      navigateView("chat");
      handleSendMessage(
        scenario.prompt,
        scenario.portal,
        null,
        null,
        scenario.language,
        scenario.stateCode
      );
    } else if (scenario.action === "doc_demo" && scenario.prompt && scenario.sampleDocText) {
      setActiveCaseContext(null);
      navigateView("chat");
      handleSendMessage(
        scenario.prompt,
        scenario.portal,
        null,
        {
          name: scenario.sampleDocName || "Sample_Society_Notice.txt",
          mimeType: "text/plain",
          textContent: scenario.sampleDocText,
        },
        scenario.language,
        scenario.stateCode
      );
    } else if (scenario.action === "flow" && scenario.flowId) {
      setPendingFlowId(scenario.flowId);
      navigateView("flows");
    } else if (scenario.action === "cases") {
      setCaseSearchCategory("all");
      setPendingCaseQuery(scenario.caseQuery || "D.K. Basu");
      navigateView("cases");
    }
  };

  const handleAskQuestionFromPortal = (question: string, portal: PortalId) => {
    setActivePortal(portal);
    navigateView("chat");
    handleSendMessage(question, portal, null);
  };

  const handleAskAboutCase = (item: CasePrecedent) => {
    setActivePortal(item.category);
    setActiveCaseContext(item);
    navigateView("chat");
    handleSendMessage(
      `Explain the legal principle and practical citizen impact of ${item.case_title} (${item.citation})`,
      item.category,
      item
    );
  };

  const handleLaunchFlow = (flowId: string) => {
    setPendingFlowId(flowId);
    navigateView("flows");
  };

  const handleToggleBookmark = (item: CasePrecedent) => {
    setBookmarkedCases((prev) => {
      const exists = prev.some((c) => c.id === item.id);
      if (exists) return prev.filter((c) => c.id !== item.id);
      return [item, ...prev];
    });
  };

  const handleSaveDraft = (draft: SavedDraft) => {
    setSavedDrafts((prev) => [draft, ...prev]);
  };

  const handleToggleDocId = (id: string) => {
    setCheckedDocIds((prev) =>
      prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
    );
  };

  const handleResetPortalDocs = (idsToClear: string[]) => {
    const set = new Set(idsToClear);
    setCheckedDocIds((prev) => prev.filter((id) => !set.has(id)));
  };

  const handleProfileSave = async (name: string, contact: string) => {
    const res = await saveSessionLogin(sessionId, name, contact);
    setProfile(res.profile);
  };

  const handleSignOut = () => {
    setProfile({ name: "Guest Citizen", contact: "", signed_in: false });
  };

  const handleClearChat = () => {
    setActiveCaseContext(null);
    setMessages([
      {
        id: `welcome-${Date.now()}`,
        role: "assistant",
        content: t.welcomeGreeting,
        ist_timestamp: formatCurrentIst(),
        followups: activePortalMeta.quickQuestions.slice(0, 3),
      },
    ]);
  };

  const bookmarkedIds = useMemo(
    () => bookmarkedCases.map((c) => c.id),
    [bookmarkedCases]
  );

  return (
    <div className="min-h-screen flex flex-col bg-[#F8FAFC] text-[#0F172A]">
      {/* Clean Zero-Overlap Top Bar (Mobile: Ultra-Simple Brand + Controls; Desktop: Full Utility Bar) */}
      <header className="sticky top-0 z-40 bg-[#0F172A] text-white border-b border-slate-800 no-print">
        <div className="h-14 px-3 sm:px-5 flex items-center justify-between gap-2 sm:gap-4">
          {/* Zone 1: Single-line crisp Brand (No overlapping subtitle on mobile!) */}
          <div className="flex items-center gap-2 shrink-0 min-w-0">
            <button
              type="button"
              onClick={() => setMobileMenuOpen((o) => !o)}
              className="lg:hidden p-2 -ml-1 rounded-lg text-slate-300 hover:text-white hover:bg-slate-800 cursor-pointer min-h-[44px] min-w-[44px] flex items-center justify-center shrink-0"
              aria-label="Open navigation menu"
            >
              {mobileMenuOpen ? <X className="w-5 h-5" /> : <Menu className="w-5 h-5" />}
            </button>

            <button
              type="button"
              onClick={() => navigateView("portals")}
              className="flex items-center gap-2 text-left cursor-pointer shrink-0"
            >
              <AshokaEmblem
                size="sm"
                tone="light"
                showMotto={false}
                className="w-6 h-8 flex items-center justify-center"
              />
              <span className="font-display font-semibold text-base sm:text-lg tracking-tight text-white whitespace-nowrap leading-none">
                NyayaSetu AI
              </span>
            </button>
          </div>

          {/* Zone 2: Live IST Clock & Backend Status OR Compact Workspace Nav when Scrolled Down */}
          <div className="hidden lg:flex items-center gap-2 shrink-0">
            {sideRailsHiddenByScroll ? (
              <nav
                aria-label="Quick Top Workspace Switcher"
                className="flex items-center gap-1 bg-slate-800/80 border border-slate-700/80 rounded-lg p-0.5 animate-fade-in"
              >
                {[
                  { id: "portals" as WorkspaceView, label: "Portals" },
                  { id: "chat" as WorkspaceView, label: "AI Chat" },
                  { id: "flows" as WorkspaceView, label: "Guided Flows" },
                  { id: "cases" as WorkspaceView, label: "Case Search" },
                  { id: "bookmarks" as WorkspaceView, label: "Saved" },
                ].map((item) => (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => navigateView(item.id)}
                    className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors cursor-pointer whitespace-nowrap ${
                      activeView === item.id
                        ? "bg-amber-600 text-white"
                        : "text-slate-300 hover:text-white hover:bg-slate-700/70"
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </nav>
            ) : (
              <div className="hidden xl:flex items-center gap-4 shrink-0">
                <IstClock />
                <span className="text-slate-600" aria-hidden="true">
                  ·
                </span>
                <div className="flex items-center gap-1.5 text-xs whitespace-nowrap shrink-0">
                  <span
                    className={`w-2 h-2 rounded-full ${
                      health.status === "online" ? "bg-emerald-400" : "bg-amber-400"
                    }`}
                    aria-hidden="true"
                  />
                  <span
                    className={
                      health.status === "online"
                        ? "text-emerald-300 font-medium"
                        : "text-amber-300 font-medium"
                    }
                  >
                    {health.status === "online" ? "Backend Online" : "Reconnecting"}
                  </span>
                </div>
              </div>
            )}
          </div>

          {/* Zone 3: Demo Scenarios + Text Size Toggle + Language Selector + Sign In */}
          <div className="flex items-center gap-2 shrink-0">
            <button
              type="button"
              onClick={() => setDemoDrawerOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 border border-amber-500/40 text-amber-300 text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[38px]"
              title="Open one-click live demo scenarios"
            >
              <Sparkles className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden md:inline">Demos</span>
            </button>

            {/* A- / A+ Readability Control (Desktop & Tablet) */}
            <div
              className="hidden sm:inline-flex items-center bg-slate-800 border border-slate-700 rounded-lg p-0.5 shrink-0"
              role="group"
              aria-label="Text size"
            >
              <button
                type="button"
                onClick={() => setFontScaleIdx((i) => Math.max(0, i - 1))}
                disabled={fontScaleIdx === 0}
                className="px-2 py-1 text-xs font-semibold text-slate-200 hover:text-white disabled:opacity-40 cursor-pointer rounded whitespace-nowrap"
                title="Decrease text size"
              >
                A-
              </button>
              <button
                type="button"
                onClick={() => setFontScaleIdx(1)}
                className="px-1.5 py-1 text-[11px] font-mono-tabular text-slate-400 hover:text-white cursor-pointer whitespace-nowrap"
                title="Reset default text size"
              >
                {FONT_SCALES[fontScaleIdx]}%
              </button>
              <button
                type="button"
                onClick={() =>
                  setFontScaleIdx((i) => Math.min(FONT_SCALES.length - 1, i + 1))
                }
                disabled={fontScaleIdx === FONT_SCALES.length - 1}
                className="px-2 py-1 text-xs font-semibold text-slate-200 hover:text-white disabled:opacity-40 cursor-pointer rounded whitespace-nowrap"
                title="Increase text size"
              >
                A+
              </button>
            </div>

            <label className="relative inline-flex items-center shrink-0">
              <Globe className="w-3.5 h-3.5 text-amber-400 absolute left-2.5 pointer-events-none" />
              <select
                aria-label="Select Interface Language"
                value={language}
                onChange={(e) => setLanguage(e.target.value as LanguageCode)}
                className="pl-7 pr-5 py-1.5 text-xs font-medium bg-slate-800 text-slate-100 border border-slate-700 rounded-lg focus:outline-none focus:border-amber-400 cursor-pointer min-h-[38px] max-w-[104px] sm:max-w-none"
              >
                {LANGUAGES.map((lang) => (
                  <option key={lang.code} value={lang.code}>
                    {lang.native}
                  </option>
                ))}
              </select>
            </label>

            <button
              type="button"
              onClick={() => setSignInOpen(true)}
              className="inline-flex items-center gap-1.5 px-2.5 sm:px-3.5 py-1.5 rounded-lg bg-amber-600 hover:bg-amber-500 text-white text-xs font-semibold transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[38px]"
              aria-label={profile.signed_in ? profile.name : t.signInBtn}
            >
              <User className="w-3.5 h-3.5 shrink-0" />
              <span className="hidden sm:inline max-w-[110px] truncate">
                {profile.signed_in ? profile.name : t.signInBtn}
              </span>
            </button>
          </div>
        </div>
      </header>

      {/* Mobile Slide-Over Navigation Drawer */}
      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 lg:hidden flex">
          <div
            className="fixed inset-0 bg-slate-950/50"
            onClick={() => setMobileMenuOpen(false)}
          />
          <aside className="relative w-72 max-w-[82vw] bg-[#0F172A] text-white h-full flex flex-col p-4 overflow-y-auto z-10">
            <div className="flex items-center justify-between pb-4 border-b border-slate-800">
              <div className="flex items-center gap-2.5">
                <AshokaEmblem size="sm" tone="light" showMotto={false} />
                <div>
                  <div className="font-display font-semibold text-base">
                    NyayaSetu AI
                  </div>
                  <div className="text-[11px] text-slate-400">
                    {profile.signed_in ? profile.name : t.guestLabel}
                  </div>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setMobileMenuOpen(false)}
                className="p-2 text-slate-400 hover:text-white"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            {/* Mobile Font Size Controls */}
            <div className="py-3 border-b border-slate-800 flex items-center justify-between">
              <span className="text-xs text-slate-400">Text Size</span>
              <div className="inline-flex items-center bg-slate-800 border border-slate-700 rounded-lg p-0.5">
                <button
                  type="button"
                  onClick={() => setFontScaleIdx((i) => Math.max(0, i - 1))}
                  disabled={fontScaleIdx === 0}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-200 disabled:opacity-40"
                >
                  A-
                </button>
                <span className="px-2 text-xs font-mono-tabular text-amber-300">
                  {FONT_SCALES[fontScaleIdx]}%
                </span>
                <button
                  type="button"
                  onClick={() =>
                    setFontScaleIdx((i) => Math.min(FONT_SCALES.length - 1, i + 1))
                  }
                  disabled={fontScaleIdx === FONT_SCALES.length - 1}
                  className="px-2.5 py-1 text-xs font-semibold text-slate-200 disabled:opacity-40"
                >
                  A+
                </button>
              </div>
            </div>

            <div className="py-4 space-y-1">
              <div className="px-3 pb-1 text-[11px] font-medium text-slate-400">
                Workspaces
              </div>
              {[
                { id: "portals" as WorkspaceView, label: t.navPortals, icon: <Landmark className="w-4 h-4" /> },
                { id: "chat" as WorkspaceView, label: t.navChat, icon: <MessageSquare className="w-4 h-4" /> },
                { id: "flows" as WorkspaceView, label: t.navFlows, icon: <FileText className="w-4 h-4" /> },
                { id: "cases" as WorkspaceView, label: t.navCases, icon: <Search className="w-4 h-4" /> },
                {
                  id: "bookmarks" as WorkspaceView,
                  label: `${t.navBookmarks} (${bookmarkedCases.length + savedDrafts.length})`,
                  icon: <Bookmark className="w-4 h-4" />,
                },
              ].map((item) => (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => {
                    navigateView(item.id);
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium min-h-[44px] ${
                    activeView === item.id
                      ? "bg-amber-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {item.icon}
                  <span>{item.label}</span>
                </button>
              ))}
            </div>

            <div className="py-4 border-t border-slate-800 space-y-1">
              <div className="px-3 pb-1 text-[11px] font-medium text-slate-400">
                5 Legal &amp; Civic Portals
              </div>
              {PORTALS.map((p) => (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePortal(p.id);
                    navigateView("portals");
                    setMobileMenuOpen(false);
                  }}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm text-left min-h-[44px] ${
                    activePortal === p.id
                      ? "bg-slate-800 text-amber-400 font-semibold"
                      : "text-slate-300 hover:bg-slate-800/60"
                  }`}
                >
                  {PORTAL_NAV_ICON[p.id]}
                  <span className="truncate">{p.shortName}</span>
                </button>
              ))}
            </div>

            <div className="mt-auto pt-4 border-t border-slate-800 text-xs text-slate-400 space-y-1 font-mono-tabular">
              <div>NALSA Free Aid: 15100</div>
              <div>Women: 181 · Childline: 1098</div>
              <div>Cybercrime: 1930 · Emergency: 112</div>
            </div>
          </aside>
        </div>
      )}

      {/* Main 3-Column Responsive Application Layout (items-start prevents full-page-tall sidebars!) */}
      <div className="flex-1 flex items-start min-h-0">
        {/* Left Collapsible Compact Navigation Card (Desktop / PC — never stretches full page & smoothly fades away on scroll) */}
        <aside
          className={`hidden lg:flex flex-col self-start mt-6 ml-4 bg-[#0F172A] text-slate-200 border border-slate-800 rounded-2xl shadow-sm shrink-0 no-print transition-all duration-300 ease-out origin-top ${
            sidebarCollapsed ? "w-[72px]" : "w-[244px]"
          } ${
            sideRailsHiddenByScroll && activeView !== "chat"
              ? "opacity-0 -translate-y-4 scale-[0.98] pointer-events-none"
              : "opacity-100 translate-y-0 scale-100"
          }`}
        >
          <div className="px-3 py-2.5 flex items-center justify-between border-b border-slate-800/80">
            {!sidebarCollapsed && (
              <span className="text-xs font-medium text-slate-400 px-2 truncate">
                {profile.signed_in ? profile.name : t.guestLabel}
              </span>
            )}
            <button
              type="button"
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="p-2 rounded-lg text-slate-400 hover:text-white hover:bg-slate-800 cursor-pointer ml-auto"
              title={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
              aria-label={sidebarCollapsed ? "Expand sidebar" : "Collapse sidebar"}
            >
              {sidebarCollapsed ? (
                <PanelLeftOpen className="w-4 h-4" />
              ) : (
                <PanelLeftClose className="w-4 h-4" />
              )}
            </button>
          </div>

          <nav className="p-2.5 space-y-1" aria-label="Primary Workspace Navigation">
            {[
              { id: "portals" as WorkspaceView, label: t.navPortals, icon: <Landmark className="w-4 h-4 shrink-0" /> },
              { id: "chat" as WorkspaceView, label: t.navChat, icon: <MessageSquare className="w-4 h-4 shrink-0" /> },
              { id: "flows" as WorkspaceView, label: t.navFlows, icon: <FileText className="w-4 h-4 shrink-0" /> },
              { id: "cases" as WorkspaceView, label: t.navCases, icon: <Search className="w-4 h-4 shrink-0" /> },
              {
                id: "bookmarks" as WorkspaceView,
                label: t.navBookmarks,
                badge: bookmarkedCases.length + savedDrafts.length,
                icon: <Bookmark className="w-4 h-4 shrink-0" />,
              },
            ].map((item) => {
              const active = activeView === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => navigateView(item.id)}
                  title={item.label}
                  className={`w-full flex items-center gap-3 px-3 py-2 rounded-lg text-sm font-medium transition-colors cursor-pointer min-h-[38px] ${
                    active
                      ? "bg-amber-600 text-white"
                      : "text-slate-300 hover:bg-slate-800 hover:text-white"
                  }`}
                >
                  {item.icon}
                  {!sidebarCollapsed && (
                    <>
                      <span className="truncate flex-1 text-left">
                        {item.label}
                      </span>
                      {item.badge !== undefined && item.badge > 0 && (
                        <span className="text-[11px] font-mono-tabular text-amber-200">
                          {item.badge}
                        </span>
                      )}
                    </>
                  )}
                </button>
              );
            })}
          </nav>

          {/* 5 Legal Portals Direct Switcher — Compact Card Section */}
          <div className="px-2.5 pt-3 pb-2.5 border-t border-slate-800/80 space-y-0.5">
            {!sidebarCollapsed && (
              <div className="px-3 pb-1 text-[11px] font-medium text-slate-400">
                5 Legal Portals
              </div>
            )}
            {PORTALS.map((p) => {
              const selected = activePortal === p.id;
              return (
                <button
                  key={p.id}
                  type="button"
                  onClick={() => {
                    setActivePortal(p.id);
                    if (activeView !== "chat") navigateView("portals");
                  }}
                  title={p.name}
                  className={`w-full flex items-center gap-3 px-3 py-1.5 rounded-lg text-xs transition-colors cursor-pointer min-h-[34px] ${
                    selected
                      ? "bg-slate-800 text-amber-400 font-semibold"
                      : "text-slate-300 hover:bg-slate-800/60 hover:text-white"
                  }`}
                >
                  {PORTAL_NAV_ICON[p.id]}
                  {!sidebarCollapsed && (
                    <span className="truncate text-left">{p.shortName}</span>
                  )}
                </button>
              );
            })}
          </div>

          {!sidebarCollapsed && (
            <div className="px-4 py-3 border-t border-slate-800/80 text-[11px] text-slate-400 space-y-0.5">
              <div className="text-slate-200 font-medium">
                सत्यमेव जयते · Civic Desk
              </div>
              <div className="font-mono-tabular text-slate-400">
                {health.total_laws} Laws · {health.total_cases} Cases
              </div>
            </div>
          )}
        </aside>

        {/* Central Workspace with Symmetrical Laptop Indentation & Spacious Breathing Room */}
        <main
          onTouchStart={handleTouchStart}
          onTouchEnd={handleTouchEnd}
          className="flex-1 min-w-0 px-4 sm:px-6 lg:px-10 py-6 sm:py-8 pb-24 lg:pb-10"
        >
          <div className="max-w-6xl mx-auto">
            {/* Slim non-sticky live IST + Backend Status Bar on Mobile/Tablet (< xl) */}
            <div className="xl:hidden flex flex-wrap items-center justify-between gap-2 mb-5 text-xs text-slate-500 no-print">
              <div className="text-slate-700 [&_span]:text-slate-600">
                <IstClock compact />
              </div>
              <span className="inline-flex items-center gap-1.5 font-medium text-emerald-700">
                <span
                  className={`w-1.5 h-1.5 rounded-full ${
                    health.status === "online" ? "bg-emerald-600" : "bg-amber-500"
                  }`}
                  aria-hidden="true"
                />
                {health.status === "online" ? "Backend Online · IST" : "Reconnecting"}
              </span>
            </div>

            {activeView === "portals" && (
              <PortalWorkspace
                activePortal={activePortal}
                onSelectPortal={setActivePortal}
                laws={laws}
                flows={flows}
                loading={kbLoading}
                language={language}
                citizenName={profile.name}
                selectedStateCode={selectedStateCode}
                onSelectStateCode={setSelectedStateCode}
                checkedDocIds={checkedDocIds}
                onToggleDocId={handleToggleDocId}
                onResetPortalDocs={handleResetPortalDocs}
                onAskQuestion={handleAskQuestionFromPortal}
                onLaunchFlow={handleLaunchFlow}
                onOpenCaseSearch={(portal) => {
                  setCaseSearchCategory(portal);
                  navigateView("cases");
                }}
                onOpenDemoDrawer={() => setDemoDrawerOpen(true)}
              />
            )}

            {activeView === "chat" && (
              <ChatWorkspace
                sessionId={sessionId}
                activePortal={activePortal}
                onSelectPortal={setActivePortal}
                language={language}
                selectedStateCode={selectedStateCode}
                messages={messages}
                sending={chatSending}
                activeCaseContext={activeCaseContext}
                onClearCaseContext={() => setActiveCaseContext(null)}
                onSendMessage={(msg, doc) => handleSendMessage(msg, undefined, undefined, doc)}
                onAppendMessages={(newMsgs) =>
                  setMessages((prev) => [...prev, ...newMsgs])
                }
                onSaveDraft={handleSaveDraft}
                onClearChat={handleClearChat}
                onLaunchFlow={handleLaunchFlow}
                onOpenDemoDrawer={() => setDemoDrawerOpen(true)}
              />
            )}

            {activeView === "flows" && (
              <GuidedFlowsWorkspace
                sessionId={sessionId}
                flows={flows}
                initialFlowId={pendingFlowId}
                language={language}
                selectedStateCode={selectedStateCode}
                onSelectStateCode={setSelectedStateCode}
                onClearInitialFlow={() => setPendingFlowId(null)}
                onSaveDraft={handleSaveDraft}
              />
            )}

            {activeView === "cases" && (
              <CaseSearchWorkspace
                initialCategory={caseSearchCategory}
                initialQuery={pendingCaseQuery || undefined}
                onClearInitialQuery={() => setPendingCaseQuery(null)}
                language={language}
                bookmarkedIds={bookmarkedIds}
                onToggleBookmark={handleToggleBookmark}
                onAskAboutCase={handleAskAboutCase}
              />
            )}

            {activeView === "bookmarks" && (
              <BookmarksWorkspace
                bookmarkedCases={bookmarkedCases}
                savedDrafts={savedDrafts}
                onRemoveBookmark={(id) =>
                  setBookmarkedCases((prev) => prev.filter((c) => c.id !== id))
                }
                onRemoveDraft={(id) =>
                  setSavedDrafts((prev) => prev.filter((d) => d.id !== id))
                }
                onAskAboutCase={handleAskAboutCase}
                onGoToCaseSearch={() => navigateView("cases")}
                onGoToFlows={() => navigateView("flows")}
              />
            )}
          </div>
        </main>

        {/* Right Compact Emergency & Reference Card (Desktop 2XL — self-start compact box that smoothly fades out on scroll) */}
        <aside
          className={`hidden 2xl:flex flex-col self-start mt-6 mr-4 w-[280px] shrink-0 bg-white border border-slate-200 rounded-2xl shadow-xs p-5 space-y-5 no-print transition-all duration-300 ease-out origin-top ${
            sideRailsHiddenByScroll && activeView !== "chat"
              ? "opacity-0 -translate-y-4 scale-[0.98] pointer-events-none"
              : "opacity-100 translate-y-0 scale-100"
          }`}
        >
          <section>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-900 mb-2.5">
              <PhoneCall className="w-3.5 h-3.5 text-amber-600" />
              <span>National Helplines (24×7)</span>
            </div>
            <div className="divide-y divide-slate-100 text-xs">
              {[
                { label: "NALSA Free Legal Aid", num: "15100" },
                { label: "Women Helpline", num: "181" },
                { label: "Childline India", num: "1098" },
                { label: "Cybercrime Fraud", num: "1930" },
                { label: "Consumer Helpline", num: "1915" },
                { label: "Police / Emergency", num: "112" },
              ].map((h) => (
                <div
                  key={h.num}
                  className="py-2 flex items-center justify-between gap-2"
                >
                  <span className="text-slate-600">{h.label}</span>
                  <span className="font-mono-tabular font-bold text-[#0F172A]">
                    {h.num}
                  </span>
                </div>
              ))}
            </div>
          </section>

          <section className="pt-4 border-t border-slate-200">
            <div className="flex items-center justify-between mb-2.5">
              <span className="text-xs font-semibold text-slate-900">
                Indian Judiciary Hierarchy
              </span>
              <button
                type="button"
                onClick={() => {
                  setActivePortal("constitution");
                  navigateView("portals");
                }}
                className="text-[11px] text-amber-700 hover:underline cursor-pointer"
              >
                Explore
              </button>
            </div>
            <ol className="space-y-2 text-xs">
              {JUDICIARY_HIERARCHY.map((j) => (
                <li key={j.tier} className="flex items-start gap-2">
                  <span className="font-mono-tabular text-amber-700 font-semibold">
                    {j.tier}
                  </span>
                  <div>
                    <div className="font-medium text-slate-800 leading-snug">{j.court}</div>
                    <div className="text-[11px] text-slate-500">{j.location}</div>
                  </div>
                </li>
              ))}
            </ol>
          </section>

          <section className="pt-4 border-t border-slate-200">
            <div className="text-xs font-semibold text-slate-900 mb-2">
              Quick Prompts · {activePortalMeta.shortName}
            </div>
            <div className="space-y-2">
              {activePortalMeta.quickQuestions.slice(0, 2).map((q) => (
                <button
                  key={q}
                  type="button"
                  onClick={() => handleAskQuestionFromPortal(q, activePortal)}
                  className="w-full text-left text-xs text-slate-600 hover:text-[#0F172A] p-2.5 rounded-xl bg-slate-50 hover:bg-slate-100 border border-slate-200/70 transition-colors leading-relaxed cursor-pointer"
                >
                  {q}
                </button>
              ))}
            </div>
          </section>
        </aside>
      </div>

      {/* Fixed Bottom Navigation Bar (Mobile & Tablet, >= 48px touch targets) */}
      <nav
        aria-label="Mobile Bottom Navigation"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-white/98 backdrop-blur-xs border-t border-slate-200 grid grid-cols-4 h-16 no-print shadow-[0_-2px_10px_rgba(15,23,42,0.06)]"
      >
        {[
          { id: "portals" as WorkspaceView, label: "Portals", icon: <Landmark className="w-5 h-5" /> },
          { id: "chat" as WorkspaceView, label: "AI Chat", icon: <MessageSquare className="w-5 h-5" /> },
          { id: "flows" as WorkspaceView, label: "Guided Flows", icon: <FileText className="w-5 h-5" /> },
          { id: "cases" as WorkspaceView, label: "Case Search", icon: <Search className="w-5 h-5" /> },
        ].map((item) => {
          const active = activeView === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => navigateView(item.id)}
              className={`flex flex-col items-center justify-center gap-1 min-h-[48px] text-[11px] font-medium transition-colors active:scale-95 cursor-pointer select-none ${
                active ? "text-amber-700 font-semibold" : "text-slate-500"
              }`}
            >
              {item.icon}
              <span className="whitespace-nowrap">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <SignInModal
        open={signInOpen}
        profile={profile}
        onClose={() => setSignInOpen(false)}
        onSubmit={handleProfileSave}
        onSignOut={handleSignOut}
      />

      <DemoScenariosDrawer
        open={demoDrawerOpen}
        onClose={() => setDemoDrawerOpen(false)}
        onRunScenario={handleRunDemoScenario}
      />
    </div>
  );
}
