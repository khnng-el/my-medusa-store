# PL-04 dev retrieval

48 cases, 36 positive/12 negative. BM25 Recall@3=0.8611111111111112, MRR@3=0.8472222222222222, no-answer=1. Selected cosine=0.86; dev-gate-only-passed.

Review records.jsonl, every threshold in retrieval.json, especially false positives/empty positives and multi-source misses. Do not interpret threshold replay time as threshold-specific request latency. No held-out/LLM/catalog data. Next: AG-02 needs an explicit retrieval choice and claim validation, plus live rubric when key exists.
