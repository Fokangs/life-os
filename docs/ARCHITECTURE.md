# LIFE OS architecture direction

## Domain boundaries
- Identity & Access: users, sessions, world membership, permissions.
- World: universe configuration, simulation clock, world context and rules.
- Characters: identity, profession, sector memberships, personality, goals, routines.
- Social: accounts, posts, comments, reactions, followers, conversations and notifications.
- Intelligence: news sources, media accounts, rumors, verification, relevance scoring and content distribution.
- Simulation: event queue, autonomous schedules, NPC decisions, consequences and replayable event log.
- Economy: organizations, contracts, sponsorships, income, expenses and wallet ledger.
- AI: provider adapters, context assembly, memory retrieval, decision schemas and validation.

## Context-aware relevance
Each content item should carry world ID, sector, source account, involved character IDs, location, simulation timestamp, verification state and event ID. Rank content using profession/sector match, character interests, relationship proximity, location, recency, current goals and direct involvement. Relevance changes ranking, not factual status. Rumors must remain visibly unverified until a trusted in-world verification event changes their status.

## Event-driven consistency
Every world event receives a unique ID and idempotency key. Apps consume the same event and create app-specific projections. A single event may produce a news article, social post, message and notification, but those projections must reference the same source event to avoid contradictory duplicate canon.

## Offline simulation
Use durable scheduled jobs, not a continuously running loop per NPC. On reconnect, process due jobs in bounded batches, advance the simulation clock, apply deterministic state transitions, then request AI decisions only for high-impact situations. Store both simulation time and real processing time.

## AI safety and correctness
AI providers propose structured decisions; domain services validate permissions, world boundaries, character capabilities, chronology, budgets and rumor status before applying them. The model never writes directly to the database. Store provenance for generated content and keep player-authored world context distinguishable from simulated claims.

## Production target
Recommended later stack: PostgreSQL + pgvector, Redis + BullMQ, WebSockets, object storage, NestJS services, React web, React Native mobile and Tauri desktop. Keep provider adapters replaceable and support local models where hardware permits. External model usage may incur costs; do not assume advanced AI is free.
