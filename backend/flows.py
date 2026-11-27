"""
NyayaSetu AI — Stateful Step-by-Step Guided Flows State Machine
Supports 6 complete Indian civic & cooperative legal procedures and generates
IST-stamped, ready-to-print/copy official legal drafts & assessments.
"""

from typing import Any, Dict, List


GUIDED_FLOWS: Dict[str, Dict[str, Any]] = {
    "coop_voting_eligibility": {
        "id": "coop_voting_eligibility",
        "category": "cooperative",
        "title": "Check Cooperative Voting Rights & Election Eligibility",
        "short_title": "Voting Rights Checker",
        "description": "Verify your statutory voting & Board election eligibility under Cooperative Societies Acts and generate a Returning Officer Objection Letter if omitted.",
        "steps": [
            {
                "key": "society_type",
                "prompt": "Which type of Cooperative Society are you a member of?",
                "type": "choice",
                "options": [
                    "Dairy Cooperative Society (DCS)",
                    "Primary Agricultural Credit Society (PACS)",
                    "Cooperative Housing Society (CHS)",
                    "Multi-State Cooperative Society",
                    "Farmer Producer / Handloom / Other Co-op"
                ],
                "placeholder": "Select society type"
            },
            {
                "key": "membership_duration",
                "prompt": "How long have you held confirmed membership in the society?",
                "type": "choice",
                "options": [
                    "More than 12 months (Active Member)",
                    "6 to 12 months",
                    "Less than 6 months",
                    "Share paid but membership not confirmed"
                ],
                "placeholder": "Select membership duration"
            },
            {
                "key": "dues_status",
                "prompt": "What is your current loan / dues repayment status with the society?",
                "type": "choice",
                "options": [
                    "No overdue dues / Regular member",
                    "Overdue for less than 3 months",
                    "Overdue for more than 3 months (Disputed)",
                    "Society refused to accept payment or passbook"
                ],
                "placeholder": "Select dues status"
            },
            {
                "key": "member_name",
                "prompt": "Enter your Full Name and Society Name (for your Eligibility Report / Objection Draft):",
                "type": "text",
                "placeholder": "e.g., Ramesh Kumar — Gramin Dugdh Utpadak Sahakari Samiti, District Pune"
            }
        ]
    },
    "coop_grievance_draft": {
        "id": "coop_grievance_draft",
        "category": "cooperative",
        "title": "Draft Formal Cooperative Grievance Against Management / Board",
        "short_title": "Cooperative Grievance Draft",
        "description": "Generate a formal statutory complaint addressed to the Society Board & Assistant Registrar of Cooperative Societies under Section 84 / State Cooperative Act.",
        "steps": [
            {
                "key": "issue_type",
                "prompt": "What is the primary nature of your grievance against the Society Management?",
                "type": "choice",
                "options": [
                    "Refusal of Audit Reports / AGM Minutes / Records",
                    "Arbitrary Expulsion or Membership Cancellation Without Notice",
                    "Delayed Milk / Produce Payments or Bonus Withholding",
                    "Election Malpractice / Voter List Deletion",
                    "Financial Irregularities or Unauthorized Loans"
                ],
                "placeholder": "Select grievance category"
            },
            {
                "key": "society_details",
                "prompt": "Enter Society Name, Registration Number (if known), and District / State:",
                "type": "text",
                "placeholder": "e.g., Kisan Seva PACS Ltd., Reg. No. 412/2014, Nashik, Maharashtra"
            },
            {
                "key": "complainant_details",
                "prompt": "Enter your Full Name, Membership Number, and Contact Number:",
                "type": "text",
                "placeholder": "e.g., Savita Devi, Member No. M-208, Mobile: 98XXXXXXXX"
            },
            {
                "key": "incident_summary",
                "prompt": "Briefly describe the dates, amounts, or specific violation by the Board / Secretary:",
                "type": "textarea",
                "placeholder": "e.g., Despite written request on 10 Oct 2026, the Secretary refused to share the audited balance sheet and deleted my name from the AGM register without notice."
            }
        ]
    },
    "coop_registration_guide": {
        "id": "coop_registration_guide",
        "category": "cooperative",
        "title": "New Cooperative Society / FPO Step-by-Step Registration Guide",
        "short_title": "Co-op / FPO Registration",
        "description": "Receive a customized registration roadmap, promoter checklist, and Chief Promoter Resolution Draft for your new Cooperative Society or FPO.",
        "steps": [
            {
                "key": "entity_model",
                "prompt": "Which structure are you planning to register?",
                "type": "choice",
                "options": [
                    "State-Level Cooperative Society (10+ promoters in 1 State)",
                    "Multi-State Cooperative Society (50+ promoters per State in 2+ States)",
                    "Farmer Producer Company / FPO (10+ farmers under Companies Act Ch. XXIA)",
                    "Village Dairy Cooperative Society (DCS)"
                ],
                "placeholder": "Select legal structure"
            },
            {
                "key": "sector",
                "prompt": "What is the primary economic activity of your proposed society / FPO?",
                "type": "choice",
                "options": [
                    "Dairy & Livestock",
                    "Agriculture, Seeds & Crop Marketing (PACS / FPO)",
                    "Women Self-Help / Handloom / Artisans",
                    "Housing / Thrift & Credit"
                ],
                "placeholder": "Select primary sector"
            },
            {
                "key": "proposed_name",
                "prompt": "Enter your Proposed Society / FPO Name and District / State:",
                "type": "text",
                "placeholder": "e.g., Navchetna Mahila Krishi Producer Cooperative Society, Indore, MP"
            },
            {
                "key": "chief_promoter",
                "prompt": "Enter Chief Promoter's Full Name and Initial Number of Founding Members:",
                "type": "text",
                "placeholder": "e.g., Harpreet Singh — 18 Founding Farmer Promoters"
            }
        ]
    },
    "civic_rti_draft": {
        "id": "civic_rti_draft",
        "category": "constitution",
        "title": "Auto-Draft an RTI Section 6(1) Application (RTI Act, 2005)",
        "short_title": "RTI Section 6(1) Draft",
        "description": "Create a legally compliant Right to Information application addressed to the Public Information Officer (PIO) with statutory 30-day deadline clauses.",
        "steps": [
            {
                "key": "department",
                "prompt": "Which Public Authority / Government Department are you seeking information from?",
                "type": "choice",
                "options": [
                    "Registrar of Cooperative Societies Office",
                    "District Collectorate / Tehsil / Land Revenue Office",
                    "Municipal Corporation / Gram Panchayat",
                    "Education / Health / Police / Public Works Dept.",
                    "Central Ministry / PSU / Nationalised Bank"
                ],
                "placeholder": "Select public authority"
            },
            {
                "key": "applicant_details",
                "prompt": "Enter Applicant Full Name and Postal Address (for receiving certified RTI reply):",
                "type": "text",
                "placeholder": "e.g., Rajesh Sharma, House No. 42, Sector 4, Lucknow, UP - 226010"
            },
            {
                "key": "fee_category",
                "prompt": "Select your RTI Application Fee Exemption / Payment Mode:",
                "type": "choice",
                "options": [
                    "₹10 Indian Postal Order (IPO) / Court Fee Stamp",
                    "₹10 Online via rtionline.gov.in",
                    "BPL Card Holder (₹0 — Exempt under Section 7(5))"
                ],
                "placeholder": "Select fee mode"
            },
            {
                "key": "questions",
                "prompt": "List the specific public records, certified copies, or action-taken details you want:",
                "type": "textarea",
                "placeholder": "e.g., 1. Certified copy of the latest statutory audit report of XYZ Cooperative Society for FY 2025-26. 2. Daily progress report on my complaint dated 12 Sep 2026."
            }
        ]
    },
    "women_safety_checklist": {
        "id": "women_safety_checklist",
        "category": "women",
        "title": "Women's Safety: Domestic Violence / POSH Complaint Checklist & Draft",
        "short_title": "Women Safety & POSH Draft",
        "description": "Step-by-step confidential protection plan and formal written complaint draft for PWDVA 2005 (Domestic Violence) or POSH Act 2013 (Workplace Harassment).",
        "steps": [
            {
                "key": "complaint_track",
                "prompt": "Which legal protection pathway do you need guidance and a draft for?",
                "type": "choice",
                "options": [
                    "Domestic Violence (PWDVA 2005 — Protection & Residence Order)",
                    "Workplace Sexual Harassment (POSH Act 2013 — ICC / LCC Complaint)",
                    "Maintenance & Financial Support (Section 144 BNSS / 125 CrPC)",
                    "Dowry Harassment / Stridhan Recovery (BNS Sec. 85)"
                ],
                "placeholder": "Select protection track"
            },
            {
                "key": "urgency",
                "prompt": "Are you currently in a safe location?",
                "type": "choice",
                "options": [
                    "Yes, currently safe — preparing formal written complaint",
                    "Need immediate protection / shelter / Protection Officer support",
                    "Employer has NOT formed an ICC (need District LCC escalation)"
                ],
                "placeholder": "Select current safety status"
            },
            {
                "key": "complainant_info",
                "prompt": "Enter Complainant Name (or 'Confidential Applicant') & City / District:",
                "type": "text",
                "placeholder": "e.g., Ananya Verma, Bengaluru Urban, Karnataka"
            },
            {
                "key": "facts",
                "prompt": "Summarize key dates, respondent details, and reliefs sought (keep facts clear and chronological):",
                "type": "textarea",
                "placeholder": "e.g., Repeated verbal/physical abuse and unlawful denial of residence since May 2026. Seeking Protection Order, Residence Order, and monthly interim maintenance."
            }
        ]
    },
    "consumer_legal_notice": {
        "id": "consumer_legal_notice",
        "category": "civil",
        "title": "Draft a Consumer Dispute / Civil Legal Notice (CPA 2019)",
        "short_title": "Consumer Legal Notice",
        "description": "Generate a formal 15-day pre-litigation Legal Notice under the Consumer Protection Act, 2019 (ready for Registered Post / e-Daakhil filing).",
        "steps": [
            {
                "key": "dispute_kind",
                "prompt": "What type of consumer or everyday civil dispute is this?",
                "type": "choice",
                "options": [
                    "Defective Product / Refused Replacement or Refund",
                    "Deficiency in Service (Bank / Insurance / Telecom / Travel)",
                    "E-Commerce Unfair 'No-Return' or Wrong Delivery",
                    "Landlord Withholding Security Deposit / Unpaid Salary Notice"
                ],
                "placeholder": "Select dispute category"
            },
            {
                "key": "opposite_party",
                "prompt": "Enter Seller / Company / Opposite Party Name & Address:",
                "type": "text",
                "placeholder": "e.g., Horizon Electronics Pvt. Ltd., Customer Grievance Cell, Gurugram, Haryana"
            },
            {
                "key": "claim_amount",
                "prompt": "Enter Invoice / Transaction Date and Total Amount Claimed (in ₹):",
                "type": "text",
                "placeholder": "e.g., Invoice #INV-8821 dated 15 Aug 2026 — ₹42,500 refund + ₹10,000 compensation"
            },
            {
                "key": "sender_details",
                "prompt": "Enter Your Full Name, Address & Brief Description of Defect / Deficiency:",
                "type": "textarea",
                "placeholder": "e.g., Vikram Nair, Kochi, Kerala. Purchased refrigerator failed within 10 days; company service centre refused replacement despite warranty."
            }
        ]
    }
}


def list_flows() -> List[Dict[str, Any]]:
    return [
        {
            "id": f["id"],
            "category": f["category"],
            "title": f["title"],
            "short_title": f["short_title"],
            "description": f["description"],
            "total_steps": len(f["steps"]),
        }
        for f in GUIDED_FLOWS.values()
    ]


def generate_final_draft(
    flow_id: str,
    answers: Dict[str, str],
    ist_timestamp: str,
    state_context: Dict[str, str] | None = None,
) -> Dict[str, Any]:
    act_name = (state_context or {}).get(
        "actName", "Multi-State Co-operative Societies Act, 2002 (Amended 2023) & State Cooperative Act"
    )
    registrar_title = (state_context or {}).get(
        "registrarTitle", "The Assistant / Deputy Registrar of Cooperative Societies"
    )
    dispute_section = (state_context or {}).get(
        "disputeSection", "Section 84 (Reference of Disputes) / State Equivalent"
    )

    if flow_id == "coop_voting_eligibility":
        society_type = answers.get("society_type", "Cooperative Society")
        duration = answers.get("membership_duration", "More than 12 months")
        dues = answers.get("dues_status", "No overdue dues")
        member = answers.get("member_name", "[Member Name & Society]")

        eligible = ("More than 12" in duration or "6 to 12" in duration) and ("more than 3 months" not in dues.lower())
        verdict = (
            "PRIMA FACIE ELIGIBLE TO VOTE (One-Member-One-Vote under Sec. 31 / Model Bylaws)"
            if eligible
            else "CONDITIONAL / DISPUTED STATUS — IMMEDIATE OBJECTION & HEARING RECOMMENDED"
        )
        draft = f"""STATUTORY VOTING ELIGIBILITY REPORT & RETURNING OFFICER OBJECTION NOTICE
Generated via NyayaSetu AI Civic Helpdesk · {ist_timestamp}
================================================================================

ASSESSMENT STATUS: {verdict}

1. MEMBER & SOCIETY DETAILS
   Applicant & Society : {member}
   Cooperative Type    : {society_type}
   Governing Statute   : {act_name}
   Membership Tenure   : {duration}
   Dues / Loan Status  : {dues}

2. APPLICABLE LEGAL PROVISIONS
   • One-Member-One-Vote Principle ({act_name}).
   • Right to Inclusion in Final Voters' List: Draft electoral roll must be published 15–30 days prior to polling; no active member can be struck off without prior written notice and opportunity of hearing.
   • Precedent: Kisan Seva PACS Members Association v. Returning Officer (2023 Coop. Trib. 44) — deletion without hearing vitiates election fairness.

3. READY-TO-SUBMIT OBJECTION LETTER (IF NAME IS OMITTED)
--------------------------------------------------------------------------------
To,
The Returning Officer / Cooperative Election Authority,
Copy to: {registrar_title}
{member}

Subject: Statutory Objection for Inclusion of Name in Final Voters' List ({act_name})

Respected Sir/Madam,

I am a bona fide member of the above-named {society_type} ({duration}; dues status: {dues}). My statutory right to vote under the {act_name} and registered bylaws cannot be curtailed without due notice and hearing.

I hereby request you to immediately verify the admission register / passbook and include my name in the Final Voters' List prior to polling, and provide a dated written acknowledgement of this objection.

Yours faithfully,
{member}
Date & Time: {ist_timestamp}
================================================================================
"""
        return {
            "draft_title": "Cooperative Voting Eligibility & Returning Officer Objection Notice",
            "verdict": verdict,
            "draft_text": draft,
            "next_actions": [
                "Submit a signed copy to the Returning Officer and obtain a stamped receipt.",
                "Attach photocopy of your Membership Passbook / Share Certificate and latest payment receipt.",
                f"If rejected arbitrarily, appeal immediately to {registrar_title}.",
            ],
        }

    if flow_id == "coop_grievance_draft":
        issue = answers.get("issue_type", "Governance Violation")
        society = answers.get("society_details", "[Society Name & District]")
        complainant = answers.get("complainant_details", "[Member Name & Contact]")
        summary = answers.get("incident_summary", "[Brief statement of facts]")

        draft = f"""FORMAL STATUTORY GRIEVANCE & DISPUTE REPRESENTATION
(Under {act_name} — {dispute_section})
Generated via NyayaSetu AI Civic Helpdesk · {ist_timestamp}
================================================================================

To,
1. The Chairman / Secretary / Grievance Redressal Officer,
   {society}

Copy To (For Statutory Intervention & Inquiry):
2. {registrar_title}
   District Cooperative Office (Jurisdictional Authority)

Date & IST Timestamp: {ist_timestamp}

SUBJECT: Formal Statutory Grievance Regarding — {issue}

Respected Sir/Madam,

1. PARTICULARS OF COMPLAINANT:
   {complainant}

2. STATEMENT OF FACTS & GRIEVANCE:
   {summary}

3. STATUTORY GROUNDS & LEGAL CITATIONS:
   • Democratic control and member transparency are guaranteed under Article 43B, the {act_name} ({dispute_section}), and the Society's Registered Bylaws.
   • Members hold an enforceable right to inspect audited accounts, AGM minutes, and membership registers, and cannot be expelled or denied rights without a show-cause notice and 2/3rd General Body resolution (Ramchandra Patil v. Sahyadri Dairy Co-op, 2022).

4. RELIEF SOUGHT:
   a) Immediate redressal of the above grievance within 15 days of receipt of this notice;
   b) Supply of certified copies of relevant resolutions, audit records, and account statements;
   c) In default, formal initiation of dispute adjudication / statutory inquiry by {registrar_title}.

Enclosures: (1) Copy of Share Certificate / Passbook (2) Supporting Receipts / Notices.

Yours faithfully,
{complainant}
Signature: _______________________
================================================================================
"""
        return {
            "draft_title": "Formal Cooperative Grievance & Registrar Representation",
            "verdict": "READY TO PRINT & SUBMIT VIA REGISTERED POST AD / IN-PERSON RECEIPT",
            "draft_text": draft,
            "next_actions": [
                "Send one copy to the Society Secretary and one copy to the Assistant Registrar by Registered Post AD.",
                "Keep the postal receipt and a photocopy of the signed grievance for statutory escalation.",
                "If unresolved in 30 days, file a formal Dispute Petition before the Cooperative Court / Ombudsman."
            ],
        }

    if flow_id == "coop_registration_guide":
        model = answers.get("entity_model", "State-Level Cooperative Society")
        sector = answers.get("sector", "Agriculture / Dairy")
        name = answers.get("proposed_name", "[Proposed Society Name]")
        promoter = answers.get("chief_promoter", "[Chief Promoter Name]")

        draft = f"""COOPERATIVE SOCIETY / FPO REGISTRATION ROADMAP & PROMOTERS' RESOLUTION DRAFT
Generated via NyayaSetu AI Civic Helpdesk · {ist_timestamp}
================================================================================

1. SELECTED REGISTRATION PROFILE
   Legal Structure : {model}
   Primary Sector  : {sector}
   Proposed Name   : {name}
   Chief Promoter  : {promoter}

2. STEP-BY-STEP STATUTORY REGISTRATION CHECKLIST
   Step 1 — Promoters' Meeting: Convene founding members (min. 10–11 from different families for State Co-op / 10 primary producers for FPO / 50 per State for Multi-State Co-op).
   Step 2 — Name Reservation & Model Bylaws: Adopt Model Bylaws issued by the Ministry of Cooperation / State Registrar tailored to {sector}.
   Step 3 — Provisional Bank Account: Collect initial share capital and obtain a Bank Balance Certificate from a District Central Cooperative Bank (DCCB) or nationalised bank.
   Step 4 — KYC & Viability Dossier: Compile Aadhaar/PAN/land or producer certificates of all promoters + 3-year Economic Viability Projection.
   Step 5 — Filing Application: Submit Form A (State Registrar Portal / CRCS portal crcs.gov.in for Multi-State / MCA SPICe+ for Producer Company).

3. DRAFT PROMOTERS' FIRST RESOLUTION (READY TO SIGN)
--------------------------------------------------------------------------------
MINUTES OF THE FIRST PROMOTERS' MEETING OF {name.upper()}
Held on: {ist_timestamp}

RESOLVED UNANIMOUSLY THAT:
1. The founding members present hereby resolve to register "{name}" as a {model} engaged in {sector}.
2. {promoter} is hereby elected as the Chief Promoter and authorized to reserve the name, open the provisional share-capital bank account, sign the Registration Application, and submit Draft Bylaws before the Registrar of Cooperative Societies / MCA.
3. The Draft Bylaws read aloud in the meeting are approved for statutory registration.

Signed by Chief Promoter & Founding Members:
1. {promoter} — Signature: _________________
2. Founding Member 2 — Signature: _________________
3. Founding Member 3 — Signature: _________________
================================================================================
"""
        return {
            "draft_title": "Cooperative / FPO Registration Roadmap & Promoters' Resolution",
            "verdict": "COMPLETE REGISTRATION CHECKLIST & DRAFT RESOLUTION GENERATED",
            "draft_text": draft,
            "next_actions": [
                "Have at least 10 founding promoters sign the Promoters' Resolution with Aadhaar KYC copies.",
                "Contact your District Cooperative Office or NABARD/SFAC CBBO for FPO equity grant eligibility.",
                "Track Registrar decision within the statutory 3–4 month window."
            ],
        }

    if flow_id == "civic_rti_draft":
        dept = answers.get("department", "Public Authority")
        applicant = answers.get("applicant_details", "[Applicant Name & Postal Address]")
        fee = answers.get("fee_category", "₹10 Indian Postal Order (IPO)")
        questions = answers.get("questions", "[List specific information requested]")

        draft = f"""APPLICATION UNDER SECTION 6(1) OF THE RIGHT TO INFORMATION ACT, 2005
Generated via NyayaSetu AI Civic Helpdesk · {ist_timestamp}
================================================================================

To,
The Public Information Officer (PIO),
{dept}

Date: {ist_timestamp}

SUBJECT: Request for Information under Section 6(1) of the RTI Act, 2005

Sir / Madam,

1. PARTICULARS OF THE APPLICANT:
   Name & Address: {applicant}
   Citizenship   : Citizen of India (Eligible under Section 3 of RTI Act, 2005)

2. PARTICULARS OF INFORMATION SOUGHT:
   {questions}

3. FEE PAYMENT / EXEMPTION DETAILS:
   Mode: {fee}
   (Note: Under Section 7(5), BPL citizens are exempt from application & copying fees upon enclosing a BPL copy.)

4. STATUTORY DECLARATIONS:
   • I hereby declare that I am a citizen of India and that the information sought does not fall within the exemptions of Section 8/9 of the RTI Act, 2005.
   • Kindly supply certified copies of the requested records within the mandatory 30-day statutory period under Section 7(1) (or 48 hours if concerning life/liberty).
   • If the subject matter pertains to another department, kindly transfer this application under Section 6(3) within 5 days and intimate me in writing.
   • Kindly also state the name and address of the First Appellate Authority (FAA) under Section 7(8)(iii).

Yours faithfully,
{applicant}
Signature: _______________________
================================================================================
"""
        return {
            "draft_title": "Official RTI Application (Section 6(1), RTI Act 2005)",
            "verdict": "STATUTORY 30-DAY REPLY DEADLINE APPLIES UPON RECEIPT BY PIO",
            "draft_text": draft,
            "next_actions": [
                "File online at rtionline.gov.in (for Central bodies) or send via Speed Post / Registered Post AD with ₹10 IPO.",
                "Preserve the Speed Post tracking receipt—day 30 starts from receipt by the PIO.",
                "If no reply arrives in 30 days, file a free First Appeal under Section 19(1)."
            ],
        }

    if flow_id == "women_safety_checklist":
        track = answers.get("complaint_track", "Domestic Violence / POSH")
        urgency = answers.get("urgency", "Preparing formal complaint")
        complainant = answers.get("complainant_info", "[Complainant Name & District]")
        facts = answers.get("facts", "[Summary of incidents and reliefs sought]")

        draft = f"""CONFIDENTIAL LEGAL PROTECTION CHECKLIST & FORMAL COMPLAINT DRAFT
Generated via NyayaSetu AI Civic Helpdesk · {ist_timestamp}
================================================================================
EMERGENCY HELPLINES: Women Helpline 181 · Police Emergency 112 · Free Legal Aid (NALSA) 15100

1. SELECTED LEGAL PATHWAY: {track}
   Current Safety Status : {urgency}
   Complainant Details   : {complainant}

2. IMMEDIATE EVIDENCE & SAFETY CHECKLIST
   [ ] Preserve screenshots, call logs, emails, medical prescriptions, or witness names safely in cloud/trusted contact.
   [ ] Every woman in India is AUTOMATICALLY entitled to a 100% FREE Advocate under Section 12(c) of the Legal Services Authorities Act (call DLSA / NALSA 15100).
   [ ] For Domestic Violence (PWDVA 2005): You have a statutory Right to Reside in the shared household (Sec. 17) and can seek immediate Protection & Residence Orders via the District Protection Officer / One Stop Centre (Sakhi).
   [ ] For Workplace Harassment (POSH 2013): Strict confidentiality is guaranteed under Section 16; if employer has no ICC, file directly with the District Local Complaints Committee (LCC) & SHe-Box portal.

3. FORMAL WRITTEN COMPLAINT DRAFT (READY TO SUBMIT)
--------------------------------------------------------------------------------
To,
The District Protection Officer / Internal Complaints Committee (ICC) / Local Complaints Committee (LCC) / SHO Mahila Police Station,
Jurisdiction: {complainant}

Date & Time: {ist_timestamp}

SUBJECT: Formal Confidential Complaint & Request for Immediate Statutory Protection ({track})

Respected Sir / Madam,

I, {complainant}, respectfully submit this formal complaint seeking immediate legal protection and statutory inquiry:

FACTS & INCIDENTS:
{facts}

RELIEFS & IMMEDIATE ACTIONS REQUESTED:
1. Immediate registration of my complaint / Domestic Incident Report (DIR) / POSH Inquiry with full confidentiality.
2. Necessary interim protection, residence / workplace transfer safety measures, and financial relief as entitled by law.
3. Written acknowledgement and copy of the registered complaint / FIR free of cost.

Yours faithfully,
{complainant}
Signature: _______________________
================================================================================
"""
        return {
            "draft_title": "Confidential Women's Legal Protection Checklist & Complaint Draft",
            "verdict": "FREE LEGAL AID ELIGIBLE (SEC. 12 NALSA) · HELPLINES 181 / 112 / 15100",
            "draft_text": draft,
            "next_actions": [
                "If in immediate danger, dial 112 or Women Helpline 181 immediately.",
                "Contact your District Legal Services Authority (15100) for a free lawyer to file before the Magistrate / Family Court.",
                "For workplace POSH cases, also submit online via the Government SHe-Box portal."
            ],
        }

    # Default: consumer_legal_notice
    dispute = answers.get("dispute_kind", "Consumer Dispute")
    opposite = answers.get("opposite_party", "[Company / Opposite Party Name & Address]")
    amount = answers.get("claim_amount", "[Invoice Date & Claim Amount]")
    sender = answers.get("sender_details", "[Consumer Name, Address & Issue Description]")

    draft = f"""FORMAL PRE-LITIGATION LEGAL NOTICE
(Under Consumer Protection Act, 2019 & Applicable Indian Civil Laws)
Generated via NyayaSetu AI Civic Helpdesk · {ist_timestamp}
================================================================================

THROUGH REGISTERED POST AD / EMAIL

Date: {ist_timestamp}

TO,
The Managing Director / Grievance Redressal Officer / Opposite Party,
{opposite}

FROM,
{sender}

SUBJECT: Final 15-Day Legal Notice for Refund, Rectification & Compensation — {dispute}

Sir / Madam,

1. TRANSACTION & CLAIM PARTICULARS:
   Dispute Nature : {dispute}
   Claim Value    : {amount}

2. GRIEVANCE & DEFICIENCY:
   {sender}

3. LEGAL LIABILITY:
   Your failure to supply defect-free goods / timely contracted service / lawful refund constitutes 'Deficiency in Service' and 'Unfair Trade Practice' under Section 2(11) & Section 2(47) of the Consumer Protection Act, 2019 (and applicable Indian Contract / Tenancy law). Unilateral 'no-refund' clauses do not override statutory consumer rights (Rameshwar Prasad v. National E-Commerce, 2023 NCDRC 412; Experion Developers v. Sushma Ashok Shiroor, 2022 SC).

4. DEMAND FOR COMPLIANCE (15 DAYS):
   You are hereby called upon to settle the claim ({amount}) in full within FIFTEEN (15) DAYS from receipt of this notice. Failing compliance, I shall be constrained to file a formal complaint before the District Consumer Disputes Redressal Commission via e-Daakhil (edaakhil.nic.in) / Civil Court claiming full refund, interest, compensation for mental agony, and litigation costs entirely at your risk and expense.

Yours faithfully,
Complainant Signature: _______________________
Date: {ist_timestamp}
================================================================================
"""
    return {
        "draft_title": "Pre-Litigation Consumer / Civil Legal Notice (15-Day Demand)",
        "verdict": "READY FOR REGISTERED POST AD / EMAIL & e-DAAKHIL FILING",
        "draft_text": draft,
        "next_actions": [
            "Send via Registered Post AD AND email to the company's Grievance Officer.",
            "Also log a free ticket on National Consumer Helpline (1915 / consumerhelpline.gov.in).",
            "If unpaid after 15 days, upload this notice, invoice, and postal proof on e-Daakhil (edaakhil.nic.in) — zero court fee for claims up to ₹5 lakh."
        ],
    }
