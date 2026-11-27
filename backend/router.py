"""
NyayaSetu AI — Intent & Query Router
Classifies every incoming citizen query into:
  1. governance_procedural (Cooperative rules, elections, registration, notices, bylaws)
  2. legal_constitutional (Rights, judiciary, women/child/civil statutes)
  3. guided_flow (Triggers an interactive multi-step wizard)
  4. case_search (Finds matching legal precedents)
"""

from typing import Optional, Tuple

FLOW_TRIGGERS = {
    "coop_voting_eligibility": [
        "check my voting", "voting eligibility", "can i vote", "eligible to vote",
        "contest election", "voter eligibility", "check voting rights"
    ],
    "coop_grievance_draft": [
        "draft grievance", "file grievance", "complaint against board", "complaint against management",
        "grievance letter", "registrar complaint", "draft complaint", "against secretary", "against chairman"
    ],
    "coop_registration_guide": [
        "register a cooperative", "new cooperative", "start a cooperative", "register fpo",
        "form a society", "registration steps", "how to register society", "new fpo"
    ],
    "civic_rti_draft": [
        "draft rti", "write rti", "rti application", "file rti", "section 6(1)", "rti template"
    ],
    "women_safety_checklist": [
        "domestic violence complaint", "posh complaint", "file posh", "dv checklist",
        "safety checklist", "report harassment", "file domestic violence"
    ],
    "consumer_legal_notice": [
        "consumer notice", "legal notice", "draft notice", "consumer complaint draft",
        "defective product notice", "refund notice", "security deposit notice"
    ],
}

CASE_SEARCH_KEYWORDS = [
    "case law", "precedent", "judgment", "judgement", "supreme court case", "high court case",
    "ruling", "verdict", "citation", "tribunal order", "v.", "vs", "versus", "similar case",
    "search case", "find case"
]

GOVERNANCE_KEYWORDS = [
    "cooperative", "co-operative", "society", "bylaws", "bye-laws", "agm", "quorum",
    "registrar", "board", "directors", "election", "voting", "pacs", "dairy", "milk",
    "fpo", "producer company", "audit", "patronage", "dividend", "expulsion", "member",
    "share capital", "committee", "ombudsman", "सहकारी", "मतदान", "डेयरी", "पैक्स", "ऑडिट"
]


def classify_query(message: str, category: Optional[str] = None) -> Tuple[str, Optional[str]]:
    """
    Returns (route_name, suggested_flow_id).
    """
    text = (message or "").lower().strip()

    # 1. Check explicit Guided Flow intent
    for flow_id, phrases in FLOW_TRIGGERS.items():
        if any(p in text for p in phrases):
            return ("guided_flow", flow_id)

    if any(kw in text for kw in ["step by step", "step-by-step", "wizard", "auto-draft", "generate draft", "help me draft"]):
        if category == "cooperative":
            return ("guided_flow", "coop_grievance_draft")
        if category == "women":
            return ("guided_flow", "women_safety_checklist")
        if category == "civil":
            return ("guided_flow", "consumer_legal_notice")
        return ("guided_flow", "civic_rti_draft")

    # 2. Check Case Search / Precedent intent
    if any(kw in text for kw in CASE_SEARCH_KEYWORDS):
        return ("case_search", None)

    # 3. Check Cooperative Governance & Procedural intent
    gov_hits = sum(1 for kw in GOVERNANCE_KEYWORDS if kw in text)
    if gov_hits >= 1 or category == "cooperative":
        if gov_hits >= 1 or not any(
            kw in text for kw in ["constitution", "article", "writ", "pocso", "posh", "domestic violence", "rti", "consumer", "supreme court"]
        ):
            return ("governance_procedural", None)

    # 4. Default to Legal & Constitutional
    return ("legal_constitutional", None)
