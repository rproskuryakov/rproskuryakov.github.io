+++
title = "Build Your Playlist"
description = "Builds a Spotify playlist from a natural-language prompt, using semantic search over 18k artists"
weight = 5

[extra]
link_to = "https://github.com/rproskuryakov/build-your-playlist"
+++

A small website that turns a prompt such as "calm focus music for coding" into a playlist. Gemini parses the prompt into genres, mood and a caption of the sound. Candidate artists are found by semantic search over LLM-written artist descriptions, and their tracks are reranked by audio embeddings. Playlists can be saved to Spotify.

## Data pipeline

- A Scrapy crawler collects genre and artist pages from the Wayback Machine into R2
- ETL loads about 2.1M tracks from 18.4k artist profiles into Postgres
- Million Song Dataset tags and Essentia audio features (mood, danceability, embeddings) enrich the catalog
- An evaluation harness scores playlists on 42 prompts with an LLM judge

## Stack

Astro and React on Cloudflare Workers, FastAPI, Postgres with pgvector.
