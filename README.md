# Al Dente

A library of legal AI tools built from real legal team bottlenecks, designed to be clean, secure, and reliable enough for a whole legal team to trust.

## Start here: Nonna 🍝

**Nonna is your legal team's memory for every vendor relationship.** Ask her anything about a vendor and she answers with the exact contract language. She catches it when a new contract quietly changes what was already agreed, drafts from what you've negotiated before, and never lets a deadline slip.


👉 **[Explore Nonna](https://github.com/shruthi-tuplur/al-dente/tree/main/nonna)**

👉 **[Watch a demo](https://youtu.be/741hBqVw_CY)**


## Why this exists

Legal teams negotiate with the same counterparties over and over, and attorneys are increasingly building their own AI tools to keep up. Those tools often work for one person but are not ready for a team: inconsistent results, secrets in code, confidential data sent where it should not go, and no way to measure accuracy.

Al Dente takes real legal bottlenecks and "spaghetti" (messy ideas and messy code) and turns them into tools that are cooked just right.

## The tools

| Tool | What it does | Status |
|---|---|---|
| [Nonna](https://github.com/shruthi-tuplur/al-dente/tree/main/nonna) | A legal team's memory for every vendor relationship. Remembers every clause agreed with each counterparty across MSAs, SOWs, and amendments. Answers questions in chat with cited sources, including questions across every vendor. Catches drift in new contracts, works out which contract controls when an SOW and the MSA disagree, checks every vendor against the team's playbook (with GC sign-off for exceptions), drafts the next SOW from precedent, tracks renewal and notice deadlines with Google Calendar sync, explains legal language in plain English, and gives business users a read-only view and one-page summaries. Every decision is saved to a permanent record. | Built, evals in progress |
| Too Many Cooks | Contract drift detector. Flags when a new contract quietly drifts from what was previously negotiated with that counterparty. Builds on Nonna. | An early version runs inside Nonna (drift guard and Matches / Different review). Full tool planned. |
| Despaghettify | Code audit tool. Reviews attorney-built scripts and explains, in plain English, how to make them secure and team-ready. | Planned |

Nonna and Too Many Cooks share one extraction pipeline. It currently lives in [nonna/extraction.py](https://github.com/shruthi-tuplur/al-dente/blob/main/nonna/extraction.py) and will move into `extraction/` when Too Many Cooks is built.

## Design principles

- **Start with a real problem.** Every tool comes from a bottleneck observed in actual legal work.
- **Start small.** Ship an MVP, measure it, then grow.
- **AI where it helps, deterministic code where it must be exact.** Dollar amounts, dates, and governing law are extracted with deterministic code. Messier clause language uses an LLM.
- **Humans review the output.** Every extraction and every drift flag is reviewed by an attorney before it counts.
- **Data minimization.** Each task uses only the data it needs.
- **Measure results.** Each tool has evals with clear metrics, reported in its README.
- **No CLM API required.** Manual upload is a supported path, because many legal teams do not have API access to their contract management system.

## Data

All contracts and companies in this repository are fictional, written for this project to simulate a real negotiation history: an in-house legal team at a fictional biotech (Aurelia Therapeutics) and its vendors (Lucca Biologics, Castellan Bioprocessing, and others), including amendments, SOWs, and planted drifts. Any resemblance to a real company is unintentional.

No confidential, client, or employer data is used anywhere in this repository.

Public contract sources are planned for evaluation on real-world documents:

- [SEC EDGAR](https://www.sec.gov/edgar) contract exhibits
- [CUAD](https://www.atticusprojectai.org/cuad) (Contract Understanding Atticus Dataset)

See [data/](https://github.com/shruthi-tuplur/al-dente/tree/main/data) for details.

## Repository layout

```
al-dente/
├── extraction/        # Future home of the shared extraction pipeline (see nonna/extraction.py)
├── nonna/             # Nonna (FastAPI backend, React frontend, Postgres schema)
├── too_many_cooks/    # Contract drift detector (planned)
├── despaghettify/     # Code audit tool for attorney-built scripts (planned)
├── data/              # Sample contracts, synthetic versions, answer keys
├── evals/             # Accuracy and drift detection evaluations
└── tests/             # pytest test suite
```

## Getting started

Requires Python 3.12+, [uv](https://docs.astral.sh/uv/), PostgreSQL, and Node.js.

```bash
git clone https://github.com/shruthi-tuplur/al-dente.git
cd al-dente
uv sync                          # install Python dependencies
cp .env.example .env             # then add your own API key and database URL

createdb al_dente
psql al_dente -f nonna/db/schema.sql
psql al_dente -f nonna/db/seed.sql
psql al_dente -f nonna/db/seed_more_vendors.sql

uv run pytest                    # run the test suite
```

To run Nonna locally, see [nonna/README.md](https://github.com/shruthi-tuplur/al-dente/blob/main/nonna/README.md#run-it-locally).

API keys and database credentials are read from environment variables only and are never committed.

## Stack

Python, FastAPI, SQLAlchemy, PostgreSQL, React, TypeScript, Vite, pytest, Claude API, Google Calendar API.

## Roadmap

- [x] Shared extraction pipeline: liability cap, governing law, payment terms, indemnification
- [x] Nonna: upload with attorney-confirmed intake, extraction, review, and version history across MSAs, SOWs, and amendments
- [x] Ask Nonna: chat that answers questions through read-only database lookups, with sourced cards
- [x] Drift guard: changes to agreed terms require an intentional approval with a note
- [x] Corrections: attorneys fix extracted values, with the original kept in an append-only log
- [x] Review dashboard: pending terms shown next to what's agreed, marked Matches or Different
- [x] Library: every vendor, contract, and clause, including a full verbatim clause catalog by topic
- [x] Questions across all vendors: compare an agreed term across every counterparty, with exact filtering in code
- [x] Source links: tap a source in chat and the contract opens with that section highlighted
- [x] Which term controls: when an SOW and the MSA disagree, Nonna lines up the evidence and the attorney makes the call
- [x] Playbook: every vendor checked against the team's standard positions, with GC sign-off recorded for exceptions
- [x] Drafting from precedent: the next SOW drafted from agreed language, labeled verbatim or adapted, with flagged numbers and blanks
- [x] Deadlines: renewal and notice deadlines, synced to Google Calendar
- [x] Plain-English explanations: highlight legal language and Nonna explains it, quoting the contract's own definitions
- [x] Decision history: every upload, approval, correction, and call, with CSV export
- [x] Read-only access for business users, enforced on the server, plus one-page vendor summaries
- [ ] Nonna evals: extraction accuracy per clause type and a hallucination test set
- [ ] Too Many Cooks MVP: side-by-side drift report with approve and reject flow
- [ ] Too Many Cooks evals: detection rate and false positives on planted drifts
- [ ] Despaghettify MVP: security and reliability checks for Python scripts, plain-English report
- [ ] Despaghettify case study: before and after on early versions of Nonna and Too Many Cooks
