# Outline: Prompt to playlist: what audio reranking changed

Untitled Tape · Jan 8 slot · pillar 2 · target 1,600 words
Repo: https://github.com/rproskuryakov/build-your-playlist · Demo: https://untitledtape.com

**Thesis:** text about artists gets you to the right artists. It cannot choose which of their tracks fit. A small text-audio model can, and the smallest of the three I tried was good enough.

**Other titles**
- Choosing the right song, not just the right artist
- Reranking playlists by ear: CLAP vs. MuQ-MuLan vs. TTMR++

## 1. The problem (200 words)
- Open with one prompt and two track lists, before and after. Pick it from `instruments-vocals` or `mood`.
- Every track inherits its artist's genres, so the track choice inside an artist is random.

## 2. First stage: find artists (350 words)
- Catalog: 18,189 artists, 2.12M tracks, from Wayback captures of everynoise.com.
- Gemini turns the prompt into genres, artists, moods, BPM range and a `sound` caption (structured output).
- Dead end: embedding 1.17M tracks from title, artist and genres. It took hours and said little. Replaced with LLM-written artist descriptions, 384 dims, pgvector HNSW.
- Genre rank and embedding rank fused with reciprocal rank fusion (RRF).
- Detail worth a paragraph: artist names are left out of the embedded text, because words in names matched prompts about sound.
- Numbers (artist-level judge, 0–2): 1.36 with semantic search off, 1.59 with it on.

**Diagram:** prompt → parser → {genre match, description embedding} → RRF → top artists → audio rerank → 30 tracks.

## 3. Second stage: listen to the tracks (350 words)
- Up to 8 candidates per artist, embedded from 30-second Deezer previews.
- Query is the raw prompt or Gemini's caption of the sound.
- Two variants: audio similarity alone, or RRF with the artist rank.
- Code: the `scored` CTE from `RERANK_TRACKS_SQL` in `backend/app/search.py`.

## 4. Results (400 words)
Judge: `gemini-3.5-flash` rates each track from the audio alone, without title or artist. 42 prompts, 30 tracks each.

| Method (caption, fused) | @10 | @30 | instruments / vocals @30 | like-artist @30 |
|---|---|---|---|---|
| Baseline (random tracks of each artist) | 1.24 | 1.13 | 0.81 | 0.98 |
| LAION-CLAP | 1.05 | 1.04 | 0.89 | 0.98 |
| MuQ-MuLan | 1.50 | 1.36 | 1.17 | 1.11 |
| TTMR++ | 1.49 | 1.37 | 1.13 | 1.19 |

| Model | Params | Dims | Audio embed per preview (M1 Pro) | Text embed | Peak RAM |
|---|---|---|---|---|---|
| LAION-CLAP | 194M | 512 | 0.16 s | 29 ms | 0.8 GB |
| MuQ-MuLan | 663M | 512 | 2.13 s | 48 ms | 3.6 GB |
| TTMR++ | 162M | 128 | 0.11 s | 32 ms | 1.6 GB |

Points to make
- TTMR++ fused: 36 of 42 prompts better than baseline.
- CLAP made it worse than random. Say so plainly.
- The caption matters a lot for MuLan's audio-only score (1.27 → 1.35), little for TTMR++.
- Serving cost: only the text tower is needed at search time (500 MB of 1.9 GB), about 55 ms per search, 9 s to load.

## 5. Pitfalls (250 words)
- The judge is an LLM, from the same family as the parser and caption writer. I have not measured how far it agrees with my own ears.
- Candidates are limited to tracks all three models embedded.
- Previews depend on the caller's country: from Georgia some well-known bands return almost nothing.
- Licences: MuQ-MuLan is CC BY-NC 4.0; TTMR++ code is MIT but the weights state no licence.

## 6. Close (80 words)
What is next, repo link.

## Before writing
- [ ] **Decide what to say about production.** `backend/fly.toml` does not set `TRACK_RERANK`, the image is built without torch, and only the 6.3k eval candidate tracks have vectors. So the live site does not rerank. Either ship it or write "measured in an experiment".
- [ ] The portfolio entry says tracks are reranked by audio embeddings. Same issue.
- [ ] Rate about 100 tracks yourself and report agreement with the judge.
- [ ] Export one before/after playlist for the opening.

## LinkedIn hook
"I added a music model to my playlist generator. One of the three I tried did worse than picking songs at random."
