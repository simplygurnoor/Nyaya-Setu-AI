import { LanguageCode, PortalId } from "../types";

export interface StateCoopAct {
  code: string;
  state: string;
  actName: string;
  registrarTitle: string;
  disputeSection: string;
}

export const STATE_COOP_ACTS: StateCoopAct[] = [
  {
    code: "MULTI",
    state: "Multi-State / Central (All India)",
    actName: "Multi-State Co-operative Societies Act, 2002 (Amended 2023)",
    registrarTitle: "Central Registrar of Co-operative Societies (CRCS), New Delhi",
    disputeSection: "Section 84 (Reference of Disputes) & Section 85A (Ombudsman)",
  },
  {
    code: "MH",
    state: "Maharashtra",
    actName: "Maharashtra Co-operative Societies Act, 1960",
    registrarTitle: "Deputy / Assistant Registrar of Co-operative Societies (Maharashtra)",
    disputeSection: "Section 91 (Co-operative Court Disputes) & Section 83 (Inquiry)",
  },
  {
    code: "PB",
    state: "Punjab",
    actName: "Punjab Co-operative Societies Act, 1961",
    registrarTitle: "Assistant / Deputy Registrar of Co-operative Societies (Punjab)",
    disputeSection: "Section 55 (Disputes Arbitration) & Section 50 (Inquiry)",
  },
  {
    code: "GJ",
    state: "Gujarat",
    actName: "Gujarat Co-operative Societies Act, 1961",
    registrarTitle: "District Registrar of Co-operative Societies (Gujarat)",
    disputeSection: "Section 96 (Board of Nominees Disputes) & Section 86 (Inquiry)",
  },
  {
    code: "UP",
    state: "Uttar Pradesh",
    actName: "Uttar Pradesh Co-operative Societies Act, 1965",
    registrarTitle: "Assistant Commissioner & Assistant Registrar (Co-operative), UP",
    disputeSection: "Section 70 (Settlement of Disputes) & Section 65 (Inquiry)",
  },
  {
    code: "KA",
    state: "Karnataka",
    actName: "Karnataka Co-operative Societies Act, 1959",
    registrarTitle: "Deputy / Assistant Registrar of Co-operative Societies (Karnataka)",
    disputeSection: "Section 70 (Disputes) & Section 64 (Statutory Inquiry)",
  },
  {
    code: "TN",
    state: "Tamil Nadu",
    actName: "Tamil Nadu Co-operative Societies Act, 1983",
    registrarTitle: "Deputy Registrar of Co-operative Societies (Tamil Nadu)",
    disputeSection: "Section 90 (Disputes) & Section 81 (Statutory Inquiry)",
  },
  {
    code: "KL",
    state: "Kerala",
    actName: "Kerala Co-operative Societies Act, 1969",
    registrarTitle: "Joint / Assistant Registrar of Co-operative Societies (Kerala)",
    disputeSection: "Section 69 (Co-operative Arbitration Court) & Section 65 (Inquiry)",
  },
  {
    code: "RJ",
    state: "Rajasthan",
    actName: "Rajasthan Co-operative Societies Act, 2001",
    registrarTitle: "Deputy / Assistant Registrar of Co-operative Societies (Rajasthan)",
    disputeSection: "Section 58 (Disputes) & Section 55 (Inquiry)",
  },
  {
    code: "MP",
    state: "Madhya Pradesh",
    actName: "Madhya Pradesh Co-operative Societies Act, 1960",
    registrarTitle: "Deputy / Assistant Commissioner of Co-operation (MP)",
    disputeSection: "Section 64 (Disputes) & Section 59 (Inquiry)",
  },
  {
    code: "WB",
    state: "West Bengal",
    actName: "West Bengal Co-operative Societies Act, 2006",
    registrarTitle: "Assistant Registrar of Co-operative Societies (ARCS), West Bengal",
    disputeSection: "Section 102 (Disputes) & Section 100 (Inquiry)",
  },
  {
    code: "HR",
    state: "Haryana",
    actName: "Haryana Co-operative Societies Act, 1984",
    registrarTitle: "Assistant Registrar of Co-operative Societies (Haryana)",
    disputeSection: "Section 102 (Arbitration Disputes) & Section 98 (Inquiry)",
  },
  {
    code: "BR",
    state: "Bihar",
    actName: "Bihar Co-operative Societies Act, 1935",
    registrarTitle: "District Co-operative Officer / Assistant Registrar (Bihar)",
    disputeSection: "Section 48 (Disputes before Registrar)",
  },
  {
    code: "AP",
    state: "Andhra Pradesh",
    actName: "Andhra Pradesh Co-operative Societies Act, 1964",
    registrarTitle: "Divisional Co-operative Officer / Registrar (AP)",
    disputeSection: "Section 61 (Disputes) & Section 51 (Inquiry)",
  },
  {
    code: "TS",
    state: "Telangana",
    actName: "Telangana Co-operative Societies Act, 1964",
    registrarTitle: "District Co-operative Officer / Deputy Registrar (Telangana)",
    disputeSection: "Section 61 (Disputes) & Section 51 (Inquiry)",
  },
  {
    code: "DL",
    state: "Delhi (NCT)",
    actName: "Delhi Co-operative Societies Act, 2003",
    registrarTitle: "Registrar of Co-operative Societies (RCS), New Delhi",
    disputeSection: "Section 70 (Arbitration Disputes) & Section 61 (Inspection)",
  },
];

export interface DocumentChecklistItem {
  id: string;
  label: string;
  note: string;
}

export const PORTAL_DOCUMENT_CHECKLISTS: Record<
  PortalId,
  { title: string; office: string; items: DocumentChecklistItem[] }
> = {
  cooperative: {
    title: "Cooperative Registrar & Election Office Visit Checklist",
    office: "Assistant / Deputy Registrar of Cooperative Societies or Returning Officer",
    items: [
      { id: "coop-doc-1", label: "Membership Passbook / Share Certificate Copy", note: "Establishes active member number & date of admission" },
      { id: "coop-doc-2", label: "Aadhaar Card / Government Photo ID", note: "Mandatory for identity verification & election objection" },
      { id: "coop-doc-3", label: "Latest Milk-Pouring / Loan Repayment / Fee Receipts", note: "Proves active member status and non-defaulter record" },
      { id: "coop-doc-4", label: "Copy of Disputed Notice / AGM Agenda / Voter List", note: "Highlight the omission or irregular clause" },
      { id: "coop-doc-5", label: "Two Signed Copies of Written Grievance / Objection", note: "Keep 1 stamped & dated acknowledgement copy for yourself" },
      { id: "coop-doc-6", label: "Registered Post AD / Speed Post Receipt (if mailed)", note: "Legal proof of delivery to Board & Registrar" },
    ],
  },
  constitution: {
    title: "RTI / Free Legal Aid (DLSA 15100) / Court Filing Checklist",
    office: "District Legal Services Authority (DLSA) Front Office or PIO Office",
    items: [
      { id: "const-doc-1", label: "Government Photo ID (Aadhaar / Voter ID)", note: "Proves Indian citizenship for RTI Section 3 & DLSA intake" },
      { id: "const-doc-2", label: "Eligibility Document for Free Legal Aid (if applicable)", note: "Women, Children, SC/ST, Disability, BPL, or State Income Certificate" },
      { id: "const-doc-3", label: "₹10 Indian Postal Order (IPO) or BPL Card Copy (for RTI)", note: "BPL citizens are 100% fee-exempt under Section 7(5)" },
      { id: "const-doc-4", label: "Chronological 1-Page Summary of Facts & Dates", note: "Helps DLSA advocate or Magistrate understand your issue quickly" },
      { id: "const-doc-5", label: "Copies of Earlier Representations / Government Orders", note: "Attach all official replies or unanswered letters" },
    ],
  },
  women: {
    title: "Protection Officer / POSH ICC / Mahila Thana Checklist",
    office: "District Protection Officer, One Stop Centre (Sakhi), ICC/LCC or DLSA",
    items: [
      { id: "women-doc-1", label: "Photo ID & Emergency Contact Details", note: "Keep a backup copy with a trusted family member or friend" },
      { id: "women-doc-2", label: "Written Chronological Complaint (2 Signed Copies)", note: "List dates, locations, witnesses, and exact reliefs requested" },
      { id: "women-doc-3", label: "Evidence Backup (Screenshots, Messages, Emails, Call Logs)", note: "Save originals safely in cloud/email and bring printed copies" },
      { id: "women-doc-4", label: "Medical / Injury Prescriptions or Hospital MLC Report (if any)", note: "Crucial supporting evidence under PWDVA 2005" },
      { id: "women-doc-5", label: "Marriage Proof / Employment ID / Salary Slip (as relevant)", note: "Supports shared household, maintenance (144 BNSS), or POSH filing" },
    ],
  },
  children: {
    title: "Child Welfare Committee (CWC) / RTE / Police Reporting Checklist",
    office: "District Child Welfare Committee (CWC), Childline 1098, or DEO",
    items: [
      { id: "child-doc-1", label: "Child's Age / Birth Proof (if available — NOT mandatory for rescue)", note: "Emergency rescue, CWC care & RTE admission cannot be refused for missing documents" },
      { id: "child-doc-2", label: "Exact Location, School/Employer Details & Incident Dates", note: "Helps CWC / SJPU / Labour Officer act immediately" },
      { id: "child-doc-3", label: "Written Complaint / RTE Refusal Proof (if school dispute)", note: "Keep copy of school application form or fee demand slip" },
      { id: "child-doc-4", label: "Guardian / Reporter Contact Number", note: "Identity of child is strictly confidential under POCSO Section 23" },
    ],
  },
  civil: {
    title: "Consumer Commission (e-Daakhil) & Civil Notice Checklist",
    office: "District Consumer Commission / e-Daakhil Portal / Labour Commissioner",
    items: [
      { id: "civil-doc-1", label: "Original Tax Invoice / Payment Receipt / UPI Reference", note: "Proof of purchase and consideration paid" },
      { id: "civil-doc-2", label: "Warranty Card / Rent Agreement / Appointment Letter", note: "Establishes contractual terms and liability" },
      { id: "civil-doc-3", label: "Photos / Video of Defect or Service Failure", note: "Clear timestamped visual evidence" },
      { id: "civil-doc-4", label: "Prior Customer Care Tickets / Emails / Chat Transcripts", note: "Shows company failed to resolve despite complaint" },
      { id: "civil-doc-5", label: "15-Day Legal Notice + Registered Post AD / Email Proof", note: "Strong pre-litigation foundation before filing on e-Daakhil" },
    ],
  },
};

export const SPEECH_LANG_MAP: Record<LanguageCode, string> = {
  en: "en-IN",
  hi: "hi-IN",
  pa: "pa-IN",
  mr: "mr-IN",
  ta: "ta-IN",
  te: "te-IN",
  bn: "bn-IN",
  gu: "gu-IN",
};

export const NAMASTE_GREETING: Record<LanguageCode, { salutation: string; motto: string; headline: string }> = {
  en: { salutation: "Namaste", motto: "सत्यमेव जयते · Satyameva Jayate", headline: "Your Bridge to Indian Law & Cooperative Rights" },
  hi: { salutation: "नमस्ते", motto: "सत्यमेव जयते · Truth Alone Triumphs", headline: "भारतीय कानून और सहकारी अधिकारों का सरल मंच" },
  pa: { salutation: "ਸਤ ਸ੍ਰੀ ਅਕਾਲ · Namaste", motto: "सत्यमेव जयते · Satyameva Jayate", headline: "ਭਾਰਤੀ ਕਾਨੂੰਨ ਅਤੇ ਸਹਿਕਾਰੀ ਅਧਿਕਾਰਾਂ ਲਈ ਸਹਾਇਤਾ" },
  mr: { salutation: "नमस्कार", motto: "सत्यमेव जयते · Satyameva Jayate", headline: "भारतीय कायदा आणि सहकारी हक्कांचा विश्वासार्ह सेतू" },
  ta: { salutation: "வணக்கம் · Namaste", motto: "सत्यमेव जयते · Satyameva Jayate", headline: "இந்திய சட்டம் மற்றும் கூட்டுறவு உரிமைகளுக்கான வழிகாட்டி" },
  te: { salutation: "నమస్కారం · Namaste", motto: "सत्यमेव जयते · Satyameva Jayate", headline: "భారత చట్టాలు మరియు సహకార హక్కుల సహాయ కేంద్రం" },
  bn: { salutation: "নমস্কার · Namaste", motto: "सत्यमेव जयते · Satyameva Jayate", headline: "ভারতীয় আইন ও সমবায় অধিকারের সহজ সহায়তা" },
  gu: { salutation: "નમસ્તે", motto: "सत्यमेव जयते · Satyameva Jayate", headline: "ભારતીય કાયદા અને સહકારી અધિકારોનો સરળ સેતુ" },
};
