---
name: UiTM STEP
description: Faculty Pinboard & Critique Wall design system for UiTM's 34-campus verified student talent marketplace.
colors:
  uitm-purple: "#330066"
  uitm-purple-hover: "#24004A"
  uitm-purple-soft: "#4F1A85"
  uitm-gold: "#FFD700"
  uitm-gold-hover: "#F0C800"
  uitm-gold-border: "#B89200"
  uitm-gold-tape: "rgba(242, 210, 92, 0.72)"
  hero-star-amber: "#D99B00"
  verified-emerald: "#0B5E48"
  verified-emerald-token: "#0F7B5F"
  verified-bg: "#F1F8F5"
  notice-amber-bg: "#FFFBE8"
  notice-amber-ink: "#8A6D00"
  hero-backdrop: "#FAF8FD"
  ground-linen: "#F2EFF7"
  surface-paper: "#FFFFFF"
  hero-glass-surface: "rgba(255, 255, 255, 0.8)"
  hero-glass-card: "rgba(255, 255, 255, 0.84)"
  hero-glass-chip: "rgba(255, 255, 255, 0.74)"
  chalk-lavender: "#FAF9FC"
  preview-lavender: "#F6F4FA"
  surface-subtle: "#EAE3F4"
  ink-primary: "#14111D"
  ink-charcoal: "#1B112B"
  ink-secondary: "#4B3D60"
  ink-subtitle: "#5C4E73"
  ink-muted: "#65577B"
  rule-hairline: "#E2DAEE"
  card-hairline: "#E5DFEF"
  pill-border: "#DCD3EC"
  tearoff-dashed: "#D7CDE6"
  card-hover-border: "#C9BBE2"
  scrollbar-thumb: "#C7B9DF"
typography:
  hero-display:
    fontFamily: "Cause, Reddit Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3.625rem"
    fontWeight: 700
    lineHeight: 1.06
    letterSpacing: "-0.03em"
  display:
    fontFamily: "Cause, Reddit Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 700
    lineHeight: 1.15
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Cause, Reddit Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Cause, Reddit Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.3125rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Reddit Sans, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 400
    lineHeight: 1.5
    letterSpacing: "0em"
  label:
    fontFamily: "JetBrains Mono, ui-monospace, SFMono-Regular, Menlo, monospace"
    fontSize: "0.625rem"
    fontWeight: 700
    lineHeight: 1.4
    letterSpacing: "0.05em"
rounded:
  xs: "4px"
  sm: "6px"
  md: "8px"
  lg: "12px"
  xl: "16px"
  pill: "9999px"
spacing:
  xs: "6px"
  sm: "12px"
  md: "16px"
  lg: "24px"
  xl: "40px"
components:
  button-primary:
    backgroundColor: "{colors.uitm-purple}"
    textColor: "{colors.surface-paper}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-primary-hover:
    backgroundColor: "{colors.uitm-purple-hover}"
  button-gold:
    backgroundColor: "{colors.uitm-gold}"
    textColor: "{colors.uitm-purple}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  button-gold-hover:
    backgroundColor: "{colors.uitm-gold-hover}"
  button-outline:
    backgroundColor: "{colors.surface-paper}"
    textColor: "{colors.uitm-purple}"
    rounded: "{rounded.pill}"
    padding: "10px 20px"
  input-hero-search:
    backgroundColor: "{colors.hero-glass-surface}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.xl}"
    height: "60px"
    padding: "8px"
  input-search:
    backgroundColor: "{colors.chalk-lavender}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.md}"
    height: "40px"
    padding: "0 12px 0 36px"
  chip-tag:
    backgroundColor: "{colors.surface-paper}"
    textColor: "{colors.ink-charcoal}"
    rounded: "{rounded.pill}"
    padding: "6px 14px"
  chip-tag-active:
    backgroundColor: "{colors.uitm-purple}"
    textColor: "{colors.surface-paper}"
  chip-hero:
    backgroundColor: "{colors.hero-glass-chip}"
    textColor: "{colors.ink-charcoal}"
    rounded: "{rounded.pill}"
    padding: "6px 14px"
  segmented-campus:
    backgroundColor: "{colors.ground-linen}"
    textColor: "{colors.ink-secondary}"
    rounded: "{rounded.md}"
    padding: "2px"
  nav-masthead:
    backgroundColor: "{colors.surface-paper}"
    textColor: "{colors.ink-primary}"
    height: "76px"
  card-hero-showcase:
    backgroundColor: "{colors.hero-glass-card}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "20px"
    width: "296px"
  card-flyer:
    backgroundColor: "{colors.surface-paper}"
    textColor: "{colors.ink-primary}"
    rounded: "{rounded.lg}"
    padding: "16px"
---

# Design System: UiTM STEP

## Overview

**Creative North Star: "The Faculty Pinboard & Critique Wall"**

UiTM STEP digitizes the campus faculty noticeboard into a calm, legible peer-to-peer marketplace for verified Universiti Teknologi MARA students across 34 campuses. On the landing page, a split campus-photography hero introduces frosted white translucent search and three tilted real-listing showcase cards over a soft `#FAF8FD`-to-`#F2EFF7` scrim, then hands off directly to the 34-campus directory strip and the matte cool lavender-linen pinboard wall where crisp uncoated white paper flyers are anchored by deep UiTM Royal Purple chrome and translucent matte UiTM Gold masking tape.

Every visual decision serves peer verification and rapid price-plus-campus scanning: rectangular emerald verification seals identify each seller's campus branch, horizontal dashed tear-off footers separate tabular `RM` pricing and ratings from the service pitch, and interactive filter controls live directly at the top of the pinboard wall. Frosted glass (`backdrop-filter: blur`) is scoped exclusively to the opening hero surface over campus photography; across the pinboard wall, workflow panels, and sub-pages, dark-mode gradients, glassmorphism, and hard neobrutalist offset shadows remain deliberately absent so the tactile contrast between linen board and pinned paper carries the surface.

**Key Characteristics:**
- Split campus-photo hero with frosted translucent search bar, popular skill chips, and three asymmetric tilted showcase cards pulled from live database listings.
- Tactile matte lavender-linen board paired with crisp white paper flyer cards and subtle plum-tinted ambient lift.
- Dual-strip angled gold masking tape and perforated horizontal tear-off footers with semicircular linen punch-hole cutouts.
- Deep UiTM Royal Purple primary actions and typographic anchors balanced by constrained, high-contrast UiTM Gold accents.
- Monospace tabular metadata (`JetBrains Mono`) for campus verification seals, `RM` pricing, review counts, and 4-stage order badges.

## Colors

A cool lavender-tinted neutral foundation (`#FAF8FD` hero canvas and `#F2EFF7` linen ground to `#FFFFFF` paper) paired with UiTM Royal Purple (`#330066`), warm gold tape and verification accents (`#FFD700` / `#B89200`), and semantic emerald campus seals (`#0B5E48`).

### Primary
- **UiTM Royal Purple** (#330066): Primary brand color for the sticky masthead mark tile, primary pill CTAs, hero `you.` accent word, active filter chips, active campus-scope switch segments, page display headings, primary showcase avatar, and tabular `RM` prices.
- **Deep Royal Purple** (#24004A): Hover and pressed state for solid Royal Purple buttons.
- **Soft Royal Purple** (#4F1A85): Secondary avatar monogram fill on the third hero showcase card slot.

### Secondary
- **UiTM Gold** (#FFD700): High-visibility secondary CTA fill (`Verify Student Email`), stationary hero ambient glow (`28%` radial peak), text selection highlight (`::selection` paired with `#330066` ink), and active tag count badge color inside selected Royal Purple filter chips.
- **Gold Hover** (#F0C800): Hover state for solid UiTM Gold pill CTAs.
- **Burnished Gold** (#B89200): Accessible gold border and ring color on light surfaces—used for `:focus-visible` outlines (`2px`), active navigation underlines, and masking-tape edge hairlines (28% opacity).
- **Masking Tape Gold** (rgba(242, 210, 92, 0.72)): Translucent matte tape strips pinning the top-left and top-right corners of every flyer card.
- **Hero Star Amber** (#D99B00): Fill and stroke color for rating stars inside frosted hero showcase cards, deepened from `#FFD700` for crisp contrast on translucent white.

### Tertiary
- **Verified Emerald** (#0B5E48): Text, 45%-opacity border color on rectangular `VERIFIED · <CAMPUS>` seals inside flyer cards and hero showcase cards, and second hero showcase avatar fill (note: `:root` defines `--verified-emerald` as `#0F7B5F`, while `FlyerCard.tsx` and `HeroSection.tsx` ship `#0B5E48` for stronger contrast).
- **Verified Mint** (#F1F8F5): Tinted paper fill behind `VERIFIED · <CAMPUS>` seals.
- **Warm Amber Notice** (#FFFBE8): Background for automatic all-campus fallback banners, paired with muted gold icon ink (#8A6D00) and `#B89200` border at 40% opacity.

### Neutral
- **Hero Backdrop** (#FAF8FD): Opening hero section ground beneath `hero_bg.jpg` (34% opacity), blending through a directional horizontal scrim (`#FAF8FD` at 90% -> `#F5F1FA` at 72% -> `#F2EFF7` at 42%) and bottom fade into the pinboard below.
- **Lavender Linen** (#F2EFF7): Primary pinboard canvas ground (overlaid with the repeating `216px` linen plate texture), recessed segmented-control well, user campus pill fill, and flyer tear-off punch-hole cutouts.
- **Uncoated Paper** (#FFFFFF): Sticky masthead, 34-campus strip, footer, filter bars, and flyer card surfaces.
- **Hero Frosted Search Surface** (rgba(255, 255, 255, 0.8)): Translucent frosted white container for the hero search bar (`1px` `rgba(255, 255, 255, 0.9)` border).
- **Hero Frosted Card Surface** (rgba(255, 255, 255, 0.84)): Translucent frosted white body for hero showcase cards (`rgba(255, 255, 255, 0.96)` on hover/focus).
- **Hero Frosted Chip Surface** (rgba(255, 255, 255, 0.74)): Translucent white fill for hero popular skill tag chips (`rgba(255, 255, 255, 0.95)` on hover).
- **Chalk Lavender** (#FAF9FC): Resting background for pinboard search inputs and quick-campus directory pills.
- **Preview Lavender** (#F6F4FA): Resting placeholder fill behind flyer preview thumbnails.
- **Subtle Lavender** (#EAE3F4): Loading skeleton block fill.
- **Obsidian Plum** (#14111D): Primary body copy, brand wordmark, hero headline, flyer titles, and high-contrast heading ink.
- **Plum Charcoal** (#1B112B): Primary navigation links, unselected skill tag labels, hero popular chips, and directory links.
- **Muted Plum** (#4B3D60): Hero lead paragraph, flyer descriptions, section lead copy, footer copy, and unselected campus toggle labels.
- **Subtitle Plum** (#5C4E73): Navbar subtitle (`Student Talent Empowerment Platform`).
- **Dusty Plum** (#65577B): Search input placeholder text, search icon, and campus branch gig counters.
- **Lavender Hairline** (#E2DAEE): Filter bar outer border, search input stroke, quick-campus pill border, and pagination control border.
- **Card Hairline** (#E5DFEF): Resting `.flyer-paper` border, hero bottom seam, masthead/footer section borders, and order-stage dividers.
- **Pill Border** (#DCD3EC): Signed-in student campus pill border and 404 container border.
- **Tear-Off Dashed Rule** (#D7CDE6): Horizontal `1.5px` dashed tear-off line at the base of flyer cards and order stages.
- **Hover Lavender Border** (#C9BBE2): `.flyer-paper:hover` border stroke.
- **Scrollbar Thumb** (#C7B9DF): Custom scrollbar thumb on `#F2EFF7` track.

### Named Rules
**The Royal Accent Discipline Rule.** UiTM Royal Purple (#330066) anchors primary actions, selected filters, hero emphasis, and key figures—never flood full-bleed backgrounds with purple.
**The Gold-On-Purple Pairing Rule.** Never place white text on UiTM Gold (#FFD700); pair solid `#FFD700` fills strictly with `#330066` ink, and use Burnished Gold (#B89200) for underlines, focus rings, and borders on light surfaces.

## Typography

**Display Font:** Cause (with Reddit Sans, ui-sans-serif, system-ui, sans-serif fallback)
**Body Font:** Reddit Sans (with ui-sans-serif, system-ui, sans-serif fallback)
**Label/Mono Font:** JetBrains Mono (with ui-monospace, SFMono-Regular, Menlo, monospace fallback)

**Character:** `Cause` brings warm, slightly humanist poster character to the hero `<h1>`, flyer titles, and section headers, while `Reddit Sans` keeps dense campus filters and descriptions crisp and neutral, and `JetBrains Mono` enforces strict tabular alignment on `RM` prices and campus seals.

### Hierarchy
- **Hero Display** (700, 2.5rem mobile / 3rem `sm` / 3.625rem `lg` / 40px–58px, line-height 1.06, tracking -0.03em): `Cause` bold for the landing hero `<h1>` (`Student talent, tailored for you.`), with `#330066` Royal Purple emphasis on `you.`.
- **Display** (700, 1.875rem–2.25rem / 30px–36px, line-height 1.15, tracking -0.025em): `Cause` bold for sub-page titles such as `Student Marketplace`.
- **Headline** (700, 1.5rem–1.875rem / 24px–30px, line-height 1.2, tracking -0.025em): `Cause` bold for major landing section headings (`Featured Campus Pinboard`, `On-Platform Order Workflow`), alongside `Reddit Sans` bold (`20px–23px`, tracking `-0.025em`) for the `UiTM STEP` navbar wordmark.
- **Title** (700, 0.9375rem mobile / 1.3125rem desktop / 15px–21px, line-height 1.2, tracking -0.015em): `Cause` bold for flyer card titles and workflow stage headings.
- **Body** (400, 0.71875rem–1.125rem / 11.5px–18px, line-height 1.45–1.625): `Reddit Sans` for the hero value proposition (`16px`–`18px`), hero search input (`13.5px`–`16px`), flyer descriptions (`11.5px`–`13px`, clamped to 2 lines), section explanations (`14px`), pinboard search inputs (`13.5px`), and footer copy (`12px`).
- **Label** (700, 0.5625rem–0.78125rem / 9px–12.5px, tracking 0.05em uppercase for stamps): `JetBrains Mono` with `tabular-nums` for `VERIFIED · <CAMPUS>` seals (`9px`–`10px`), hero card category stamps (`11px`), `RM` prices (`11px`–`14px`), and `STAGE 01–04` badges (`11px`); `Reddit Sans` semibold (`12px`–`14px`) for navigation links, buttons, and filter chips.

### Named Rules
**The Tabular Campus Stamp Rule.** Every `RM` price, review rating, campus code, gig count, and `VERIFIED · <CAMPUS>` badge uses `JetBrains Mono` with `font-variant-numeric: tabular-nums` so prices and counts align vertically across hero showcase cards and the pinboard wall.

## Layout

Content lives inside a centered `1344px` container (`mx-auto max-w-[1344px]`) with responsive horizontal gutters stepping from `16px` (`< 640px`) to `24px` (`>= 640px`) and `40px` (`>= 1024px`). A `76px` sticky white masthead sits full-bleed at the top of the page.

The landing page opens with a full-bleed split hero (`48px` vertical padding mobile -> `64px` `>= 640px` -> `80px` `>= 1024px`) using a 12-column grid (`gap-10 lg:gap-12`): 7 columns left for the `<h1>`, 1-sentence value prop, frosted search bar (`max-w-2xl`), and popular tag chips, paired on desktop (`>= 1024px`, hidden below `lg`) with a `460px`-tall 5-column stage holding 3 staggered `296px`-wide frosted showcase cards (`top-0 left-0`, `top-[154px] right-0`, `bottom-0 left-6`). Immediately beneath the hero, a full-bleed white strip (`border-b border-[#E5DFEF]`) houses `Browse All 34 Campuses` quick-filter pills and an expandable 4-column state index.

Below the directory strip, the `#F2EFF7` matte linen pinboard opens (`pt-12 pb-6`) with the `Featured Campus Pinboard` heading, an inline live-evaluating filter bar (`rounded-xl`, `10px` padding), and the 4-column flyer grid (`28px` top margin): 2 columns on mobile (`12px` horizontal gap, `24px` vertical gap) stepping up to 4 columns on desktop (`>= 1024px`, `24px` gaps). On the landing pinboard (`/`), odd-indexed flyers (`idx % 2 === 1`) drop `8px` (`lg:mt-2`) on desktop to create an organic pinned-wall cadence. Below the wall sits the 4-stage order workflow composite card (`1` col mobile -> `2` col `>= 640px` -> `4` col `>= 1024px`) and the student verification callout.

### Named Rules
**The Asymmetric Wall Stagger Rule.** Desktop landing grids offset odd flyer columns by `8px` vertically (`lg:mt-2`) and hero showcase slots by diagonal coordinates (`0 / 154px / bottom`) to preserve noticeboard cadence without breaking scanlines.

## Elevation & Depth

Depth relies on a controlled two-tier model: hero-scoped frosted glass (`backdrop-filter: blur(18px) saturate(150%)`) floating over campus photography and stationary `80px`-blurred purple/gold radial glows inside `#hero-section`, transitioning below the hero seam into opaque uncoated white paper flyers with subtle plum-tinted ambient shadows against the matte linen canvas—never hard neobrutalist offsets, and never glassmorphic outside the hero.

### Shadow Vocabulary
- **Hero Frosted Search** (`box-shadow: 0 18px 42px -14px rgba(51, 0, 102, 0.14), 0 2px 6px rgba(51, 0, 102, 0.05)`): Ambient plum lift separating `.hero-glass-surface` from the campus photo scrim.
- **Hero Frosted Card** (`box-shadow: 0 20px 44px -16px rgba(20, 17, 29, 0.16), 0 4px 10px rgba(51, 0, 102, 0.06)`): Resting depth for tilted `.hero-glass-card` listings (`z-10` to `z-30`).
- **Hero Frosted Card Hover** (`box-shadow: 0 26px 52px -16px rgba(51, 0, 102, 0.24), 0 6px 14px rgba(51, 0, 102, 0.08)`): Paired with `translateY(-6px) rotate(0deg)`, `z-40`, and `rgba(51, 0, 102, 0.35)` border (`240ms cubic-bezier(0.22, 1, 0.36, 1)`).
- **Flyer Resting** (`box-shadow: 0 2px 4px rgba(51, 0, 102, 0.04), 0 12px 26px -10px rgba(27, 17, 43, 0.1)`): Resting elevation for opaque `.flyer-paper` cards and the 4-stage workflow container on the linen pinboard.
- **Flyer Hover** (`box-shadow: 0 4px 8px rgba(51, 0, 102, 0.06), 0 18px 32px -12px rgba(51, 0, 102, 0.16)`): Paired with `translateY(-4px)` (`220ms cubic-bezier(0.22, 1, 0.36, 1)`) and border darkening to `#C9BBE2`.
- **Filter Strip** (`box-shadow: 0 6px 20px -8px rgba(51, 0, 102, 0.1)`): Soft lift separating the white search-and-tag toolbar from the textured linen wall.
- **Punch-Hole Inset** (`box-shadow: inset -1px 0 0 #E5DFEF` / `inset 1px 0 0 #E5DFEF`): Inner edge highlight on the `10px` semicircular tear-off cutouts so notches read as punched paper over linen.

### Named Rules
**The Hero-Scoped Glass Exception Rule.** Frosted `backdrop-filter: blur` surfaces (`.hero-glass-surface`, `.hero-glass-card`, `.hero-glass-chip`) exist exclusively inside `#hero-section`; pinboard flyers, filter strips, workflow cards, and sub-page containers remain opaque `#FFFFFF` paper.
**The Tactile Paper Lift Rule.** Interactive pinboard flyers rest close to the linen wall and lift `4px` on hover with a soft purple-tinted shadow—never apply hard offset borders or `backdrop-filter` blur on `.flyer-paper`.

## Shapes

The system contrasts crisp rectangular document geometry with rounded pill controls so interactive buttons and filter chips remain distinct from pinned paper artifacts and tilted hero cards.

- **Hero Search & Container Corners:** `16px` radius (`rounded-2xl`) on the hero frosted search bar container; `12px` radius (`rounded-xl`) on hero showcase cards, flyer cards, filter bars, and workflow/callout panels, paired with `1px` hairline borders.
- **Media & Input Corners:** `8px` radius (`rounded-lg`) on flyer image frames (`262/184` aspect ratio), pinboard search inputs, pagination buttons, and the `UiTM STEP` brand mark tile; `6px` (`rounded-md`) on internal segmented campus-toggle buttons; `4px` (`rounded`) on rectangular `VERIFIED · <CAMPUS>` stamps and quick-campus directory links.
- **Pill Controls:** Full pill (`9999px`) on standalone action buttons (`Search`, `Sign in`, `Verify Student Email`, `Browse Full Marketplace`), hero popular chips, pinboard filter tag chips, and circular (`40px`) hero card seller avatars.
- **Tilted Hero & Masking-Tape Silhouettes:** Hero showcase cards rest at slight editorial angles (`-2deg`, `+1.5deg`, `-1deg`) and straighten to `0deg` on hover/focus; every pinboard flyer carries two angled (`-14deg` left, `+14deg` right) translucent gold masking-tape strips (`34px × 12px` mobile, `44px × 15px` `>= 640px`) overhanging the top edge, and a `1.5px` dashed horizontal tear-off footer with `10px × 10px` circular linen cutouts at the left and right edges (`>= 640px`).

### Named Rules
**The Pinned Tear-Off Anatomy Rule.** Every student gig flyer keeps the four-part vertical anatomy: angled corner tape strips, `262/184` framed preview, rectangular `VERIFIED · <CAMPUS>` seal above title/description, and a dashed horizontal tear-off strip holding tabular `RM` price and rating.

## Components

Components combine a modernized frosted campus hero at the top of `/` with physical campus stationery on the pinboard below: rounded pill actions, recessed linen switches, tilted showcase cards, and taped paper flyer cards.

### Buttons
- **Shape:** Full pill (`9999px` radius) across all primary, gold accent, and secondary outline buttons.
- **Primary:** UiTM Royal Purple (`#330066`) fill with `#FFFFFF` semibold (`600`) text (`12px`–`14px`), padding `10px 20px` (`8px 14px` compact mobile; `h-11` / `44px` height with `16px`–`28px` horizontal padding inside the hero search bar).
- **Hover / Focus:** Transitions to Deep Royal Purple (`#24004A`); keyboard focus shows a `2px solid #B89200` outline with `2px` offset.
- **Secondary / Gold Accent:** White (`#FFFFFF`) with `1px solid #330066` border and `#330066` text (fills `#F2EFF7` or `#330066` on hover); UiTM Gold (`#FFD700`) with `#330066` bold (`700`) text (`#F0C800` hover) for verification CTAs.

### Chips
- **Pinboard Skill Chips:** Full pill (`9999px`) skill tag chips (`6px 14px` padding, `12px`–`12.5px` semibold), resting in `#FFFFFF` with `1px solid #E2DAEE` and `#1B112B` text; hover shifts border and text to `#330066`; selected state fills `#330066` with `#FFFFFF` text and `#FFD700` monospace listing counts.
- **Hero Popular Chips:** Full pill (`9999px`) links (`6px 14px` padding, `12px` semibold `#1B112B`) on `.hero-glass-chip` (`rgba(255, 255, 255, 0.74)`, `blur(10px)`, `1px solid rgba(51, 0, 102, 0.14)`), brightening to `rgba(255, 255, 255, 0.95)` and `#330066` border/text on hover.

### Cards / Containers
- **Corner Style:** `12px` (`rounded-xl`).
- **Background:** Uncoated Paper (`#FFFFFF`) on the pinboard and workflow panels; frosted translucent white (`rgba(255, 255, 255, 0.84)`) on hero showcase cards.
- **Shadow Strategy:** Flyer Resting shadow (`0 2px 4px rgba(51, 0, 102, 0.04), 0 12px 26px -10px rgba(27, 17, 43, 0.1)`), lifting `-4px` on hover; Hero Frosted Card shadow lifting `-6px` and rotating to `0deg` on hover.
- **Border:** `1px solid #E5DFEF` resting (`#C9BBE2` hover) on flyers; `1px solid rgba(226, 218, 238, 0.9)` resting (`rgba(51, 0, 102, 0.35)` hover) on hero showcase cards.
- **Internal Padding:** `10px` (`p-2.5`) mobile, `16px` (`p-4`) `>= 640px` for flyer cards; `20px` (`p-5`) for hero showcase cards; `24px`–`32px` for workflow cells and verification callouts.

### Inputs / Fields
- **Hero Search Bar:** `60px` outer height (`p-2` `8px` padding around `44px` `h-11` transparent input and `#330066` `Search` pill button), `16px` radius (`rounded-2xl`), `.hero-glass-surface` (`rgba(255, 255, 255, 0.82)`, `blur(18px) saturate(150%)`, `1px solid rgba(255, 255, 255, 0.9)`), leading `16px`–`20px` search icon, placeholder `"What service do you need today?"` (`#65577B`).
- **Pinboard Search Field:** `40px` height (`h-10`), `8px` radius (`rounded-lg`), `1px solid #E2DAEE` stroke, `#FAF9FC` fill, `13.5px` `#14111D` text with `#65577B` placeholder and leading `16px` search icon; border shifts to `#330066` and fill to `#FFFFFF` on focus, paired with global `:focus-visible` `2px solid #B89200` ring.

### Navigation
- **Style:** `76px` sticky white masthead (`sticky top-0 z-40`, `border-b border-[#E5DFEF]`). Left: `44px × 44px` (`40px` mobile) `#330066` `8px`-rounded tile holding `/images/STEP.svg` plus `UiTM STEP` wordmark (`Reddit Sans` bold `20px`–`23px`) and `#5C4E73` subtitle. Center (`>= 768px`): `14px` medium `#1B112B` links (`Marketplace`, `How It Works`, `Guides`, plus `Dashboard` when signed in) with `2px` `#B89200` underline (`6px` offset) when active. Right: Royal Purple `Sign in with @student.uitm.edu.my` pill or signed-in student campus pill + `Sign out` outline button; mobile `< 768px` collapses into a `40px × 40px` hamburger drawer.

### Hero Frosted Showcase Card
Desktop-only (`>= 1024px`) `296px`-wide clickable `.hero-glass-card` (`rounded-xl`, `p-5`) displaying real PostgreSQL listings in three staggered tilted slots (`-2deg`, `+1.5deg`, `-1deg`) that un-tilt (`rotate(0deg)`) and lift `-6px` on hover/focus: `40px` circular monogram avatar (`#330066` / `#0B5E48` / `#4F1A85`), seller name and gig title + short campus, top-bordered divider row with uppercase `11px` monospace tag and tabular `RM` price, and bottom row with `#D99B00` star rating plus rectangular `VERIFIED · <CODE>` emerald seal (`9.5px`).

### Pinned Student Flyer Card
Signature card pattern combining `.flyer-paper` container, dual angled `.tape-pin-left` / `.tape-pin-right` masking tape strips, `262/184` thumbnail (`8px` radius, `1.02x` hover zoom, optional `#330066/90` `Demo` badge when YouTube link exists), rectangular `VERIFIED · <CAMPUS>` emerald seal, `Cause` title, 2-line `Reddit Sans` pitch, and `.flyer-tearoff` dashed footer with tabular `RM` price and rating (`4.5 (2)` or `New`).

### Named Rules
**The Verification-First Chrome Rule.** Every student-facing card and primary entry action surfaces UiTM student verification (`VERIFIED · <CAMPUS>` seal or `@student.uitm.edu.my` sign-in) without decorative eyebrow labels above headings.

## Do's and Don'ts

### Do:
- **Do** keep the lavender-linen pinboard ground (`#F2EFF7`) and uncoated white paper (`#FFFFFF`) flyers visually distinct using subtle purple-tinted ambient shadows and `#E5DFEF` hairlines.
- **Do** scope frosted glass (`backdrop-filter: blur(18px)` / `10px`) strictly to the split hero (`#hero-section`) over `hero_bg.jpg` and ambient purple/gold glows, while keeping pinboard cards opaque `#FFFFFF` paper.
- **Do** format every `RM` price, campus code, review count, and `VERIFIED · <CAMPUS>` seal in `JetBrains Mono` with `tabular-nums`.
- **Do** pair solid `#FFD700` fills strictly with `#330066` ink, and reserve `#B89200` for light-surface focus rings, underlines, and tape borders.
- **Do** honor `prefers-reduced-motion: reduce` by disabling `.flyer-paper`, `.hero-glass-card` hover/focus transforms, and `.pinboard-settle` entrance animations.
- **Do** use `rounded-full` pills for standalone CTAs and filter tags while keeping showcase/flyer cards at `12px` (`rounded-xl`), the hero search shell at `16px` (`rounded-2xl`), and verification seals rectangular (`4px`).

### Don't:
- **Don't** apply glassmorphic `backdrop-filter: blur()`, dark gradients, or hard neobrutalist offset shadows on pinboard flyers, filter strips, or below-hero panels.
- **Don't** place white text on `#FFD700` gold or use `#330066` as a heavy full-page background outside the small brand mark tile, circular hero avatars, and primary buttons.
- **Don't** omit the dual angled masking-tape pins or horizontal dashed tear-off footer when creating new gig flyer variants.
- **Don't** invent decorative uppercase eyebrow kickers above section headings; use direct `Cause` headings and inline filter bars instead.
- **Don't** replace Lucide inline vector icons or bundled `@font-face` fonts (`Cause`, `Reddit Sans`, `JetBrains Mono`) with emoji glyphs or system display fonts.
