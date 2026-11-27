"""
NyayaSetu AI — Multilingual Intent & Query Router
Accurately classifies every incoming citizen query into:
  1. governance_procedural  (Cooperative bylaws, AGM, quorum, elections, registration, dairy/PACS/FPO rules)
  2. legal_constitutional   (Legal rights, expulsion due process, Sec. 84 disputes, Ombudsman, Constitution, RTI, Women/Child/Civil law)
  3. guided_flow            (Triggers interactive step-by-step state-machine workflow)
  4. case_search            (Retrieves matching Supreme Court / High Court / Cooperative Tribunal precedents)
"""

from typing import Dict, Optional, Tuple

FLOW_TRIGGERS = {
    "coop_voting_eligibility": [
        "check my voting", "voting eligibility", "can i vote", "eligible to vote",
        "contest election", "voter eligibility", "check voting rights", "am i eligible to vote",
        "मतदान पात्रता", "क्या मैं वोट", "ਵੋਟ ਪਾਉਣ", "मतदानाचा हक्क", "வोट", "वोट दे सकता",
    ],
    "coop_grievance_draft": [
        "draft grievance", "file grievance", "complaint against board", "complaint against management",
        "grievance letter", "registrar complaint", "draft complaint", "against secretary", "against chairman",
        "file a grievance", "raise a grievance", "शिकायत दर्ज", "शिकायत पत्र", "ਸ਼ਿਕਾਇਤ", "तक्रार",
    ],
    "coop_registration_guide": [
        "register a cooperative", "new cooperative", "start a cooperative", "register fpo",
        "form a society", "registration steps", "how to register society", "new fpo",
        "register society", "founding a cooperative", "सहकारी पंजीकरण", "नई समिति", "ਰਜਿਸਟ੍ਰੇਸ਼ਨ",
    ],
    "civic_rti_draft": [
        "draft rti", "write rti", "rti application", "file rti", "section 6(1)", "rti template",
        "आरटीआई आवेदन",
    ],
    "women_safety_checklist": [
        "domestic violence complaint", "posh complaint", "file posh", "dv checklist",
        "safety checklist", "report harassment", "file domestic violence",
    ],
    "consumer_legal_notice": [
        "consumer notice", "legal notice", "draft notice", "consumer complaint draft",
        "defective product notice", "refund notice", "security deposit notice",
    ],
}

CASE_SEARCH_KEYWORDS = [
    "case law", "precedent", "judgment", "judgement", "supreme court case", "high court case",
    "ruling", "verdict", "citation", "tribunal order", "v.", "vs", "versus", "similar case",
    "search case", "find case", "फैसला", "निर्णय", "मामला",
]

GOVERNANCE_PROCEDURAL_KEYWORDS = [
    "cooperative", "co-operative", "society", "bylaws", "bye-laws", "by-laws", "agm", "quorum",
    "annual general meeting", "board of directors", "election", "voting", "voter list", "electoral roll",
    "pacs", "dairy", "milk", "fat", "snf", "fpo", "producer company", "audit", "balance sheet",
    "patronage", "dividend", "share capital", "committee", "registration", "promoter", "passbook",
    "kcc", "returning officer", "nomination", "minutes", "amendment", "membership",
    # Multilingual & Hinglish governance terms
    "sahakari", "samiti", "matdan", "chunav", "dudh", "upniyam",
    "सहकारी", "समिति", "मतदान", "चुनाव", "डेयरी", "दूध", "पैक्स", "ऑडिट", "उपनियम", "पंजीकरण", "कोरम",
    "ਸਹਿਕਾਰੀ", "ਚੋਣ", "ਵੋਟ", "ਡੇਅਰੀ", "सहकारी", "निवडणूक", "कூட்டுறவு", "கூட்டுறவு", "సహకార", "সমবায়", "સહકારી",
]

LEGAL_RIGHTS_KEYWORDS = [
    "legal right", "rights", "expulsion", "expelled", "arbitration", "section 84", "section 30",
    "ombudsman", "fraud", "embezzlement", "misappropriation", "dispute", "stay order", "appeal",
    "illegal", "unlawful", "notice", "hearing", "natural justice", "surcharge", "prosecution",
    "constitution", "article 19", "article 43b", "article 21", "article 14", "writ", "habeas",
    "mandamus", "pocso", "posh", "domestic violence", "rti", "consumer", "supreme court",
    "high court", "fir", "police", "nalsa", "free legal aid", "compensation", "remedy", "penalty",
    "कानूनी अधिकार", "अधिकार", "निष्कासन", "धोखाधड़ी", "लोकपाल", "संविधान", "विवाद", "अपील",
    "ਕਾਨੂੰਨੀ", "ਅਧਿਕਾਰ", "कायदेशीर", "हक्क", "சட்ட", "చట్టపరమైన", "আইনি", "કાયદેસર",
]


def classify_query_detailed(message: str, category: Optional[str] = None) -> Dict[str, Optional[str]]:
    """
    Returns detailed routing decision:
      route, suggested_flow_id, route_reason, knowledge_base
    """
    text = (message or "").lower().strip()

    # 1. Explicit Guided Procedure Flow trigger
    for flow_id, phrases in FLOW_TRIGGERS.items():
        matched = [p for p in phrases if p in text]
        if matched:
            return {
                "route": "guided_flow",
                "suggested_flow_id": flow_id,
                "route_reason": f"Matched guided procedure intent ('{matched[0]}')",
                "knowledge_base": "Guided Procedure State Machine + Cooperative Act",
            }

    if any(kw in text for kw in ["step by step", "step-by-step", "wizard", "auto-draft", "generate draft", "help me draft"]):
        flow_id = (
            "coop_grievance_draft" if category == "cooperative"
            else "women_safety_checklist" if category == "women"
            else "consumer_legal_notice" if category == "civil"
            else "civic_rti_draft"
        )
        return {
            "route": "guided_flow",
            "suggested_flow_id": flow_id,
            "route_reason": "Requested step-by-step guided workflow or official draft",
            "knowledge_base": "Guided Procedure State Machine",
        }

    # 2. Judicial Precedent / Case Law Retrieval
    case_matches = [kw for kw in CASE_SEARCH_KEYWORDS if kw in text]
    if case_matches:
        return {
            "route": "case_search",
            "suggested_flow_id": None,
            "route_reason": f"Matched precedent search signal ('{case_matches[0]}')",
            "knowledge_base": "Supreme Court, High Court & Cooperative Tribunal Precedents",
        }

    # 3. Distinguish Cooperative Governance/Procedural vs. Legal/Rights-Based Queries
    gov_matches = [kw for kw in GOVERNANCE_PROCEDURAL_KEYWORDS if kw in text]
    legal_matches = [kw for kw in LEGAL_RIGHTS_KEYWORDS if kw in text]

    strong_legal_signals = [
        "expulsion", "expelled", "fraud", "embezzlement", "misappropriation", "ombudsman",
        "section 84", "arbitration", "constitution", "article", "writ", "pocso", "posh",
        "domestic violence", "rti", "consumer", "fir", "nalsa", "stay order", "appeal",
        "legal right", "rights", "निष्कासन", "धोखाधड़ी", "संविधान", "लोकपाल",
    ]
    has_strong_legal = any(sig in text for sig in strong_legal_signals)

    if legal_matches and (has_strong_legal or len(legal_matches) > len(gov_matches)):
        return {
            "route": "legal_constitutional",
            "suggested_flow_id": None,
            "route_reason": f"Matched legal rights & statutory remedy terms ({', '.join(legal_matches[:3])})",
            "knowledge_base": "Indian Constitutional, Cooperative Rights & Statutory Law",
        }

    if gov_matches or (category == "cooperative" and not legal_matches):
        reason = (
            f"Matched cooperative governance & bylaw terms ({', '.join(gov_matches[:3])})"
            if gov_matches
            else "Scoped to Cooperative Governance & Bylaws portal"
        )
        return {
            "route": "governance_procedural",
            "suggested_flow_id": None,
            "route_reason": reason,
            "knowledge_base": "Cooperative Societies Act & Model Bylaws",
        }

    return {
        "route": "legal_constitutional",
        "suggested_flow_id": None,
        "route_reason": "Routed to Indian Constitutional & Statutory Legal Rights corpus",
        "knowledge_base": "Indian Constitutional & Statutory Law",
    }


def classify_query(message: str, category: Optional[str] = None) -> Tuple[str, Optional[str]]:
    """Backward-compatible tuple signature."""
    res = classify_query_detailed(message, category)
    return (res["route"] or "legal_constitutional", res["suggested_flow_id"])
