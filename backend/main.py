"""
NyayaSetu AI — FastAPI Backend Server
Multilingual Civic & Cooperative Legal Helpdesk with:
  - Pure Python TF-IDF + Tag Retrieval Engine (zero heavy ML dependencies)
  - Intent Query Router (governance_procedural / legal_constitutional / guided_flow / case_search)
  - 6-Procedure Guided Flow State Machine with Official Legal Drafts
  - Real-time Indian Standard Time (Asia/Kolkata, IST) stamping on every response
  - Simple No-Firewall Session Persistence (in-memory + sessions.json)
"""

import json
import os
from datetime import datetime
from pathlib import Path
from typing import Any, Dict, List, Optional
from zoneinfo import ZoneInfo

from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from flows import GUIDED_FLOWS, generate_final_draft, list_flows
from retriever import InMemoryTFIDFRetriever
from router import classify_query_detailed

IST = ZoneInfo("Asia/Kolkata")
BASE_DIR = Path(__file__).resolve().parent
KB_PATH = BASE_DIR / "knowledge_base.json"
SESSIONS_PATH = BASE_DIR / "sessions.json"


def now_ist_str() -> str:
    return datetime.now(IST).strftime("%d %b %Y • %H:%M:%S IST")


def now_ist_iso() -> str:
    return datetime.now(IST).isoformat()


# Load pre-seeded Knowledge Base
with open(KB_PATH, "r", encoding="utf-8") as f:
    KNOWLEDGE_BASE = json.load(f)

LAWS: List[Dict[str, Any]] = KNOWLEDGE_BASE.get("laws", [])
CASES: List[Dict[str, Any]] = KNOWLEDGE_BASE.get("cases", [])
RETRIEVER = InMemoryTFIDFRetriever(LAWS, CASES)

# Load or initialize local JSON session store
SESSIONS: Dict[str, Dict[str, Any]] = {}
if SESSIONS_PATH.exists():
    try:
        with open(SESSIONS_PATH, "r", encoding="utf-8") as sf:
            SESSIONS = json.load(sf)
    except Exception:
        SESSIONS = {}


def save_sessions() -> None:
    try:
        with open(SESSIONS_PATH, "w", encoding="utf-8") as sf:
            json.dump(SESSIONS, sf, ensure_ascii=False, indent=2)
    except Exception:
        pass


def get_or_create_session(session_id: str) -> Dict[str, Any]:
    if session_id not in SESSIONS:
        SESSIONS[session_id] = {
            "session_id": session_id,
            "profile": {"name": "Guest Citizen", "contact": "", "signed_in": False},
            "created_ist": now_ist_str(),
            "last_active_ist": now_ist_str(),
            "history": [],
            "flow_states": {},
        }
    SESSIONS[session_id]["last_active_ist"] = now_ist_str()
    return SESSIONS[session_id]


LANGUAGE_TEMPLATES: Dict[str, Dict[str, str]] = {
    "en": {
        "intro": "Based on Indian statutory provisions and verified legal records:",
        "key_points_hdr": "Key Legal Rules & Citizen Rights",
        "remedy_hdr": "Actionable Next Step / Remedy",
        "cases_hdr": "Relevant Court / Tribunal Precedents",
        "helpline_hdr": "Official Helpline",
        "flow_hint": "You can also complete this step-by-step using our Guided Procedure Wizard.",
        "case_context_note": "Active Case Context Applied",
    },
    "hi": {
        "intro": "भारतीय कानून, संविधान और सहकारी अधिनियम के प्रमाणित प्रावधानों के आधार पर जानकारी:",
        "key_points_hdr": "प्रमुख कानूनी नियम और नागरिक अधिकार",
        "remedy_hdr": "आगे की कानूनी कार्रवाई / समाधान",
        "cases_hdr": "संबंधित न्यायालय / न्यायाधिकरण के फैसले",
        "helpline_hdr": "आधिकारिक हेल्पलाइन",
        "flow_hint": "आप इसे हमारे गाइडेड प्रक्रिया विज़ार्ड (Guided Flow) से चरण-दर-चरण पूरा करके आधिकारिक ड्राफ्ट बना सकते हैं।",
        "case_context_note": "सक्रिय केस संदर्भ लागू",
    },
    "pa": {
        "intro": "ਭਾਰਤੀ ਕਾਨੂੰਨ, ਸੰਵਿਧਾਨ ਅਤੇ ਸਹਿਕਾਰੀ ਐਕਟ ਦੇ ਪ੍ਰਮਾਣਿਤ ਨਿਯਮਾਂ ਅਨੁਸਾਰ ਜਾਣਕਾਰੀ:",
        "key_points_hdr": "ਮੁੱਖ ਕਾਨੂੰਨੀ ਨਿਯਮ ਅਤੇ ਨਾਗਰਿਕ ਅਧਿਕਾਰ",
        "remedy_hdr": "ਅਗਲਾ ਕਾਨੂੰਨੀ ਕਦਮ / ਹੱਲ",
        "cases_hdr": "ਸਬੰਧਤ ਅਦਾਲਤ / ਟ੍ਰਿਬਿਊਨਲ ਦੇ ਫੈਸਲੇ",
        "helpline_hdr": "ਅਧਿਕਾਰਤ ਹੈਲਪਲਾਈਨ",
        "flow_hint": "ਤੁਸੀਂ ਗਾਈਡਡ ਫਲੋ ਵਿਜ਼ਾਰਡ ਰਾਹੀਂ ਕਦਮ-ਦਰ-ਕਦਮ ਅਧਿਕਾਰਤ ਡਰਾਫਟ ਤਿਆਰ ਕਰ ਸਕਦੇ ਹੋ।",
        "case_context_note": "ਸਰਗਰਮ ਕੇਸ ਸੰਦਰਭ",
    },
    "mr": {
        "intro": "भारतीय कायदे, संविधान आणि सहकारी संस्था अधिनियमाच्या प्रमाणित तरतुदींनुसार माहिती:",
        "key_points_hdr": "प्रमुख कायदेशीर नियम व नागरिकांचे हक्क",
        "remedy_hdr": "पुढील कायदेशीर उपाय / कार्यवाही",
        "cases_hdr": "संबंधित न्यायालय / न्यायाधिकरण न्यायनिर्णय",
        "helpline_hdr": "अधिकृत हेल्पलाइन",
        "flow_hint": "अधिकृत अर्जाचा मसुदा तयार करण्यासाठी तुम्ही आमचा मार्गदर्शित विझार्ड (Guided Flow) वापरू शकता.",
        "case_context_note": "सक्रिय केस संदर्भ",
    },
    "ta": {
        "intro": "இந்திய சட்டம், அரசியலமைப்பு மற்றும் கூட்டுறவு சட்ட விதிகளின் அடிப்படையில் தகவல்:",
        "key_points_hdr": "முக்கிய சட்ட விதிகள் & குடிமக்கள் உரிமைகள்",
        "remedy_hdr": "அடுத்த சட்ட நடவடிக்கை / தீர்வு",
        "cases_hdr": "தொடர்புடைய நீதிமன்ற / தீர்ப்பாய முன்னுதாரணங்கள்",
        "helpline_hdr": "அதிகாரப்பூர்வ உதவி எண்",
        "flow_hint": "படிப்படியாக அதிகாரப்பூர்வ மனுவை உருவாக்க எங்கள் வழிகாட்டி முறையைப் (Guided Flow) பயன்படுத்தலாம்.",
        "case_context_note": "தேர்ந்தெடுக்கப்பட்ட வழக்கு சூழல்",
    },
    "te": {
        "intro": "భారత చట్టాలు, రాజ్యాంగం మరియు సహకార సంఘాల చట్టం ప్రకారం ధృవీకరించబడిన సమాచారం:",
        "key_points_hdr": "ముఖ్యమైన చట్టపరమైన నియమాలు & పౌర హక్కులు",
        "remedy_hdr": "తదుపరి చట్టపరమైన చర్య / పరిష్కారం",
        "cases_hdr": "సంబంధిత కోర్టు / ట్రిబ్యునల్ తీర్పులు",
        "helpline_hdr": "అధికారిక హెల్ప్‌లైన్",
        "flow_hint": "అధికారిక డ్రాఫ్ట్ రూపొందించడానికి మా గైడెడ్ ఫ్లో విజార్డ్‌ను ఉపయోగించవచ్చు.",
        "case_context_note": "యాక్టివ్ కేసు సందర్భం",
    },
    "bn": {
        "intro": "ভারতীয় আইন, সংবিধান এবং সমবায় সমিতি আইনের যাচাইকৃত বিধান অনুসারে তথ্য:",
        "key_points_hdr": "মূল আইনি নিয়ম ও নাগরিক অধিকার",
        "remedy_hdr": "পরবর্তী আইনি পদক্ষেপ / প্রতিকার",
        "cases_hdr": "সংশ্লিষ্ট আদালত / ট্রাইব্যুনালের নজির",
        "helpline_hdr": "সরকারি হেল্পলাইন",
        "flow_hint": "ধাপে ধাপে অফিসিয়াল খসড়া তৈরি করতে আপনি আমাদের গাইডেড ফ্লো উইজার্ড ব্যবহার করতে পারেন।",
        "case_context_note": "সক্রিয় মামলার প্রসঙ্গ",
    },
    "gu": {
        "intro": "ભારતીય કાયદા, બંધારણ અને સહકારી મંડળી અધિનિયમની પ્રમાણિત જોગવાઈઓ મુજબ માહિતી:",
        "key_points_hdr": "મુખ્ય કાયદેસરના નિયમો અને નાગરિક અધિકારો",
        "remedy_hdr": "આગળનું કાયદેસરનું પગલું / ઉકેલ",
        "cases_hdr": "સંબંધિત કોર્ટ / ટ્રિબ્યુનલના ચુકાદાઓ",
        "helpline_hdr": "સત્તાવાર હેલ્પલાઇન",
        "flow_hint": "સત્તાવાર અરજીનો મુસદ્દો તૈયાર કરવા માટે તમે અમારા ગાઇડેડ ફ્લો વિઝાર્ડનો ઉપયોગ કરી શકો છો.",
        "case_context_note": "સક્રિય કેસ સંદર્ભ",
    },
}

app = FastAPI(title="NyayaSetu AI Civic & Cooperative Legal Backend", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_credentials=False,
    allow_methods=["*"],
    allow_headers=["*"],
)


class LoginRequest(BaseModel):
    session_id: str
    name: str
    contact: str


class ChatRequest(BaseModel):
    session_id: str
    message: str
    category: Optional[str] = "cooperative"
    language: Optional[str] = "en"
    case_context: Optional[Dict[str, Any]] = None
    state_context: Optional[Dict[str, str]] = None


class FlowStepRequest(BaseModel):
    session_id: str
    flow_id: str
    step_index: int = 0
    answer: Optional[str] = None
    answers: Optional[Dict[str, str]] = None
    action: Optional[str] = "next"  # "start" | "next" | "back" | "submit"
    state_context: Optional[Dict[str, str]] = None


@app.get("/api/health")
def health_check() -> Dict[str, Any]:
    return {
        "status": "online",
        "ist_time": now_ist_str(),
        "ist_iso": now_ist_iso(),
        "total_laws": len(LAWS),
        "total_cases": len(CASES),
        "total_flows": len(GUIDED_FLOWS),
        "engine": "NyayaSetu FastAPI TF-IDF + State Machine",
    }


@app.get("/api/knowledge")
def get_knowledge(category: Optional[str] = None) -> Dict[str, Any]:
    filtered_laws = [l for l in LAWS if not category or category == "all" or l["category"] == category]
    return {
        "laws": filtered_laws,
        "flows": list_flows(),
        "ist_timestamp": now_ist_str(),
    }


@app.post("/api/session/login")
def session_login(req: LoginRequest) -> Dict[str, Any]:
    sess = get_or_create_session(req.session_id)
    sess["profile"] = {
        "name": req.name.strip() or "Citizen User",
        "contact": req.contact.strip(),
        "signed_in": True,
        "signed_in_ist": now_ist_str(),
    }
    save_sessions()
    return {
        "status": "saved",
        "session_id": req.session_id,
        "profile": sess["profile"],
        "ist_timestamp": now_ist_str(),
    }


@app.post("/api/chat")
def chat_endpoint(req: ChatRequest) -> Dict[str, Any]:
    sess = get_or_create_session(req.session_id)
    ist_ts = now_ist_str()
    lang = req.language if req.language in LANGUAGE_TEMPLATES else "en"
    tpl = LANGUAGE_TEMPLATES[lang]

    routed = classify_query_detailed(req.message, req.category)
    route = routed["route"] or "legal_constitutional"
    suggested_flow_id = routed["suggested_flow_id"]
    route_reason = routed["route_reason"]
    knowledge_base = routed["knowledge_base"]

    # Context enrichment from prior turns (conversation memory)
    recent_user_msgs = [m["content"] for m in sess["history"][-6:] if m.get("role") == "user"]
    augmented_query = req.message
    if len(req.message.split()) <= 6 and recent_user_msgs:
        augmented_query = f"{recent_user_msgs[-1]} {req.message}"

    if req.case_context:
        augmented_query = f"{req.case_context.get('case_title', '')} {req.case_context.get('legal_principle', '')} {augmented_query}"

    search_cat = "cooperative" if route == "governance_procedural" else (None if route == "case_search" else req.category)
    matched_laws = RETRIEVER.search_laws(augmented_query, category=search_cat, top_k=3)
    matched_cases = RETRIEVER.search_cases(augmented_query, category=search_cat, limit=2)

    if not suggested_flow_id and matched_laws and matched_laws[0].get("related_flow_id"):
        suggested_flow_id = matched_laws[0]["related_flow_id"]

    lines: List[str] = [tpl["intro"], ""]

    if req.case_context:
        cc = req.case_context
        lines.append(f"**{tpl['case_context_note']}:** {cc.get('case_title')} ({cc.get('citation')}, {cc.get('court')}, {cc.get('year')})")
        lines.append(f"• **Core Principle:** {cc.get('legal_principle', '')}")
        lines.append(f"• **Case Summary:** {cc.get('summary', '')}")
        lines.append("")

    citations: List[Dict[str, str]] = []
    if matched_laws:
        primary = matched_laws[0]
        lines.append(f"### {primary['title']}")
        lines.append(f"*{primary['statute']} — {primary['section']}*")
        lines.append("")
        lines.append(primary["summary"])
        lines.append("")
        lines.append(f"**{tpl['key_points_hdr']}:**")
        for pt in primary.get("key_points", []):
            lines.append(f"• {pt}")
        lines.append("")
        lines.append(f"**{tpl['remedy_hdr']}:** {primary.get('remedy', '')}")
        if primary.get("helpline"):
            lines.append(f"**{tpl['helpline_hdr']}:** {primary['helpline']}")

        for law in matched_laws:
            citations.append({
                "id": law["id"],
                "title": law["title"],
                "statute": law["statute"],
                "section": law["section"],
                "category": law["category"],
            })

    if matched_cases and (route == "case_search" or not req.case_context):
        lines.append("")
        lines.append(f"**{tpl['cases_hdr']}:**")
        for c in matched_cases[:2]:
            lines.append(f"• **{c['case_title']}** ({c['citation']}, {c['court']}, {c['year']}): {c['legal_principle']}")

    if route == "guided_flow" and suggested_flow_id and suggested_flow_id in GUIDED_FLOWS:
        lines.append("")
        lines.append(f"→ {tpl['flow_hint']} (**{GUIDED_FLOWS[suggested_flow_id]['title']}**)")

    reply_text = "\n".join(lines).strip()

    # Smart contextual follow-ups
    followups = []
    if suggested_flow_id and suggested_flow_id in GUIDED_FLOWS:
        followups.append(f"Start Guided Flow: {GUIDED_FLOWS[suggested_flow_id]['short_title']}")
    if matched_laws and len(matched_laws) > 1:
        followups.append(f"Explain {matched_laws[1]['title']}")
    if matched_cases:
        followups.append(f"Summarize {matched_cases[0]['case_title']}")
    if req.category == "cooperative":
        followups.append("How do I file a dispute before the Registrar of Cooperative Societies?")
    elif req.category == "constitution":
        followups.append("Explain the 5 Constitutional Writs under Articles 32 and 226")
    elif req.category == "women":
        followups.append("How do I get a free lawyer under NALSA 15100?")
    elif req.category == "children":
        followups.append("How does Child Welfare Committee (CWC) reporting work?")
    else:
        followups.append("How do I file a consumer case online via e-Daakhil?")

    # Persist conversation memory
    sess["history"].append({"role": "user", "content": req.message, "category": req.category, "ist_timestamp": ist_ts})
    sess["history"].append({"role": "assistant", "content": reply_text, "route": route, "ist_timestamp": ist_ts})
    sess["history"] = sess["history"][-40:]
    save_sessions()

    retrieved_chunks = [
        {
            "id": law["id"],
            "title": law["title"],
            "statute": law["statute"],
            "section": law["section"],
            "route_type": law.get("route_type", "governance_procedural"),
            "relevance": max(65, 96 - idx * 9),
        }
        for idx, law in enumerate(matched_laws)
    ]

    return {
        "reply": reply_text,
        "route": route,
        "route_reason": route_reason,
        "knowledge_base": knowledge_base,
        "rag_mode": "tfidf_rag",
        "retrieved_chunks": retrieved_chunks,
        "citations": citations,
        "related_cases": matched_cases[:2],
        "suggested_flow_id": suggested_flow_id,
        "followups": followups[:3],
        "ist_timestamp": ist_ts,
        "memory_turns": len(sess["history"]),
    }


@app.post("/api/flow/step")
def flow_step_endpoint(req: FlowStepRequest) -> Dict[str, Any]:
    sess = get_or_create_session(req.session_id)
    ist_ts = now_ist_str()

    if req.flow_id not in GUIDED_FLOWS:
        return {"error": "Unknown guided flow ID", "available_flows": list_flows(), "ist_timestamp": ist_ts}

    flow = GUIDED_FLOWS[req.flow_id]
    steps = flow["steps"]

    state = sess["flow_states"].get(req.flow_id, {"answers": {}, "step_index": 0})
    if req.answers:
        state["answers"].update(req.answers)

    if req.action == "start":
        state = {"answers": {}, "step_index": 0}
        sess["flow_states"][req.flow_id] = state
        save_sessions()
        return {
            "flow_id": req.flow_id,
            "title": flow["title"],
            "completed": False,
            "step_index": 0,
            "total_steps": len(steps),
            "current_step": steps[0],
            "answers": state["answers"],
            "ist_timestamp": ist_ts,
        }

    # Save current step answer if provided
    if req.answer is not None and 0 <= req.step_index < len(steps):
        key = steps[req.step_index]["key"]
        state["answers"][key] = req.answer

    if req.action == "back":
        next_idx = max(0, req.step_index - 1)
        state["step_index"] = next_idx
        sess["flow_states"][req.flow_id] = state
        save_sessions()
        return {
            "flow_id": req.flow_id,
            "title": flow["title"],
            "completed": False,
            "step_index": next_idx,
            "total_steps": len(steps),
            "current_step": steps[next_idx],
            "answers": state["answers"],
            "ist_timestamp": ist_ts,
        }

    next_idx = req.step_index + 1
    if next_idx >= len(steps) or req.action == "submit":
        draft_result = generate_final_draft(req.flow_id, state["answers"], ist_ts, req.state_context)
        state["step_index"] = len(steps)
        state["completed_ist"] = ist_ts
        sess["flow_states"][req.flow_id] = state
        save_sessions()
        return {
            "flow_id": req.flow_id,
            "title": flow["title"],
            "completed": True,
            "step_index": len(steps),
            "total_steps": len(steps),
            "answers": state["answers"],
            "result": draft_result,
            "ist_timestamp": ist_ts,
        }

    state["step_index"] = next_idx
    sess["flow_states"][req.flow_id] = state
    save_sessions()
    return {
        "flow_id": req.flow_id,
        "title": flow["title"],
        "completed": False,
        "step_index": next_idx,
        "total_steps": len(steps),
        "current_step": steps[next_idx],
        "answers": state["answers"],
        "ist_timestamp": ist_ts,
    }


@app.get("/api/cases/search")
def search_cases_endpoint(
    q: str = Query(default="", description="Plain-language legal query"),
    category: Optional[str] = Query(default="all"),
    court: Optional[str] = Query(default="all"),
    year: Optional[str] = Query(default="all"),
) -> Dict[str, Any]:
    results = RETRIEVER.search_cases(query=q, category=category, court=court, year=year)
    return {
        "query": q,
        "filters": {"category": category, "court": court, "year": year},
        "total": len(results),
        "cases": results,
        "ist_timestamp": now_ist_str(),
    }


if __name__ == "__main__":
    import uvicorn
    port = int(os.environ.get("PORT", "8000"))
    uvicorn.run("main:app", host="0.0.0.0", port=port, reload=True)
