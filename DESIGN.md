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
    backgroundColor: "{colors.uitm-purple}"
    textColor: "{colors.surface-paper}"
    height: "64px"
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

<!-- impeccable:design-map -->
Name: UiTM STEP
Colors: primary: uitm-purple #330066; secondary: uitm-gold #FFD700; tertiary: verified-emerald #0B5E48; neutral: hero-backdrop #FAF8FD; primary: uitm-purple-hover #24004A (+28 more in the sidecar)
Fonts: Cause (hero-display, display, headline, title); Reddit Sans (body); JetBrains Mono (label)
Spacing: xs 6px, sm 12px, md 16px, lg 24px, xl 40px
Radius: xs 4px, sm 6px, md 8px, lg 12px, xl 16px, pill 9999px
North Star: "The Faculty Pinboard & Critique Wall"
Rules:
- The Royal Accent Discipline Rule. UiTM Royal Purple (#330066) anchors primary actions, selected filters, hero emphasis, and key figures—never flood full-bleed backgrounds with purple.
- The Gold-On-Purple Pairing Rule. Never place white text on UiTM Gold (#FFD700); pair solid `#FFD700` fills strictly with `#330066` ink, and use Burnished Gold (#B89200) for underlines, focus rings, and borders on light surfaces.
- (+6 more)
Elevation:
- Hero Frosted Search: 0 18px 42px -14px rgba(51, 0, 102, 0.14), 0 2px 6px rgba(51, 0, 102, 0.05)
- Hero Frosted Card: 0 20px 44px -16px rgba(20, 17, 29, 0.16), 0 4px 10px rgba(51, 0, 102, 0.06)
- Hero Frosted Card Hover: 0 26px 52px -16px rgba(51, 0, 102, 0.24), 0 6px 14px rgba(51, 0, 102, 0.08)
- Flyer Resting: 0 2px 4px rgba(51, 0, 102, 0.04), 0 12px 26px -10px rgba(27, 17, 43, 0.1)
- Flyer Hover: 0 4px 8px rgba(51, 0, 102, 0.06), 0 18px 32px -12px rgba(51, 0, 102, 0.16)
- Filter Strip: 0 6px 20px -8px rgba(51, 0, 102, 0.1)
- Punch-Hole Inset: inset -1px 0 0 #E5DFEF
Don't:
- Don't apply glassmorphic `backdrop-filter: blur()`, dark gradients, or hard neobrutalist offset shadows on pinboard flyers, filter strips, or below-hero panels.
- Don't place white text on `#FFD700` gold or use `#330066` as a heavy full-page background outside the small brand mark tile, circular hero avatars, and primary buttons.
- Don't omit the dual angled masking-tape pins or horizontal dashed tear-off footer when creating new gig flyer variants.
- Don't invent decorative uppercase eyebrow kickers above section headings; use direct `Cause` headings and inline filter bars instead.
- Don't replace Lucide inline vector icons or bundled `@font-face` fonts (`Cause`, `Reddit Sans`, `JetBrains Mono`) with emoji glyphs or system display fonts.
Full: .impeccable/design-full.md (read a section when you need its detail)
