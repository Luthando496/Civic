# Product brief

## Problem
Residents report water, electricity, road, waste, streetlight, sewage and
infrastructure problems with little visibility of what happens next.

## Users
| Role | Can |
|---|---|
| Visitor | Read public reports |
| Resident | Submit reports, confirm others' reports, track their own |
| Moderator | Review reports, change statuses, handle inappropriate content |
| Administrator | Manage users, roles and settings |

## Requirements
- Report with title, category, description, photos, map location and optional suburb.
- Public list, detail pages and map, with a list alternative to the map.
- One confirmation per user per report, never on their own report.
- Status lifecycle with a timeline entry for every change.
- Resident and moderator dashboards, and analytics from real data only.

## Principles
- Never imply an official municipal connection or invent responses.
- Community confirmation is evidence, not verification.
- Usable on slow, expensive mobile connections.

## Decisions (defaults accepted at Phase 2 approval; changeable)
1. Report text and pin appear immediately; photos wait for moderator review.
2. Photos are optional.
3. Development uses a hosted Supabase project (no local Docker).
4. Analytics are staff-only at first.
