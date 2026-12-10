---
version: 1
slug: "src-routes-index-tsx"
primary_target: "src/routes/index.tsx"
related_targets: ["src/routes/marketplace.tsx"]
---

# Surface Brief: UiTM STEP Landing & Marketplace

- **Scope & visitor mode:** `/` (Persuade) and `/marketplace` (Operate) for verified Universiti Teknologi MARA students across 34 campuses in Malaysia.
- **Audience & task:** Students searching for or offering academic, creative, and technical services priced in MYR (`RM`), choosing between local-campus handover and nationwide 34-campus delivery, gated to 10-digit `@student.uitm.edu.my` accounts.
- **Evidence & constraints:** Live PostgreSQL seed listings (27 active gigs, 5 skill tags, 30 verified reviews), existing media under `public/images/`. Never invent student counts, testimonials, or unbacked escrow promises.

## Direction contract

THESIS: UiTM STEP opens with a split campus-photo hero modernized from the legacy site — frosted translucent search and 3 tilted real-PostgreSQL student showcase cards — leading directly into the binary Your Campus vs. All Campuses scope strip and the Faculty Pinboard & Critique Wall in UiTM Royal Purple & Gold.

OWN-WORLD: Split hero backdrop (`hero_bg.jpg` under a `#FAF8FD`/`#F2EFF7` scrim with stationary `#330066` and `#FFD700` ambient depth) holding frosted white translucent search and showcase cards (`backdrop-filter: blur(18px)` scoped strictly to the hero), transitioning into the matte lavender-linen pinboard ground (`#F2EFF7`), crisp uncoated white paper flyers (`#FFFFFF`), deep UiTM Royal Purple (`#330066`) primary actions, and matte UiTM Gold (`#FFD700` / `#B89200`) tape pins and accents.

STORY: A visiting or signed-in UiTM student immediately reads "Student talent, tailored for you.", sees 3 clickable real-DB student listings with real RM rates and review counts on the right, searches or picks a popular skill chip straight to `/marketplace`, or scrolls into the `Your Campus` vs `All Campuses` scope strip, the live filterable 4-column Faculty Pinboard Wall, `Popular Services`, `Why Choose UiTM STEP?`, the live PostgreSQL `What Students Love About STEP` review marquee, `Guides to Help You Grow`, and the Royal Purple closing CTA banner.

FIRST VIEWPORT: Sticky `64px` UiTM Royal Purple (`#330066`) masthead (`STEP.svg` + `UiTM STEP` wordmark left, `Marketplace`, `How It Works`, `Guides` center with `#FFD700` active/hover accents, `Login` + `#FFD700` `Register` pill right); below it, a 12-column split hero over `hero_bg.jpg` with `<h1>` ("Student talent, tailored for you."), 1-sentence value prop, frosted search bar ("What service do you need today?" + `#330066` Search pill), and popular skill tag chips on the left, paired on desktop with 3 asymmetric tilted frosted showcase cards (`-2deg`, `+1.5deg`, `-1deg`) from real Postgres listings on the right, leading into the `Your Campus` vs `All Campuses` scope strip below.

FORM: Faculty Pinboard & Critique Wall (candidate 4 from ordered list, translated to the original UiTM Royal Purple & Gold palette per user steer, with modernized split hero opening per user follow-up brief), seed:48457c867ae2694b.

FINISH: unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance
