import React, { useMemo, useState } from "react";
import {
  Calendar,
  CheckSquare,
  ClipboardCheck,
  MapPin,
  RotateCcw,
  Square,
} from "lucide-react";
import { PortalId } from "../types";
import {
  PORTAL_DOCUMENT_CHECKLISTS,
  STATE_COOP_ACTS,
} from "../data/indianStatesAndChecklists";

interface CitizenToolkitProps {
  activePortal: PortalId;
  selectedStateCode: string;
  onSelectStateCode: (code: string) => void;
  checkedDocIds: string[];
  onToggleDocId: (id: string) => void;
  onResetPortalDocs: (ids: string[]) => void;
}

type DeadlineKind =
  | "rti_normal"
  | "rti_life"
  | "legal_notice"
  | "posh_filing"
  | "consumer_case"
  | "coop_agm";

const DEADLINE_OPTIONS: Array<{
  id: DeadlineKind;
  label: string;
  datePrompt: string;
  statute: string;
  compute: (baseDate: Date) => {
    primaryLabel: string;
    primaryDate: Date;
    secondaryLabel?: string;
    secondaryDate?: Date;
    guidance: string;
  };
}> = [
  {
    id: "rti_normal",
    label: "RTI Section 6(1) Reply (30 Days)",
    datePrompt: "Date PIO received your RTI application",
    statute: "RTI Act, 2005 — Sections 7(1) & 19(1)",
    compute: (base) => {
      const replyDue = new Date(base.getTime() + 30 * 86400000);
      const firstAppealDue = new Date(replyDue.getTime() + 30 * 86400000);
      return {
        primaryLabel: "Mandatory PIO Reply Deadline (30 Days)",
        primaryDate: replyDue,
        secondaryLabel: "First Appeal Window Closes (Sec. 19(1))",
        secondaryDate: firstAppealDue,
        guidance: "If no reply arrives by the 30th day, file a zero-fee First Appeal with the First Appellate Authority.",
      };
    },
  },
  {
    id: "rti_life",
    label: "RTI Life & Liberty Urgent (48 Hours)",
    datePrompt: "Date urgent RTI was submitted",
    statute: "RTI Act, 2005 — Proviso to Section 7(1)",
    compute: (base) => {
      const replyDue = new Date(base.getTime() + 2 * 86400000);
      return {
        primaryLabel: "Urgent PIO Reply Deadline (48 Hours)",
        primaryDate: replyDue,
        guidance: "Applies when the requested information directly concerns the life or personal liberty of a person.",
      };
    },
  },
  {
    id: "legal_notice",
    label: "15-Day Pre-Litigation Legal Notice",
    datePrompt: "Date Legal Notice was delivered / emailed",
    statute: "Consumer Protection Act, 2019 & Civil Practice",
    compute: (base) => {
      const due = new Date(base.getTime() + 15 * 86400000);
      return {
        primaryLabel: "Notice Compliance Deadline (15 Days)",
        primaryDate: due,
        guidance: "If the opposite party fails to refund or respond by this date, proceed to e-Daakhil (edaakhil.nic.in) or Civil Court.",
      };
    },
  },
  {
    id: "posh_filing",
    label: "POSH Workplace Complaint (3 Months)",
    datePrompt: "Date of last harassment incident",
    statute: "POSH Act, 2013 — Section 9(1) & Section 11(4)",
    compute: (base) => {
      const standardDue = new Date(base);
      standardDue.setMonth(standardDue.getMonth() + 3);
      const extendedDue = new Date(base);
      extendedDue.setMonth(extendedDue.getMonth() + 6);
      return {
        primaryLabel: "Standard ICC / LCC Filing Deadline (3 Months)",
        primaryDate: standardDue,
        secondaryLabel: "Maximum Extended Limit (With Written Reasons)",
        secondaryDate: extendedDue,
        guidance: "Once filed, the Internal/Local Complaints Committee must complete its inquiry within 90 days.",
      };
    },
  },
  {
    id: "consumer_case",
    label: "Consumer Commission Filing (2 Years)",
    datePrompt: "Date defect or service deficiency arose",
    statute: "Consumer Protection Act, 2019 — Section 69",
    compute: (base) => {
      const due = new Date(base);
      due.setFullYear(due.getFullYear() + 2);
      return {
        primaryLabel: "Statutory Filing Limitation (2 Years)",
        primaryDate: due,
        guidance: "File online via e-Daakhil before this date (zero court fee for claims up to ₹5 lakh).",
      };
    },
  },
  {
    id: "coop_agm",
    label: "Cooperative Annual General Meeting (AGM)",
    datePrompt: "Financial Year Closing Date (usually 31 March)",
    statute: "MSCS Act Sec. 39 & State Cooperative Acts",
    compute: (base) => {
      const due = new Date(base);
      due.setMonth(due.getMonth() + 6);
      return {
        primaryLabel: "Statutory AGM Deadline (Within 6 Months)",
        primaryDate: due,
        guidance: "If the Managing Committee fails to hold the AGM within 6 months of FY end, members can petition the Registrar.",
      };
    },
  },
];

function getTodayIstInputDate(): string {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: "Asia/Kolkata",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(new Date());
  return parts; // YYYY-MM-DD
}

function formatIstDate(d: Date): string {
  return new Intl.DateTimeFormat("en-GB", {
    timeZone: "Asia/Kolkata",
    day: "2-digit",
    month: "short",
    year: "numeric",
  }).format(d);
}

export const CitizenToolkit: React.FC<CitizenToolkitProps> = ({
  activePortal,
  selectedStateCode,
  onSelectStateCode,
  checkedDocIds,
  onToggleDocId,
  onResetPortalDocs,
}) => {
  const [activeTab, setActiveTab] = useState<"checklist" | "deadlines" | "state">(
    activePortal === "cooperative" ? "state" : "checklist"
  );
  const [deadlineKind, setDeadlineKind] = useState<DeadlineKind>("rti_normal");
  const [baseDateStr, setBaseDateStr] = useState<string>(() => getTodayIstInputDate());

  const checklist = PORTAL_DOCUMENT_CHECKLISTS[activePortal];
  const checkedCount = checklist.items.filter((i) => checkedDocIds.includes(i.id)).length;
  const selectedAct =
    STATE_COOP_ACTS.find((s) => s.code === selectedStateCode) || STATE_COOP_ACTS[0];

  const deadlineCalc = useMemo(() => {
    const rule = DEADLINE_OPTIONS.find((d) => d.id === deadlineKind) || DEADLINE_OPTIONS[0];
    const parsed = baseDateStr ? new Date(`${baseDateStr}T12:00:00+05:30`) : new Date();
    const safeDate = Number.isNaN(parsed.getTime()) ? new Date() : parsed;
    const result = rule.compute(safeDate);
    const todayMid = new Date(`${getTodayIstInputDate()}T12:00:00+05:30`);
    const daysLeft = Math.round((result.primaryDate.getTime() - todayMid.getTime()) / 86400000);
    return { rule, result, daysLeft };
  }, [deadlineKind, baseDateStr]);

  return (
    <section className="bg-white border border-slate-200 rounded-2xl p-6 sm:p-7 space-y-5">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="text-xs font-medium text-amber-700">
            Everyday Citizen Utilities · Real-Time IST
          </div>
          <h3 className="text-lg font-semibold text-slate-900 mt-0.5">
            Legal Readiness Toolkit
          </h3>
        </div>

        {/* Clean Segmented Tabs */}
        <div className="flex items-center gap-1 p-1 bg-slate-100 rounded-lg self-start overflow-x-auto no-scrollbar max-w-full">
          <button
            type="button"
            onClick={() => setActiveTab("checklist")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
              activeTab === "checklist"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <ClipboardCheck className="w-3.5 h-3.5" />
            <span>What to Bring ({checkedCount}/{checklist.items.length})</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("deadlines")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
              activeTab === "deadlines"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <Calendar className="w-3.5 h-3.5" />
            <span>Deadline Calculator</span>
          </button>

          <button
            type="button"
            onClick={() => setActiveTab("state")}
            className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer min-h-[36px] ${
              activeTab === "state"
                ? "bg-white text-slate-900 shadow-xs"
                : "text-slate-600 hover:text-slate-900"
            }`}
          >
            <MapPin className="w-3.5 h-3.5" />
            <span>State Co-op Act</span>
          </button>
        </div>
      </div>

      {/* TAB 1: Interactive "What to Bring" Document Checklist */}
      {activeTab === "checklist" && (
        <div className="space-y-4 animate-slide-up">
          <div className="flex flex-wrap items-center justify-between gap-2 pb-3 border-b border-slate-100">
            <div>
              <div className="text-sm font-semibold text-slate-900">
                {checklist.title}
              </div>
              <div className="text-xs text-slate-500 mt-0.5">
                Where to visit: {checklist.office}
              </div>
            </div>
            {checkedCount > 0 && (
              <button
                type="button"
                onClick={() =>
                  onResetPortalDocs(checklist.items.map((i) => i.id))
                }
                className="inline-flex items-center gap-1 text-xs text-slate-500 hover:text-slate-900 cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Reset checks</span>
              </button>
            )}
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {checklist.items.map((item) => {
              const checked = checkedDocIds.includes(item.id);
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => onToggleDocId(item.id)}
                  className={`text-left p-3.5 rounded-xl border transition-colors flex items-start gap-3 cursor-pointer min-h-[48px] ${
                    checked
                      ? "bg-emerald-50/70 border-emerald-200 text-slate-900"
                      : "bg-slate-50/70 border-slate-200/80 hover:bg-white text-slate-800"
                  }`}
                >
                  {checked ? (
                    <CheckSquare className="w-4 h-4 text-emerald-700 mt-0.5 shrink-0" />
                  ) : (
                    <Square className="w-4 h-4 text-slate-400 mt-0.5 shrink-0" />
                  )}
                  <div className="min-w-0">
                    <div
                      className={`text-sm font-medium leading-snug ${
                        checked ? "line-through text-slate-500" : "text-slate-900"
                      }`}
                    >
                      {item.label}
                    </div>
                    <div className="text-xs text-slate-500 mt-0.5 leading-relaxed">
                      {item.note}
                    </div>
                  </div>
                </button>
              );
            })}
          </div>
        </div>
      )}

      {/* TAB 2: IST Legal Deadline Calculator */}
      {activeTab === "deadlines" && (
        <div className="space-y-5 animate-slide-up">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label
                htmlFor="deadline-procedure"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Legal Procedure / Statutory Rule
              </label>
              <select
                id="deadline-procedure"
                value={deadlineKind}
                onChange={(e) => setDeadlineKind(e.target.value as DeadlineKind)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none min-h-[44px]"
              >
                {DEADLINE_OPTIONS.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label
                htmlFor="deadline-start-date"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                {deadlineCalc.rule.datePrompt}
              </label>
              <input
                id="deadline-start-date"
                type="date"
                value={baseDateStr}
                onChange={(e) => setBaseDateStr(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm font-mono-tabular rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none min-h-[44px]"
              />
            </div>
          </div>

          <div className="p-4 sm:p-5 rounded-xl bg-slate-50 border border-slate-200 space-y-3">
            <div className="flex flex-wrap items-baseline justify-between gap-2">
              <div>
                <div className="text-xs text-slate-500">
                  {deadlineCalc.result.primaryLabel}
                </div>
                <div className="text-xl font-bold font-mono-tabular text-[#0F172A] mt-0.5">
                  {formatIstDate(deadlineCalc.result.primaryDate)} (IST)
                </div>
              </div>
              <div
                className={`text-xs font-mono-tabular font-semibold ${
                  deadlineCalc.daysLeft < 0
                    ? "text-red-700"
                    : deadlineCalc.daysLeft <= 7
                    ? "text-amber-700"
                    : "text-emerald-700"
                }`}
              >
                {deadlineCalc.daysLeft > 0
                  ? `${deadlineCalc.daysLeft} days remaining`
                  : deadlineCalc.daysLeft === 0
                  ? "Due today (IST)"
                  : `${Math.abs(deadlineCalc.daysLeft)} days elapsed`}
              </div>
            </div>

            {deadlineCalc.result.secondaryLabel && deadlineCalc.result.secondaryDate && (
              <div className="text-xs text-slate-700 pt-2 border-t border-slate-200/80 flex flex-wrap items-center justify-between gap-2">
                <span>{deadlineCalc.result.secondaryLabel}</span>
                <span className="font-mono-tabular font-semibold text-slate-900">
                  {formatIstDate(deadlineCalc.result.secondaryDate)} (IST)
                </span>
              </div>
            )}

            <p className="text-xs text-slate-600 leading-relaxed pt-1">
              <span className="font-semibold text-slate-800">
                {deadlineCalc.rule.statute}:{" "}
              </span>
              {deadlineCalc.result.guidance}
            </p>
          </div>
        </div>
      )}

      {/* TAB 3: State-Specific Cooperative Act Selector */}
      {activeTab === "state" && (
        <div className="space-y-4 animate-slide-up">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-end">
            <div className="md:col-span-5">
              <label
                htmlFor="state-coop-select"
                className="block text-xs font-semibold text-slate-700 mb-1.5"
              >
                Your State / Cooperative Jurisdiction
              </label>
              <select
                id="state-coop-select"
                value={selectedStateCode}
                onChange={(e) => onSelectStateCode(e.target.value)}
                className="w-full px-3.5 py-2.5 text-sm rounded-lg border border-slate-300 bg-slate-50 focus:bg-white focus:border-[#0F172A] focus:outline-none min-h-[44px]"
              >
                {STATE_COOP_ACTS.map((st) => (
                  <option key={st.code} value={st.code}>
                    {st.state}
                  </option>
                ))}
              </select>
            </div>

            <div className="md:col-span-7 p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-1">
              <div className="text-xs text-emerald-700 font-semibold">
                Auto-Applied to Your Cooperative Drafts
              </div>
              <div className="text-sm font-semibold text-slate-900">
                {selectedAct.actName}
              </div>
              <div className="text-xs text-slate-600">
                Authority: {selectedAct.registrarTitle}
              </div>
              <div className="text-xs font-mono-tabular text-slate-500">
                Statutory Remedy: {selectedAct.disputeSection}
              </div>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
