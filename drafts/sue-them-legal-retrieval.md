# Outline: HyDE, hybrid search and reranking on legal text

Sue Them · Feb 5 slot · pillar 2 · target 1,900 words
Demo: https://suethem.app · repo not linked from the portfolio

**Thesis:** the usual RAG upgrades are not free wins. On statutes, full-text fusion and cross-encoder reranking made retrieval worse, HyDE helped a little at a latency cost, and dull fixes (headings in chunk labels, deduplicating repeated clauses) mattered.

**Other titles**
- Three RAG upgrades on employment law, two made it worse
- My rerankers halved hit@1

## 1. The problem (200 words)
- Workers ask in lay words ("my boss fired me today, when do I get my last cheque?"). The law answers in statutory words (Lab. Code § 201).
- Two corpora: California Labor Code and wage orders, and Australian Commonwealth law.
- A wrong provision is worse than no answer.

## 2. Setup (300 words)
- Section-aware chunker, 1,500-character cap, citation breadcrumb, `gemini-embedding-2` at 768 dims, pgvector.
- Eval: 28 California and 42 Australian worker-style questions with expected sections. hit@1, hit@5, MRR.
- Small sets: one question is 2.4 to 3.6 points.
- Trap: `gemini-embedding-2` ignores the `taskType` field and wants the task as a text prefix.

## 3. Hybrid full-text search (200 words)
| Retrieval (California, 28 q) | hit@1 | MRR |
|---|---|---|
| Vector + full-text + HyDE | 0.68 | 0.81 |
| Vector + HyDE | 0.86 | 0.91 |

Full-text fusion is now opt-in.

## 4. HyDE (300 words)
- Ask the model for a 3–5 sentence passage in statute style, embed it as a document, fuse with the query ranking by RRF.
- Code: `hyde_prompt` and the three-ranking `rrf` in `etl/src/suethem_etl/rag.py`.

| California, 28 q, Neon from a laptop | hit@1 | MRR | median latency |
|---|---|---|---|
| Query only | 0.86 | 0.91 | 1.2 s |
| With HyDE | 0.89 | 0.93 | 2.9 s |

- hit@5 and hit@10 did not move. Off by default in the API: one more top-1 hit for more than double the latency.

## 5. Cross-encoder reranking (400 words)
30 candidates, reranker score replaces the fused order. CPU. HyDE on in every row.

| Reranker | AU hit@1 | AU hit@5 | AU MRR | US hit@1 | US hit@5 | US MRR |
|---|---|---|---|---|---|---|
| None | 0.86 | 0.98 | 0.91 | 0.71 | 1.00 | 0.82 |
| bge-reranker-base | 0.48 | 0.79 | 0.61 | 0.46 | 0.82 | 0.60 |
| bge-reranker-v2-m3 | — | — | — | 0.39 | 0.79 | 0.54 |
| ms-marco-MiniLM-L-6-v2 | 0.48 | 0.71 | 0.58 | 0.43 | 0.64 | 0.57 |

- hit@10 stays 0.86 to 0.96, so the right section is usually still there, just pushed down.
- Hypotheses to test, not yet findings: lay question vs. statutory register; near-duplicate provisions; throwing away the first-stage rank.

## 6. What did help (300 words)
- Section heading in the chunk label (AU, no HyDE): hit@5 0.81 → 0.90, MRR 0.75 → 0.81.
- Wage orders: 17 industry orders repeat the same clauses and crowded out the statute. One chunk per "family" (first 160 letters and digits) took hit@5 from 0.89 to 0.96.
- Chunk size, six caps from 600 to 3,200: 1,500 kept. 900 looked better on all 42, but only on the tuning half.

## 7. Pitfalls (200 words)
- The answer prompt named California for every question, so Australian questions were refused: 35 of 40 before, 5 of 40 after. Retrieval metrics could not see it; the answer eval did.
- pgvector HNSW filters after the nearest-neighbour search; use `hnsw.iterative_scan` with several jurisdictions.
- A licence to fetch is not a licence to embed or show commercially.
- The question sets are drafts and no lawyer has reviewed them.

## Before writing
- [ ] **Check that Sophia Ritchie is fine with publishing** (content plan).
- [ ] **Sanity-check the rerankers** on a few obvious pairs. A drop this large needs a bug ruled out first.
- [ ] Try reranker score fused with the first-stage rank, not replacing it.
- [ ] Rerun HyDE on/off on one commit and one index, both markets. The table in section 4 predates the wage orders, so it does not match the US "None" row in section 5.
- [ ] Leave rerank latency out unless remeasured: the runs vary from 3 s to 25 s.
- [ ] mxbai, gte and zerank runs produced no results. Rerun or omit.
- [ ] `HYDE_SYSTEM` in `backend/app/services/legal_search.py` still says "California Labor Code" for every jurisdiction. Fix it, or name it as a pitfall.
- [ ] Say "tested on my own eval set", and that this is not legal advice.

## LinkedIn hook
"I added a reranker to my legal search. hit@1 went from 0.86 to 0.48."
