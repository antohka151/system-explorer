# Security Master & Reference Data

The source of truth for **what an instrument is, over time**.

## Contents
- Identifier mappings over time: internal ID ↔ ISIN / SEDOL / CUSIP / RIC / ticker / FIGI.
- Corporate actions: splits, dividends, mergers, spin-offs, name/ticker changes.
- Universes & index membership **as of each date** (survivorship-free).
- Trading calendars, sessions, holidays, currencies.

## Why ML engineers must care
- **Tickers get reused.** Joining on ticker across years silently merges different companies.
- **Adjusted prices depend on corporate actions applied PIT.** Back-adjusting with today's factors is a form of lookahead if done naively in features.
- **Universe membership** changes daily; training on today's index members is survivorship bias.

Used by the [PIT Join Engine](node:fs-pit-join) for every training set build.
