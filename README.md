# Baker's Percent

Store bakery formulas as baker's percentages (flour = 100%) and scale by target pieces, dough weight, or pan area ratio with sublinear adjustments for salt and leavening, scale-resolution rounding checks, and a printable pre-weigh production sheet.

![Screenshot](apps/bakers-percent/docs/screenshot.png)


## This repository

```text
apps/bakers-percent/   the app: React + Vite frontend, Rayfin data model (rayfin/), tests, demo walkthrough
shared/         shared package (@x10/shared): data store, sign-in runtime, UI kit, charts
tools/          deploy, seed, SQL and secrets-check scripts
```

Quick start (no Fabric tenant needed, runs in demo mode with sample data):

```bash
npm install
npm run dev
```

## The problem & standard

When a home or small-batch recipe is multiplied by 10× or 12× for a fair or cafe run, naive linear multiplication makes dough salty, over-leavened, and misaligned with kitchen scale resolution, while pan changes are guessed by eye. Baker's Percent applies standard baker's percentage math (total flour = 100%, hydration = `(liquid + 0.75 × egg) ÷ flour`), geometric pan area ratios (`πr²` / `l × w`), sublinear scaling (`f^0.85` above 2×), a 4× untested-scale guard, and a 3% per-line rounding limit.

## What it looks like

- **Centrepiece (Layered Bowl):** A glass mixing bowl in cross-section on a floured bench with a calibrated 100% flour gauge on the left. Each ingredient is a coloured layer sized by scaled grams; sublinear lines display dashed ghost lines where naive multiplication would have landed, rounding errors above 3% notch the rim, and pan mode slides a pan-ratio silhouette over the bowl.
- **Lenses (`1`–`5`):** Baker's %, Grams, Role, Rounding, Linear vs adjusted.
- **Tools:** Bowl, Recipe card, Scale sheet, Test notes, Pan drawer, About.
- **Fallbacks:** Accessible List view toggle (`Bowl` / `List`), `?nowebgl` (pure SVG natively), and reduced-motion support.

## Prerequisites

- Microsoft Fabric Apps workload on a workspace with capacity and Edit permission.
- Node 20+.

## Run locally

```bash
# From repo root
npm install
cd apps/bakers-percent
npm run dev          # Demo mode (seed + persona switcher) on port 5263
npm run dev:fabric   # Connected to Microsoft Fabric
```

## Deploy

```bash
cd apps/bakers-percent
npx rayfin up --workspace-id <workspace-id>
```

## Seed & admin setup

```bash
cd apps/bakers-percent
npm run seed:fabric -- --admin-email you@org.com
```

Assign the Head baker role by marking the user's `Person` record `isAdmin = true`.

## How it works

| Entity | Key fields | Row security |
| --- | --- | --- |
| `Recipe` | `name`, `kind`, `yieldCount`, `pieceGrams`, `panShape`, `testedAtScale` | Reads open; create/update/delete `claims.sub.eq(item.ownerSub)` |
| `RecipeLine` | `recipeId`, `ingredient`, `grams`, `role`, `scaling`, `scaleResolution` | Reads open; create/update/delete `claims.sub.eq(item.ownerSub)` |
| `Batch` | `recipeId`, `bakerSub`, `targetPieces`, `factor`, `producedOn` | Reads open; create/update/delete `claims.sub.eq(item.ownerSub)` |
| `ScaleNote` | `recipeId`, `authorSub`, `factor`, `outcome`, `note` | Reads open; create/update/delete `claims.sub.eq(item.authorSub)` |

Pure scaling rules live in `src/domain/scaling.ts` and constants in `src/domain/config.ts`. Head baker sign-off (`testedAtScale`) and cross-owner house recipe edits are enforced in `src/domain/store.ts`.

## Known limits

- Admin-only `testedAtScale` sign-off is enforced in domain functions (`src/domain/store.ts`) because Rayfin's row-policy DSL does not inspect `Person.isAdmin`.
- Print layout relies on browser print styling.

## Later

- Multi-stage preferment / levain sub-formulas.
- Batch cost rollup from supplier flour prices.

## Gallery

**Title:** 12 Days of Fabric Apps: Day 4.1 – Baker's Percent

**Blurb:** Scaling a holiday cookie recipe tenfold for the fair shouldn't end in salty dough or guesswork pan swaps. Baker's Percent is a Fabric App built for AI at Work that stores formulas against 100% flour inside a live cross-section mixing bowl. Switch between pieces, weight, and pan area ratios, watch sublinear ghost lines hold salt and leavening in check, fix rounding errors above 3% in one click, and print a pre-weigh production sheet whose totals always match the bowl.

**Tags:** `Partner | 12 Days of Fabric Apps`

## License

MIT. See [LICENSE](LICENSE).
