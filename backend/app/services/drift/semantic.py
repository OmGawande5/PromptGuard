import hashlib
import logging
from typing import Dict, Any, Optional
import numpy as np

logger = logging.getLogger(__name__)

class SemanticDriftAnalyzer:
    """
    Computes semantic similarity and drift between prompt texts using
    sentence-transformers embeddings (all-MiniLM-L6-v2) with embedding caching
    and an intelligent TF-IDF fallback for offline or air-gapped environments.
    """

    def __init__(self, model_name: str = "all-MiniLM-L6-v2"):
        self.model_name = model_name
        self._model = None
        self._cache: Dict[str, np.ndarray] = {}
        self._model_failed = False

    def _get_cache_key(self, text: str) -> str:
        return hashlib.sha256(text.encode("utf-8")).hexdigest()

    def _load_model(self):
        if self._model is not None or self._model_failed:
            return self._model

        try:
            from sentence_transformers import SentenceTransformer
            logger.info(f"Loading SentenceTransformer model: {self.model_name}")
            self._model = SentenceTransformer(self.model_name)
            logger.info("SentenceTransformer loaded successfully.")
        except Exception as e:
            logger.warning(f"Could not load SentenceTransformer ({e}). Falling back to TF-IDF semantic approximation.")
            self._model_failed = True
            self._model = None

        return self._model

    def _compute_fallback_similarity(self, text1: str, text2: str) -> float:
        """
        Sub-word n-gram TF-IDF cosine similarity as a high-fidelity local fallback
        if external neural weights cannot be downloaded in a restricted environment.
        """
        from sklearn.feature_extraction.text import TfidfVectorizer
        from sklearn.metrics.pairwise import cosine_similarity

        try:
            vec = TfidfVectorizer(analyzer="char_wb", ngram_range=(3, 5))
            matrix = vec.fit_transform([text1, text2])
            sim = cosine_similarity(matrix[0:1], matrix[1:2])[0][0]
            return float(np.clip(sim, 0.0, 1.0))
        except Exception:
            # Minimal token overlap fallback
            s1 = set(text1.lower().split())
            s2 = set(text2.lower().split())
            if not s1 or not s2:
                return 1.0 if s1 == s2 else 0.0
            return len(s1.intersection(s2)) / len(s1.union(s2))

    def get_embedding(self, text: str) -> Optional[np.ndarray]:
        clean_text = text.strip()
        key = self._get_cache_key(clean_text)
        if key in self._cache:
            return self._cache[key]

        model = self._load_model()
        if model is not None:
            try:
                emb = model.encode(clean_text, convert_to_numpy=True, normalize_embeddings=True)
                self._cache[key] = emb
                return emb
            except Exception as e:
                logger.error(f"Error computing embedding: {e}")

        return None

    def analyze(self, baseline_text: str, current_text: str) -> Dict[str, Any]:
        base_clean = baseline_text.strip()
        curr_clean = current_text.strip()

        # Edge cases: identical or empty
        if base_clean == curr_clean:
            return {
                "cosine_similarity": 1.0,
                "semantic_similarity": 100.0,
                "semantic_drift": 0.0,
                "model_used": self.model_name if self._model else "exact-match"
            }

        if not base_clean or not curr_clean:
            return {
                "cosine_similarity": 0.0,
                "semantic_similarity": 0.0,
                "semantic_drift": 100.0,
                "model_used": "empty-input-edge"
            }

        emb_base = self.get_embedding(base_clean)
        emb_curr = self.get_embedding(curr_clean)

        if emb_base is not None and emb_curr is not None:
            # Cosine similarity between normalized vectors = dot product
            norm_b = np.linalg.norm(emb_base)
            norm_c = np.linalg.norm(emb_curr)
            if norm_b > 0 and norm_c > 0:
                raw_sim = float(np.dot(emb_base, emb_curr) / (norm_b * norm_c))
            else:
                raw_sim = 0.0
            cos_sim = float(np.clip(raw_sim, 0.0, 1.0))
            model_info = self.model_name
        else:
            cos_sim = self._compute_fallback_similarity(base_clean, curr_clean)
            model_info = "tfidf-char-ngram-fallback"

        # Formula: Semantic Drift = (1 - Cosine Similarity) * 100
        semantic_drift = max(0.0, min(100.0, (1.0 - cos_sim) * 100.0))
        semantic_sim = max(0.0, min(100.0, cos_sim * 100.0))

        return {
            "cosine_similarity": round(cos_sim, 4),
            "semantic_similarity": round(semantic_sim, 2),
            "semantic_drift": round(semantic_drift, 2),
            "model_used": model_info
        }

semantic_analyzer = SemanticDriftAnalyzer()
