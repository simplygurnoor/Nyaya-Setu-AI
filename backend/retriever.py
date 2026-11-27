"""
NyayaSetu AI — Zero-Dependency Pure Python In-Memory TF-IDF & Tag Retrieval Engine
Replaces heavy ML/vector libraries (torch/chromadb/faiss) with fast, deterministic retrieval.
"""

import math
import re
from collections import Counter
from typing import Any, Dict, List, Optional


STOPWORDS = {
    "a", "an", "the", "is", "are", "was", "were", "be", "been", "to", "of", "in",
    "for", "on", "with", "at", "by", "from", "as", "or", "and", "that", "this",
    "it", "i", "my", "me", "we", "our", "you", "your", "can", "how", "what",
    "when", "where", "who", "why", "do", "does", "did", "have", "has", "had",
    "if", "about", "into", "under", "india", "indian", "please", "tell", "explain"
}


def tokenize(text: str) -> List[str]:
    if not text:
        return []
    # Preserve Unicode letters (Hindi/Punjabi/Marathi/Tamil/Telugu/Bengali/Gujarati) + ASCII alphanumeric
    tokens = re.findall(r"[\w\u0900-\u0D7F]+", text.lower())
    return [t for t in tokens if len(t) > 1 and t not in STOPWORDS]


class InMemoryTFIDFRetriever:
    def __init__(self, laws: List[Dict[str, Any]], cases: List[Dict[str, Any]]):
        self.laws = laws
        self.cases = cases
        self.law_index = self._build_index(laws, self._law_to_text)
        self.case_index = self._build_index(cases, self._case_to_text)

    @staticmethod
    def _law_to_text(doc: Dict[str, Any]) -> str:
        parts = [
            doc.get("title", ""),
            doc.get("title", ""),  # title weight boost
            doc.get("statute", ""),
            doc.get("section", ""),
            doc.get("summary", ""),
            " ".join(doc.get("key_points", [])),
            doc.get("remedy", ""),
            " ".join(doc.get("tags", []) * 2),  # tag weight boost
        ]
        return " ".join(parts)

    @staticmethod
    def _case_to_text(doc: Dict[str, Any]) -> str:
        parts = [
            doc.get("case_title", ""),
            doc.get("case_title", ""),
            doc.get("citation", ""),
            doc.get("court", ""),
            doc.get("court_level", ""),
            str(doc.get("year", "")),
            doc.get("summary", ""),
            doc.get("legal_principle", ""),
            " ".join(doc.get("statutes_involved", [])),
            " ".join(doc.get("tags", []) * 2),
        ]
        return " ".join(parts)

    def _build_index(self, docs: List[Dict[str, Any]], text_fn) -> Dict[str, Any]:
        doc_tokens = [tokenize(text_fn(d)) for d in docs]
        n_docs = max(len(docs), 1)
        df = Counter()
        for tokens in doc_tokens:
            for term in set(tokens):
                df[term] += 1

        idf = {term: math.log((n_docs + 1) / (freq + 1)) + 1.0 for term, freq in df.items()}
        vectors = []
        norms = []
        for tokens in doc_tokens:
            tf = Counter(tokens)
            total = max(len(tokens), 1)
            vec = {t: (c / total) * idf.get(t, 1.0) for t, c in tf.items()}
            norm = math.sqrt(sum(v * v for v in vec.values())) or 1.0
            vectors.append(vec)
            norms.append(norm)

        return {"idf": idf, "vectors": vectors, "norms": norms}

    def _score_query(self, query: str, index: Dict[str, Any]) -> List[float]:
        q_tokens = tokenize(query)
        if not q_tokens:
            return [0.0] * len(index["vectors"])
        idf = index["idf"]
        tf = Counter(q_tokens)
        total = max(len(q_tokens), 1)
        q_vec = {t: (c / total) * idf.get(t, 1.0) for t, c in tf.items()}
        q_norm = math.sqrt(sum(v * v for v in q_vec.values())) or 1.0

        scores = []
        for vec, norm in zip(index["vectors"], index["norms"]):
            dot = sum(val * vec.get(term, 0.0) for term, val in q_vec.items())
            scores.append(dot / (q_norm * norm))
        return scores

    def search_laws(
        self, query: str, category: Optional[str] = None, top_k: int = 3
    ) -> List[Dict[str, Any]]:
        scores = self._score_query(query, self.law_index)
        q_lower = (query or "").lower()
        scored = []
        for idx, doc in enumerate(self.laws):
            score = scores[idx]
            # Subtle boost for matching active portal & exact tag hits
            if category and category != "all" and doc.get("category") == category:
                score += 0.08
            for tag in doc.get("tags", []):
                if tag.lower() in q_lower:
                    score += 0.14
            if doc.get("section", "").lower() in q_lower:
                score += 0.25
            scored.append((score, doc))

        scored.sort(key=lambda x: x[0], reverse=True)
        # Filter zero-relevance unless category fallback needed
        results = [d for s, d in scored[:top_k] if s > 0.05]
        if not results and category and category != "all":
            results = [d for d in self.laws if d.get("category") == category][:top_k]
        elif not results:
            results = [d for _, d in scored[:top_k]]
        return results

    def search_cases(
        self,
        query: str = "",
        category: Optional[str] = None,
        court: Optional[str] = None,
        year: Optional[str] = None,
        limit: int = 25,
    ) -> List[Dict[str, Any]]:
        scores = self._score_query(query, self.case_index) if query.strip() else [1.0] * len(self.cases)
        q_lower = (query or "").lower().strip()
        scored = []
        for idx, doc in enumerate(self.cases):
            if category and category not in ("all", ""):
                if doc.get("category") != category:
                    continue
            if court and court not in ("all", "All Courts", ""):
                if doc.get("court_level", "").lower() != court.lower():
                    continue
            if year and year not in ("all", "All Years", ""):
                if year == "2020+":
                    if int(doc.get("year", 0)) < 2020:
                        continue
                elif year == "2010-2019":
                    if not (2010 <= int(doc.get("year", 0)) <= 2019):
                        continue
                elif year == "Pre-2010":
                    if int(doc.get("year", 0)) >= 2010:
                        continue
                elif str(doc.get("year")) != str(year):
                    continue

            score = scores[idx]
            if q_lower:
                if q_lower in doc.get("case_title", "").lower():
                    score += 0.35
                if q_lower in doc.get("summary", "").lower() or q_lower in doc.get("legal_principle", "").lower():
                    score += 0.20
                for tag in doc.get("tags", []):
                    if tag.lower() in q_lower or q_lower in tag.lower():
                        score += 0.16
                if score <= 0.01:
                    continue
            scored.append((score, int(doc.get("year", 0)), doc))

        scored.sort(key=lambda x: (x[0], x[1]), reverse=True)
        return [d for _, _, d in scored[:limit]]
