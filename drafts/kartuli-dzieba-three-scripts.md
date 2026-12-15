# Outline: Fuzzy matching across Georgian, Latin and Cyrillic

Kartuli Dzieba · May 28 slot · pillar 2 · target 1,700 words
Repo: https://github.com/rproskuryakov/kartuli-dzeba · Demo: https://kartulidzeba.app

**Thesis:** a small transliteration table, a crude stemmer and tiered match weights go a long way for names and titles. They stop at meaning, where embeddings take over.

**Other titles**
- "hamleti" should find ჰამლეტი
- Search in three alphabets without a search engine

## 1. The problem (200 words)
- One Tbilisi event listing, visitors who type Georgian, English or Russian, often in the wrong alphabet for the title.
- Georgian adds case endings and postpositions: ჯაზში is "in jazz".

## 2. Rules first: filters as chips (250 words)
- Dates, time of day, price, district and category are pulled out and masked, so later rules ignore them.
- Lower-casing keeps string indices aligned, so removing a chip edits the typed query.
- What is left over goes to text matching.

## 3. Transliteration (300 words)
- Two letter maps to rough Latin (`src/lib/translit.ts`); match both the raw and latinized tokens.
- A cross-script match is weighted 0.9, so same-script wins ties.
- Deliberate collisions: თ/ტ → t, ფ/პ → p, ც/წ → ts, ჩ/ჭ → ch, ქ/კ → k.

## 4. Fuzziness in tiers (350 words)
| Match | Score |
|---|---|
| Exact | 1.0 |
| Prefix (3+ letters) | 0.8 |
| Edit distance 1 (4+ letters) or 2 (8+) | 0.6 |
| Same stem (loose only) | 0.5 |
| Substring (loose only) | 0.35 |
| Distance 2 on 5+ letters (loose only) | 0.3 |

- Then multiplied by field weight: title 3, tags 2.5, venue 2, place 1.5, description 1.
- Loose matching runs only when strict finds nothing, and words are loosened before any filter is dropped.
- Synonyms and related words (at half weight).

## 5. Georgian stemming without a library (250 words)
- A longest-first ending list, then one more final-vowel strip (`stem` in `src/lib/search.ts`).
- Why only one case ending: a second cut turns თბილისი ("Tbilisi") into თბილ ("warm").
- Postgres has no Georgian text-search configuration (`simple` plus `pg_trgm`).

## 6. Error cases (300 words)
Computed with `latinize` and `levenshtein` from the repo:

| Typed | Meant | Latin forms | Distance | Note |
|---|---|---|---|---|
| шекспир | შექსპირი | shekspir / shekspiri | 1 | works |
| `shakespeare` | შექსპირი | shakespeare / shekspiri | 5 | English spelling is not transliteration; needs synonyms |
| гамлет | ჰამლეტი | gamlet / hamleti | 2 | too far for 6 letters; found only through the English title |
| чайковский | ჩაიკოვსკი | chaykovskiy / chaikovski | 2 | й → y vs. ი → i |
| щелкунчик | მაკნატუნა | — | 11 | a different word, not a spelling |

## 7. Where string matching stops (300 words)
30 mood and intent queries ("something romantic for a date"), relevant results in the top 8:

| System | Relevant @8 | Queries with nothing relevant |
|---|---|---|
| Rules and fuzzy matching | 2.17 | 11/30 |
| Gemini parses the query | 4.33 | 3/30 |
| Shipped, with embeddings | 6.27 | 0/30 |

- These queries were chosen to be hard for word matching. They are not a traffic sample.
- Gemini and the embedding run in a Cloudflare Worker; the rules parser stays as the fallback.
- Close: what each layer is for, repo link.

## Before writing
- [ ] Check who or what wrote `scripts/semantic-eval/labels.json`, and say so in the post. If an LLM did, spot-check it.
- [ ] Add a small name-search eval (artist, venue, title across scripts). Section 7 covers moods, not the subject of the title. `scripts/semantic-eval/names.json` may be a start.
- [ ] Rerun section 7 on a current build; semantic search only landed on Dec 12, and May is far off.
- [ ] Try the two easy fixes (Russian г/Latin h, й handling) and report before and after.
- [ ] Spelling: the repo is `kartuli-dzeba`, the site says "Kartuli Dzieba". Use the site's.

## LinkedIn hook
"Three alphabets, one search box. Here is what a 30-line transliteration table fixes, and what it cannot."
