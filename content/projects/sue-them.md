+++
title = "Sue Them"
description = "Legal-tech demo for California employment law: workers build an evidence-backed case file, attorneys get anonymized leads"
weight = 2
+++

A two-sided app. Workers describe what happened in a guided chat, and the app extracts facts, a timeline and evidence into a case file with claims, strength and estimated compensation. Attorneys receive anonymized leads, and the worker's identity is released only when an attorney unlocks the lead.

## Stack

- React Router v7 (SSR), React 19, Tailwind CSS v4 and shadcn/ui, deployed as a Cloudflare Worker
- FastAPI backend with a WebSocket intake chat (scripted or Gemini-backed)
- Postgres schema managed with Flyway migrations
