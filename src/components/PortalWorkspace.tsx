import React, { useState } from "react";
import {
  ArrowRight,
  Building2,
  ChevronDown,
  ChevronUp,
  FileText,
  Landmark,
  MessageSquare,
  PhoneCall,
  Scale,
  Search,
  Send,
  Shield,
  Sparkles,
  Users,
} from "lucide-react";
import { FlowSummary, LanguageCode, LawArticle, PortalId } from "../types";
import {
  FIVE_WRITS,
  JUDICIARY_HIERARCHY,
  PORTALS,
  UI_I18N,
} from "../data/portalsAndI18n";
import { NAMASTE_GREETING } from "../data/indianStatesAndChecklists";
import { AshokaEmblem } from "./AshokaEmblem";
import { CitizenToolkit } from "./CitizenToolkit";

interface PortalWorkspaceProps {
  activePortal: PortalId;
  onSelectPortal: (portal: PortalId) => void;
  laws: LawArticle[];
  flows: FlowSummary[];
  loading: boolean;
  language: LanguageCode;
  citizenName: string;
  selectedStateCode: string;
  onSelectStateCode: (code: string) => void;
  checkedDocIds: string[];
  onToggleDocId: (id: string) => void;
  onResetPortalDocs: (ids: string[]) => void;
  onAskQuestion: (question: string, portal: PortalId) => void;
  onLaunchFlow: (flowId: string) => void;
  onOpenCaseSearch: (portal: PortalId) => void;
  onOpenDemoDrawer: () => void;
}

const PORTAL_ICON: Record<PortalId, React.ReactNode> = {
  cooperative: <Building2 className="w-4 h-4" />,
  constitution: <Landmark className="w-4 h-4" />,
  women: <Shield className="w-4 h-4" />,
  children: <Users className="w-4 h-4" />,
  civil: <Scale className="w-4 h-4" />,
};

export const PortalWorkspace: React.FC<PortalWorkspaceProps> = ({
  activePortal,
  onSelectPortal,
  laws,
  flows,
  loading,
  language,
  citizenName,
  selectedStateCode,
  onSelectStateCode,
  checkedDocIds,
  onToggleDocId,
  onResetPortalDocs,
  onAskQuestion,
  onLaunchFlow,
  onOpenCaseSearch,
  onOpenDemoDrawer,
}) => {
  const [expandedLawId, setExpandedLawId] = useState<string | null>(null);
  const [quickQuery, setQuickQuery] = useState<string>("");

  const portalMeta = PORTALS.find((p) => p.id === activePortal) || PORTALS[0];
  const portalLaws = laws.filter((l) => l.category === activePortal);
  const portalFlows = flows.filter((f) => portalMeta.recommendedFlows.includes(f.id));
  const t = UI_I18N[language];
  const greet = NAMASTE_GREETING[language];

  const handleHeroAsk = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = quickQuery.trim();
    if (!cleaned) return;
    setQuickQuery("");
    onAskQuestion(cleaned, activePortal);
  };

  return (
    <div className="space-y-8 animate-slide-up pb-12">
      {/* Calm, Spacious Welcome Hero — Namaste + Ashoka Emblem + Satyameva Jayate */}
      <section className="bg-white border border-slate-200 rounded-2xl px-6 py-8 sm:px-10 sm:py-10">
        <div className="max-w-3xl mx-auto text-center space-y-5">
          <div className="flex flex-col items-center gap-2">
            <AshokaEmblem size="md" tone="navy" showMotto={false} />
            <p className="text-xs font-medium tracking-wide text-amber-800">
              {greet.motto}
            </p>
          </div>

          <div className="space-y-2.5">
            <h1 className="text-3xl sm:text-4xl font-semibold text-slate-900 tracking-tight leading-tight">
              {greet.salutation}
              {citizenName && citizenName !== "Guest Citizen"
                ? `, ${citizenName}`
                : ""}
            </h1>
            <p className="text-base sm:text-lg text-slate-600 leading-relaxed max-w-2xl mx-auto">
              {greet.headline}
            </p>
          </div>

          {/* Single Focal Ask Bar */}
          <form
            onSubmit={handleHeroAsk}
            className="pt-2 max-w-2xl mx-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5"
          >
            <input
              type="text"
              value={quickQuery}
              onChange={(e) => setQuickQuery(e.target.value)}
              placeholder={t.askPlaceholder}
              className="flex-1 min-w-0 px-4 py-3.5 text-sm rounded-xl border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none transition-colors min-h-[48px]"
            />
            <button
              type="submit"
              className="inline-flex items-center justify-center gap-2 px-6 py-3.5 rounded-xl bg-[#0F172A] text-white text-sm font-semibold hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0 min-h-[48px]"
            >
              <Send className="w-4 h-4 text-amber-400" />
              <span>{t.askAiBtn}</span>
            </button>
          </form>

          <div className="flex flex-wrap items-center justify-center gap-3 pt-1">
            <button
              type="button"
              onClick={onOpenDemoDrawer}
              className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs font-semibold hover:bg-amber-100 transition-colors cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-600" />
              <span>Try One-Click Demo Scenarios (Hindi, Marathi, Punjabi, Bylaws Audit)</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-center gap-x-4 gap-y-1.5 text-xs text-slate-500 pt-1">
            <span>Free Legal Aid: <strong className="font-mono-tabular text-slate-800">15100</strong></span>
            <span aria-hidden="true">·</span>
            <span>Women: <strong className="font-mono-tabular text-slate-800">181</strong></span>
            <span aria-hidden="true">·</span>
            <span>Childline: <strong className="font-mono-tabular text-slate-800">1098</strong></span>
            <span aria-hidden="true">·</span>
            <span>Cybercrime: <strong className="font-mono-tabular text-slate-800">1930</strong></span>
          </div>
        </div>
      </section>

      {/* Clean Symmetrical 5-Portal Grid (Flush Alignment on Laptop & Mobile) */}
      <section aria-label="Five Legal and Civic Portals" className="space-y-4">
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <div>
            <h2 className="text-xl font-semibold text-slate-900">
              Choose a Legal Portal
            </h2>
            <p className="text-xs text-slate-500 mt-0.5">
              India&apos;s five civic, constitutional, traffic, police-rights &amp; cooperative helpdesks
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-slate-500">
            5 Portals · {laws.length} Statutes
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-5 gap-4">
          {PORTALS.map((portal) => {
            const isActive = portal.id === activePortal;
            const count = laws.filter((l) => l.category === portal.id).length;
            return (
              <button
                key={portal.id}
                type="button"
                onClick={() => {
                  onSelectPortal(portal.id);
                  setExpandedLawId(null);
                }}
                className={`w-full text-left p-5 rounded-2xl border transition-all duration-150 active:scale-[0.98] cursor-pointer flex flex-col justify-between gap-3 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-amber-600 ${
                  isActive
                    ? "bg-[#0F172A] text-white border-[#0F172A] shadow-sm"
                    : "bg-white text-slate-800 border-slate-200 hover:border-slate-300 hover:bg-slate-50/70"
                }`}
              >
                <div className="flex items-center justify-between">
                  <span className={isActive ? "text-amber-400" : "text-slate-600"}>
                    {PORTAL_ICON[portal.id]}
                  </span>
                  <span
                    className={`text-xs font-mono-tabular ${
                      isActive ? "text-amber-300" : "text-slate-400"
                    }`}
                  >
                    {count} laws
                  </span>
                </div>
                <div>
                  <div className="text-sm font-semibold leading-snug">
                    {portal.shortName}
                  </div>
                  <p
                    className={`text-xs mt-1.5 line-clamp-2 leading-relaxed ${
                      isActive ? "text-slate-300" : "text-slate-500"
                    }`}
                  >
                    {portal.subtitle}
                  </p>
                </div>
              </button>
            );
          })}
        </div>
      </section>

      {/* Active Portal Details — Airy Layout */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-start lg:justify-between gap-5">
          <div className="space-y-2.5 max-w-3xl">
            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500">
              <span className="font-semibold text-amber-700">Selected Portal</span>
              <span aria-hidden="true">·</span>
              <span>{portalLaws.length} Statutory Provisions</span>
              <span aria-hidden="true">·</span>
              <span>Republic of India</span>
            </div>
            <h2 className="text-2xl sm:text-3xl font-semibold text-slate-900 tracking-tight">
              {portalMeta.name}
            </h2>
            <p className="text-sm sm:text-base text-slate-600 leading-relaxed">
              {portalMeta.subtitle}
            </p>
            <p className="text-xs text-slate-500 pt-1">
              Key Legislation: {portalMeta.keyActs}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => onAskQuestion(portalMeta.quickQuestions[0], activePortal)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#0F172A] text-white text-sm font-medium hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <MessageSquare className="w-4 h-4 text-amber-400" />
              <span>{t.askAiBtn}</span>
            </button>
            <button
              type="button"
              onClick={() => onOpenCaseSearch(activePortal)}
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-white text-slate-800 border border-slate-200 text-sm font-medium hover:bg-slate-50 transition-colors cursor-pointer whitespace-nowrap min-h-[44px]"
            >
              <Search className="w-4 h-4 text-slate-500" />
              <span>Case Precedents</span>
            </button>
          </div>
        </div>

        {/* Dedicated Portal Helpline Banner */}
        {portalMeta.helplineBanner && (
          <div className="pt-5 border-t border-slate-200">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-800 mb-3.5">
              <PhoneCall className="w-3.5 h-3.5 text-amber-600" />
              <span>{portalMeta.helplineBanner.title}</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3.5">
              {portalMeta.helplineBanner.numbers.map((item) => (
                <div
                  key={item.label}
                  className="flex items-baseline justify-between gap-3 px-4 py-3 rounded-xl bg-slate-50 border border-slate-200/80"
                >
                  <div>
                    <div className="text-xs font-semibold text-slate-900">
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5">{item.note}</div>
                  </div>
                  <div className="text-base font-bold font-mono-tabular text-[#0F172A] shrink-0">
                    {item.number}
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Common Questions + Guided Draft Wizards */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        <section className="lg:col-span-7 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">
              Popular Questions
            </h3>
            <span className="text-xs text-slate-500">One tap to ask AI</span>
          </div>
          <div className="divide-y divide-slate-100">
            {portalMeta.quickQuestions.map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onAskQuestion(q, activePortal)}
                className="w-full py-3.5 flex items-center justify-between gap-4 text-left text-sm text-slate-700 hover:text-[#0F172A] group transition-colors cursor-pointer min-h-[48px]"
              >
                <span className="leading-relaxed">{q}</span>
                <ArrowRight className="w-4 h-4 text-slate-400 group-hover:text-amber-600 group-hover:translate-x-0.5 transition-all shrink-0" />
              </button>
            ))}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
          <div className="flex items-center justify-between mb-4">
            <h3 className="text-lg font-semibold text-slate-900">
              Guided Draft Wizards
            </h3>
            <span className="text-xs text-slate-500">Step-by-step</span>
          </div>
          <div className="space-y-3.5">
            {portalFlows.map((flow) => (
              <div
                key={flow.id}
                className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 flex flex-col gap-2.5"
              >
                <div className="flex items-start justify-between gap-2">
                  <div className="text-sm font-semibold text-slate-900 leading-snug">
                    {flow.short_title}
                  </div>
                  <span className="text-xs font-mono-tabular text-slate-500 shrink-0">
                    {flow.total_steps} steps
                  </span>
                </div>
                <p className="text-xs text-slate-600 leading-relaxed">
                  {flow.description}
                </p>
                <button
                  type="button"
                  onClick={() => onLaunchFlow(flow.id)}
                  className="self-start inline-flex items-center gap-1.5 text-xs font-semibold text-amber-700 hover:text-amber-800 pt-1 cursor-pointer min-h-[38px]"
                >
                  <FileText className="w-3.5 h-3.5" />
                  <span>{t.startFlowBtn}</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Interactive Citizen Toolkit: What to Bring Checklist · IST Deadline Calculator · State Co-op Act */}
      <CitizenToolkit
        activePortal={activePortal}
        selectedStateCode={selectedStateCode}
        onSelectStateCode={onSelectStateCode}
        checkedDocIds={checkedDocIds}
        onToggleDocId={onToggleDocId}
        onResetPortalDocs={onResetPortalDocs}
      />

      {/* Constitutional Special Section: Five Writs & Full Indian Judiciary Hierarchy */}
      {activePortal === "constitution" && (
        <div className="grid grid-cols-1 xl:grid-cols-12 gap-6">
          <section className="xl:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
            <div className="mb-4">
              <div className="text-xs text-amber-700 font-medium">
                Articles 32 &amp; 226 · Constitutional Remedies
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                The Five Constitutional Writs
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {FIVE_WRITS.map((w) => (
                <div key={w.name} className="py-3.5 first:pt-0 last:pb-0">
                  <div className="flex items-baseline justify-between gap-2">
                    <span className="text-sm font-semibold text-slate-900">
                      {w.name}
                    </span>
                    <span className="text-xs italic text-slate-500">
                      {w.latin}
                    </span>
                  </div>
                  <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                    {w.use}
                  </p>
                </div>
              ))}
            </div>
          </section>

          <section className="xl:col-span-6 bg-white border border-slate-200 rounded-2xl p-6 sm:p-7">
            <div className="mb-4">
              <div className="text-xs text-amber-700 font-medium">
                Single Integrated Court System · Parts V &amp; VI
              </div>
              <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
                Full Indian Judiciary Hierarchy
              </h3>
            </div>
            <div className="divide-y divide-slate-100">
              {JUDICIARY_HIERARCHY.map((tier) => (
                <div
                  key={tier.tier}
                  className="py-3.5 first:pt-0 last:pb-0 flex items-start gap-3"
                >
                  <span className="text-xs font-mono-tabular font-semibold text-amber-700 pt-0.5 shrink-0">
                    {tier.tier}
                  </span>
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-baseline gap-x-2">
                      <span className="text-sm font-semibold text-slate-900">
                        {tier.court}
                      </span>
                      <span className="text-xs text-slate-400">
                        · {tier.location}
                      </span>
                    </div>
                    <p className="text-xs text-slate-600 mt-1 leading-relaxed">
                      {tier.jurisdiction}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </section>
        </div>
      )}

      {/* Statutory Reference Articles Accordion */}
      <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-8">
        <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
          <div>
            <h3 className="text-lg font-semibold text-slate-900">
              Verified Statutes &amp; Legal Provisions
            </h3>
            <p className="text-xs text-slate-500 mt-1">
              Tap any law below to read simple citizen rules, remedies, or launch a guided procedure.
            </p>
          </div>
          <span className="text-xs font-mono-tabular text-emerald-700 font-medium">
            {portalLaws.length} Provisions
          </span>
        </div>

        {loading ? (
          <div className="space-y-3.5">
            {[1, 2, 3].map((i) => (
              <div
                key={i}
                className="h-16 rounded-xl bg-slate-100 animate-skeleton"
              />
            ))}
          </div>
        ) : (
          <div className="divide-y divide-slate-200">
            {portalLaws.map((law) => {
              const isOpen = expandedLawId === law.id;
              return (
                <div key={law.id} className="py-5 first:pt-2 last:pb-1">
                  <button
                    type="button"
                    onClick={() => setExpandedLawId(isOpen ? null : law.id)}
                    className="w-full flex items-start justify-between gap-4 text-left cursor-pointer group"
                    aria-expanded={isOpen}
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500 mb-1">
                        <span className="font-medium text-emerald-700">
                          {law.statute}
                        </span>
                        <span className="mx-1.5" aria-hidden="true">
                          ·
                        </span>
                        <span className="font-mono-tabular">{law.section}</span>
                      </div>
                      <div className="text-base font-semibold text-slate-900 group-hover:text-amber-700 transition-colors">
                        {law.title}
                      </div>
                      <p className="text-sm text-slate-600 mt-1.5 leading-relaxed">
                        {law.summary}
                      </p>
                    </div>
                    <span className="mt-1 p-2 text-slate-400 group-hover:text-slate-700 shrink-0">
                      {isOpen ? (
                        <ChevronUp className="w-4 h-4" />
                      ) : (
                        <ChevronDown className="w-4 h-4" />
                      )}
                    </span>
                  </button>

                  {isOpen && (
                    <div className="mt-4 pt-4 border-t border-slate-100 space-y-4 animate-slide-up">
                      <div>
                        <div className="text-xs font-semibold text-slate-700 mb-2">
                          Key Citizen Rights &amp; Rules
                        </div>
                        <ul className="space-y-2 text-sm text-slate-700 list-disc pl-5">
                          {law.key_points.map((pt, idx) => (
                            <li key={idx} className="leading-relaxed">
                              {pt}
                            </li>
                          ))}
                        </ul>
                      </div>

                      <div className="p-4 rounded-xl bg-slate-50 border border-slate-200/80 text-sm text-slate-700 leading-relaxed">
                        <span className="font-semibold text-slate-900">
                          Actionable Remedy:{" "}
                        </span>
                        {law.remedy}
                        {law.helpline && (
                          <span className="block text-xs font-mono-tabular text-amber-800 mt-1.5 font-medium">
                            Helpline: {law.helpline}
                          </span>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center gap-3">
                        <button
                          type="button"
                          onClick={() =>
                            onAskQuestion(
                              `Explain ${law.title} (${law.section}) in detail and tell me my exact steps`,
                              law.category
                            )
                          }
                          className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#0F172A] text-white text-xs font-medium hover:bg-slate-800 transition-colors cursor-pointer min-h-[42px]"
                        >
                          <MessageSquare className="w-3.5 h-3.5 text-amber-400" />
                          <span>Ask AI About This Law</span>
                        </button>
                        {law.related_flow_id && (
                          <button
                            type="button"
                            onClick={() => onLaunchFlow(law.related_flow_id!)}
                            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-lg border border-amber-300 bg-amber-50 text-amber-900 text-xs font-medium hover:bg-amber-100 transition-colors cursor-pointer min-h-[42px]"
                          >
                            <FileText className="w-3.5 h-3.5" />
                            <span>Launch Guided Procedure</span>
                          </button>
                        )}
                      </div>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        )}
      </section>
    </div>
  );
};
