# NyayaSetu AI — Civic & Cooperative Legal Helpdesk

**NyayaSetu AI** (*Bridge to Justice*) is a full-stack, multilingual Indian legal and cooperative governance helpdesk with:
- **Zero-dependency TF-IDF + Tag Retrieval Engine** & **Intent Query Router** (`governance_procedural`, `legal_constitutional`, `guided_flow`, `case_search`)
- **36 pre-seeded Indian statutes & cooperative provisions** and **23 Indian court & tribunal precedents** in `backend/knowledge_base.json`
- **5 Dedicated Legal & Civic Portals:** Cooperative Societies & Governance, Constitutional Rights & Indian Judiciary, Women's Legal Services, Child Legal Services, and Civil / Consumer / Everyday Cases
- **6 Stateful Guided Procedure Wizards** generating IST-stamped, printable & copyable official drafts (RTI Section 6(1), Cooperative Grievance, Voting Eligibility Objection, Co-op/FPO Registration, Women's Safety/POSH Complaint, Consumer Legal Notice)
- **8 Indian Languages:** English, हिन्दी, ਪੰਜਾਬੀ, मराठी, தமிழ், తెలుగు, বাংলা, ગુજરાતી
- **Real-Time Indian Standard Time (`Asia/Kolkata`, IST)** live clock, session timer, and server-side timestamping
- **No-Firewall Access:** Instant Guest Citizen entry with optional 1-step Sign In / Save

---

## Quick Start (Integrated Full-Stack — Port 3000)

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. The integrated full-stack server mounts the Vite frontend and serves all `/api/*` endpoints directly from `backend/knowledge_base.json` with `Asia/Kolkata` IST timestamps.

---

## Two-Terminal Startup (Python FastAPI Backend + React Frontend)

### Terminal 1 — Python FastAPI Backend (`http://localhost:8000`)
```bash
cd backend
pip install -r requirements.txt
uvicorn main:app --reload --port 8000
```

### Terminal 2 — React + Vite Frontend
```bash
npm install
VITE_API_URL=http://localhost:8000 npm run dev
```

Or run the integrated server proxying `/api/*` to FastAPI:
```bash
FASTAPI_URL=http://localhost:8000 npm run dev
```

---

## REST API Endpoints

| Method | Endpoint | Description |
| :--- | :--- | :--- |
| `GET` | `/api/health` | Live status, IST timestamp, total laws & cases count |
| `GET` | `/api/knowledge` | Filtered statutes and available guided procedures |
| `POST` | `/api/session/login` | Optional 1-step guest-to-named profile save |
| `POST` | `/api/chat` | Query router + TF-IDF retrieval + conversation memory |
| `POST` | `/api/flow/step` | Stateful guided wizard step progression & final legal draft |
| `GET` | `/api/cases/search` | Plain-language case precedent search (`q`, `category`, `court`, `year`) |
