# Good Word Design System

**Version** 3.19.0 (Editorial) · **Status** Active · **Owner** Sydney (design) · **Last updated** 2026-12-11

The single source of truth for how Good Word looks, behaves, and speaks, across the marketing page and the product app. It covers foundations (tokens), components, patterns (flows), content, accessibility, platform behavior, and how the system itself is maintained. It is written for Claude Code to build against and for any designer or engineer who touches the product. Version 3.0 moves the visual language from playful to editorial: calm, modern, and minimal. The identity behind it is in `BRAND.md`.

---

## Contents

0. How to use this document
1. Principles
2. System architecture
3. Foundations
4. Components
5. Patterns
6. Content design
7. Accessibility
8. Platform and responsive behavior
9. Performance as UX
10. Internationalization readiness
11. Implementation
12. Quality: definition of done, testing, UX metrics
13. Governance
14. The `/styleguide` route
15. Acceptance checklist
16. Decisions and open questions
17. Changelog

---

## 0. How to use this document

### 0.1 For the builder (read first)
- **Normative language.** **Must** and **never** are requirements. **Should** is the default; deviate only with a written reason in the PR or commit. **May** is optional.
- **The marketing page is being rebuilt** from the v2 (editorial) `good-word-marketing-page-spec.md` on this system's tokens. Do Section 11.6 before building any app screens. If anything built earlier uses v2.x (playful) tokens, fonts, or components, replace it; don't mix the two systems.
- **One token file feeds everything.** No component may hardcode a color, type size, shadow, radius, duration, or z-index.
- **No UI component library** (MUI, shadcn, Chakra, Radix Themes). Hand-build components with Tailwind. Headless accessibility primitives are allowed only where Section 11.4 permits them.
- **Build `/styleguide` first** (Section 14). It is the living reference and the acceptance test.
- **Every screen must meet the screen definition of done** (Section 12.1) before it is considered finished. That includes all five states, keyboard and screen-reader support, and both breakpoints.
- Mobile-first, always.

### 0.2 How this doc relates to others
| Doc | Owns |
|---|---|
| `DESIGN-SYSTEM.md` (this) | How things look, behave, and read. Reusable across every screen. |
| Product spec (next) | What screens exist, what data they show, business rules, integrations. |
| `BRAND.md` | Positioning, personality, logo, and the identity these tokens express. |
| `good-word-marketing-page-spec.md` (v2) | Marketing page content and layout. Where its visual notes and this doc differ, this doc wins. |

If the product spec and this doc conflict on **how** something looks or behaves, this doc wins. If they conflict on **what** the product does, the product spec wins.

---

## 1. Principles

### 1.1 Product design principles
These settle arguments. When two good options conflict, the higher principle wins.

1. **People over picks.** Every recommendation shows the human behind it. Names and avatars are never hidden behind a tap, truncated to nothing, or replaced by a score.
2. **Private by default, visibly so.** Users always know who can see what, before they share it. Nothing is ever public.
3. **Ten seconds to a good word.** The core action is always one tap away and finishes in under ten seconds. Anything that slows it down needs a very good reason.
4. **Quiet interface, loud content.** The UI stays neutral and precise so posters, names, and friends' words carry the color and the emotion. Restraint is the style.
5. **Honest over full.** Empty states say what's true. The app never fills silence with algorithmic filler or fake activity.
6. **The app absorbs complexity.** Metadata, posters, genre colors, and where to watch are the app's job, never the user's.

### 1.2 Usability heuristics, and how the system enforces them
Grounded in Nielsen Norman Group's ten usability heuristics. Every design review checks against this table.

| # | Heuristic | How Good Word enforces it |
|---|---|---|
| 1 | Visibility of system status | Optimistic updates with immediate feedback (5.10). A visibility line on every share action says who will see it (4.2.6). Offline and sync state are always shown (5.12). |
| 2 | Match between system and real world | Real-world metaphors: list, putting in a good word, friends' names. Never system words like post, item, entry, feed, or rating (1.4). |
| 3 | User control and freedom | Undo over confirm (5.11). Back always works, and filters live in the URL (5.1). Every sheet and dialog can be dismissed. Unsent notes survive accidental dismissal. |
| 4 | Consistency and standards | One component per job (Section 4). One word per concept (1.4). Platform conventions for navigation, sharing, and keyboards (Section 8). |
| 5 | Error prevention | Duplicate detection when logging (5.4). The audience is shown before posting. Only irreversible actions get a confirm step, and it names the consequence. |
| 6 | Recognition rather than recall | Posters and friends' faces in every list. Recent searches. The current group is always visible. Active filters are always shown. |
| 7 | Flexibility and efficiency of use | Smart defaults (all groups selected). Desktop keyboard shortcuts (3.9). Share-sheet and text-in capture come later without new UI concepts. |
| 8 | Aesthetic and minimalist design | Product mode rules (2.3). One primary action per screen. No decoration without a job. |
| 9 | Help users recognize, diagnose, and recover from errors | Error message formula (6.5). Errors keep the user's input and always offer a next step. |
| 10 | Help and documentation | Help lives in empty states and inline hints at the moment of need. A consistent help entry point in the same place on every screen (5.16). |

### 1.3 Laws of UX we design around
| Law | What it means here |
|---|---|
| **Fitts's law** | The Add action sits in the bottom-center thumb zone with a 44px target. Primary actions are large and near the thumb; destructive actions are small and away from it. |
| **Hick's law** | At most five visible filter chips before "More". The group switcher lists groups by recent activity. |
| **Jakob's law** | Users spend most of their time in other apps. Bottom tabs, native share sheet, pull-to-refresh, and swipe-to-dismiss work the way they expect. |
| **Doherty threshold** | The UI responds within 400ms. Anything slower gets a skeleton or optimistic update (5.10). |
| **Peak-end rule** | The log success moment is the emotional peak. It names the friends who will see it. Milestones get a quiet, well-set moment (4.1.20), never confetti. |
| **Von Restorff effect** | Cobalt is the only color in the interface, and there's one cobalt action per screen, so the primary action always stands out. |
| **Tesler's law** | Complexity is conserved; the app takes it on (TMDB metadata, genre colors, deduplication) so users don't. |
| **Aesthetic-usability effect** | Craft earns forgiveness during an MVP. Polish the core flow before adding features. |

### 1.4 Glossary (one word per concept)
Use these words exactly, in UI and in code comments. Consistency of language is part of the design system.

| Use | Meaning | Never say |
|---|---|---|
| **good word** | A recommendation someone vouched for | post, item, entry, review, rating, like |
| **put in a good word** | The act of recommending | submit, add item, rate, log (in UI copy) |
| **recommend / recommended** | Having put in a good word. UI copy says "recommend", never "vouch" (v3.17.1); "vouch" lives on only in code names | liked, favorited, starred, vouch |
| **list** | A collection of good words: a group's list, a person's list, or yours | shelf, feed, timeline, board, library |
| **My Recs** | Your own good words as a collection, and the tab that holds them (v3.8.0); a person's are "Priya's Recs" | My list, My shelf, favorites |
| **Want to watch** | Titles you've saved for later, private to you (PRD F17). "Add to my want to watch", "On your want to watch". On a Home card the toggle reads "Add to watch list" and "On my watch list" (Sydney's mockup, v3.9.0); the view is still Want to watch | watchlist (one word), queue, saved, bookmarks |
| **rec** | One of your own good words, in import copy and My Recs ("Add recs", 5.18) | |
| **Home** | Every good word you can see from your friends and groups, newest first (5.19) | feed, timeline, stream, For you, discover |
| **friend** | Someone you've both agreed to be friends with. Always mutual (5.20) | follower, following, connection, contact, network |
| **vouch too** | Putting in your own good word on a title someone else vouched for. On a Home card the button reads "Recommend this" (v3.9.0) | like, heart, favorite, repost |
| **group** | A private circle of people | community, channel, server, network |
| **member** | Someone in a group | follower, user, connection |
| **note** | The optional one-liner on a good word | review, caption |
| **conversation** | The comments under one good word, or on one title within one group | chat, thread, discussion board |
| **comment** | One message in a conversation | post, reply (as a noun), message |
| **mention** | Tagging someone who can see the conversation with @ so they're notified | tag (in UI copy), ping |
| **activity** | Your list of mentions, replies, friend requests, and joins | notifications (as a screen name), inbox |
| **spoiler** | A comment its author has covered until tapped | |
| **robot guess** | An opt-in, clearly labeled non-human suggestion | recommendation, AI pick, for you |

A **note** and a **comment** are different things: a note is part of someone's good word and travels with it to everyone who can see it. A comment belongs to one conversation. On Home and the title page the note is *shown* as the first comment of the conversation under its good word (name in `body-strong`, then the note), but it's still a note: it's edited with Edit note, never counted as a comment, and never called a caption.

"Log" is fine in code and analytics, but never in UI copy.

---

## 2. System architecture

### 2.1 Layers
| Layer | What lives here | Changes how often |
|---|---|---|
| **Foundations** | Tokens: color, type, space, shape, elevation, motion, layout | Rarely |
| **Components** | Reusable UI pieces with states (Button, Sheet, Rec card) | Sometimes |
| **Patterns** | Reusable solutions to user problems (joining a group, logging, errors) | Sometimes |
| **Screens** | Specific pages, defined in the product spec | Often |
| **Content** | Voice, glossary, microcopy | Alongside everything |

Each layer may only depend on the layers above it in this table.

### 2.2 Token tiers
Three tiers keep theming, dark mode, and future native apps possible without touching components.

| Tier | Example | Who references it |
|---|---|---|
| **Primitive** (raw values) | `--paper`, `--ink`, `--cobalt` | Only `tokens.css` and fixed-color marketing sections |
| **Semantic** (roles) | `--surface`, `--text`, `--border-subtle`, `--action` | All components |
| **Component** (optional knobs) | `--rec-card-note-color` | Only the component that owns it |

- Create a component token only when a component needs a value that differs by theme or variant and no semantic role fits. Component tokens must point to semantic tokens, never to primitives.
- Naming: kebab-case, general to specific (`--surface-raised`, `--shadow-md`, `--dur-fast`).

### 2.3 Two modes, one system
| | **Expressive mode** (marketing) | **Product mode** (app) |
|---|---|---|
| Purpose | Make people feel the idea | Let people do things quickly, every day |
| Headline type | Instrument Serif, 56 to 144px | Instrument Serif `title-l` (56px, big editorial) once per screen; everything else Inter |
| Layout | Editorial: asymmetric, left-aligned, generous whitespace | Dense but calm: grids of posters, clean lists |
| Color | Neutral page, one full-bleed ink section, cobalt for the CTA only | Neutral page, cobalt for the one primary action and your own states |
| Friends' words | Large serif italic pull quotes | Inter quotes in lists, serif italic `quote` on detail |
| Motion | Fade and rise on scroll, up to 400ms, once | Functional only, up to 280ms |
| Depth | Framed product UI with `--shadow-lg` | Levels 0 to 3 (3.4.2) |

Tokens are identical in both modes. Only these rules change. Neither mode uses rotation, stickers, handwriting, illustration, or hard shadows.


---

## 3. Foundations

### 3.1 Color

#### 3.1.1 `tokens.css` (canonical)
```css
:root {
  /* ---------- Primitive palette ---------- */
  --paper: #FAFAF9;
  --white: #FFFFFF;
  --stone-100: #F3F3F1;
  --stone-150: #EDEDEA;
  --stone-200: #E6E5E3;
  --stone-500: #8A8A87;
  --graphite: #6B6B6B;
  --ink: #0A0A0A;
  --cobalt: #2B4BFF;
  --cobalt-600: #1F3BE0;
  --cobalt-50: #EEF1FF;
  --red-700: #B42318;
  --red-50: #FEF3F2;
  --green-700: #15803D;
  /* People and poster tones: deep, muted, film-still colors */
  --clay: #9A4A36;
  --ochre: #7D5A12;
  --moss: #3F5E45;
  --plum: #5E4670;

  /* ---------- Semantic roles (components use ONLY these) ---------- */
  --surface: var(--paper);             /* page */
  --surface-raised: var(--white);      /* cards, sheets, inputs, menus */
  --surface-sunken: var(--stone-100);  /* skeletons, segmented track, covers */
  --surface-hover: var(--stone-100);   /* hover on neutral controls */
  --surface-pressed: var(--stone-150); /* pressed on neutral controls */
  --text: var(--ink);
  --text-muted: var(--graphite);
  --border-subtle: var(--stone-200);   /* dividers, card edges (decorative) */
  --border-strong: var(--stone-500);   /* inputs and controls (meets 3:1) */
  --action: var(--cobalt);             /* the one accent */
  --action-hover: var(--cobalt-600);
  --action-text: var(--cobalt-600);    /* cobalt text on wash or small sizes */
  --action-wash: var(--cobalt-50);     /* vouched state, mentions of you, "New" */
  --on-action: var(--white);
  --success: var(--green-700);
  --danger: var(--red-700);
  --danger-tint: var(--red-50);
  --inverse-surface: var(--ink);       /* toasts, selected chips, ink section */
  --inverse-text: var(--white);
  --focus-ring: var(--cobalt);
  --scrim: rgb(10 10 10 / 0.32);
  --people-1: var(--clay);
  --people-2: var(--ochre);
  --people-3: var(--moss);
  --people-4: var(--plum);
  --on-people: var(--white);
  --poster-edge: rgb(10 10 10 / 0.08); /* inset hairline on posters */
  color-scheme: light;

  /* ---------- Type ---------- */
  --font-display: "Instrument Serif", "Iowan Old Style", Georgia, serif;
  --font-body: "Inter", system-ui, -apple-system, sans-serif;

  /* ---------- Space (4px base) ---------- */
  --space-1: 4px;  --space-2: 8px;  --space-3: 12px; --space-4: 16px;
  --space-5: 20px; --space-6: 24px; --space-8: 32px; --space-10: 40px;
  --space-12: 48px; --space-16: 64px; --space-24: 96px; --space-32: 128px;

  /* ---------- Shape ---------- */
  --border-width: 1px;
  --radius-poster: 6px;
  --radius-control: 8px;   /* buttons, inputs */
  --radius-card: 12px;     /* cards, menus, dialogs, banners */
  --radius-sheet: 16px;    /* sheet top corners */
  --radius-device: 44px;   /* marketing phone frame */
  --radius-pill: 999px;    /* chips, avatars, badges, composer, jump-to-new pills */

  /* ---------- Elevation: soft, low, neutral ---------- */
  --shadow-sm: 0 1px 2px rgb(10 10 10 / 0.05);
  --shadow-md: 0 1px 2px rgb(10 10 10 / 0.04), 0 6px 16px rgb(10 10 10 / 0.06);
  --shadow-lg: 0 2px 6px rgb(10 10 10 / 0.06), 0 16px 40px rgb(10 10 10 / 0.12);

  /* ---------- Focus and targets ---------- */
  --focus-width: 2px;
  --focus-offset: 2px;
  --target-min: 44px;

  /* ---------- Motion ---------- */
  --dur-fast: 120ms;        /* hover, press, toggles */
  --dur-base: 180ms;        /* toasts, small reveals, list inserts */
  --dur-slow: 280ms;        /* sheets and dialogs entering */
  --dur-expressive: 400ms;  /* marketing entrances only */
  --ease-standard: cubic-bezier(0.2, 0, 0, 1);
  --ease-enter: cubic-bezier(0, 0, 0.2, 1);  /* decelerate into place */
  --ease-exit: cubic-bezier(0.4, 0, 1, 1);   /* accelerate away */

  /* ---------- Layout ---------- */
  --width-reading: 65ch;
  --width-detail: 720px;
  --width-title-page: 480px;
  --width-content: 1040px;
  --width-marketing: 1200px;

  /* ---------- Layers ---------- */
  --z-sticky: 10;
  --z-nav: 20;
  --z-scrim: 30;
  --z-sheet: 40;
  --z-toast: 60;
}

/* Dark theme: prepared, not shipped. Applies only when data-theme="dark". */
:root[data-theme="dark"] {
  --surface: #0C0C0D;
  --surface-raised: #18181A;
  --surface-sunken: #070708;
  --surface-hover: #1F1F22;
  --surface-pressed: #26262A;
  --text: #F5F5F4;
  --text-muted: #A1A1A6;
  --border-subtle: #2A2A2D;
  --border-strong: #707075;
  --action: #8EA2FF;
  --action-hover: #A9B8FF;
  --action-text: #8EA2FF;
  --action-wash: #1A2040;
  --on-action: #0A0A0A;
  --success: #4ADE80;
  --danger: #FF8A7A;
  --danger-tint: #3A1715;
  --inverse-surface: #F5F5F4;
  --inverse-text: #0A0A0A;
  --focus-ring: #8EA2FF;
  --scrim: rgb(0 0 0 / 0.6);
  --poster-edge: rgb(255 255 255 / 0.08);
  --shadow-sm: 0 1px 2px rgb(0 0 0 / 0.4);
  --shadow-md: 0 1px 2px rgb(0 0 0 / 0.4), 0 6px 16px rgb(0 0 0 / 0.5);
  --shadow-lg: 0 2px 6px rgb(0 0 0 / 0.5), 0 16px 40px rgb(0 0 0 / 0.6);
  /* People tones and --on-people are unchanged */
  color-scheme: dark;
}
```

#### 3.1.2 Color roles and usage
- **Neutral first.** The interface is paper, white, ink, and graphite. Color comes from posters and people.
- **`--action` (cobalt) is the only accent.** It's used for the one primary action per screen, links on hover, focus rings, the "on" state of form controls, your own good word (as `--action-wash`), mentions of you, and unread indicators. Never for headlines, decoration, or large fills beyond a button.
- **`--danger`** is used only for errors and destructive actions.
- **People tones** (`--people-1` to `--people-4`: clay, ochre, moss, plum) color avatars, group dots, and fallback posters, always with `--on-people` (white) text. Assignment is deterministic, so a person or group always keeps the same tone.
- **`--inverse-surface`** (ink) is for toasts, selected chips and segments, and the marketing page's one full-bleed moment.
- **Borders:** `--border-subtle` for dividers and card edges, which are decorative. `--border-strong` for anything that needs its boundary to be seen to be used: text fields, checkboxes, switch tracks, the composer (3.1.3).

#### 3.1.3 Verified contrast
Computed with the WCAG 2.x relative luminance formula. `/styleguide` must recompute these live, in both themes, and flag anything below threshold.

**Text (needs 4.5:1)**
| Pairing | Light | Dark |
|---|---|---|
| `--text` on `--surface` / `--surface-raised` / `--surface-sunken` | 19.0 / 19.8 / 17.8 | 17.9 / 16.3 / 18.5 |
| `--text-muted` on `--surface` / `--surface-raised` / `--surface-sunken` | 5.1 / 5.3 / 4.8 | 7.6 / 6.9 / 7.8 |
| `--action` as text on `--surface` / `--surface-raised` | 5.7 / 5.9 | 8.2 / 7.4 |
| `--action-text` on `--action-wash` | 6.8 | 6.6 |
| `--on-action` on `--action` | 5.9 | 8.3 |
| `--danger` on `--surface` / on `--danger-tint` | 6.3 / 6.1 | 8.5 / 7.0 |
| `--success` on `--surface` / `--surface-sunken` | 4.8 / 4.5 | 11.2 / 11.6 |
| `--inverse-text` on `--inverse-surface` | 19.8 | 18.2 |
| `--on-people` on clay / ochre / moss / plum | 6.2 / 6.3 / 7.3 / 8.1 | same |

**Non-text (needs 3:1 where a boundary or state must be perceived)**
| Pairing | Light | Dark |
|---|---|---|
| `--border-strong` on `--surface` / `--surface-raised` / `--surface-sunken` | 3.3 / 3.5 / 3.1 | 4.0 / 3.6 / 4.1 |
| `--action` (focus ring, checked controls) on any surface | 5.3 or more | 7.4 or more |
| People tones on `--surface` | 5.9 or more | 2.4 to 3.2 |

**Rules that follow**
- **Controls whose boundary must be seen** (text fields, checkboxes, switch tracks when off, the composer) use `--border-strong`. Cards, rows, and dividers can use `--border-subtle` because their content identifies them.
- **`--success` on `--surface-sunken` is at the limit (4.5).** Don't place success text on sunken surfaces at small sizes; use `--text` with a success icon instead.
- **In dark mode, people tones sit below 3:1 against the page.** Avatars and posters get a 1px `--poster-edge` ring there. They're never the only indicator of anything.
- **State is never color alone.** Selected, vouched, and unread states also change an icon, label, or weight (3.8).

### 3.2 Typography

#### 3.2.1 Scale
| Token | Font | Size / line height | Weight and tracking | Use |
|---|---|---|---|---|
| `display-xl` | Instrument Serif | `clamp(56px, 10vw, 144px)` / 0.95 | 400, -0.02em | Marketing hero |
| `display-l` | Instrument Serif | `clamp(40px, 6vw, 80px)` / 1.0 | 400, -0.015em | Marketing section headlines |
| `display-m` | Instrument Serif | `clamp(28px, 3.5vw, 44px)` / 1.1 | 400 (often italic), -0.01em | Marketing pull quotes, milestone lines |
| `title-l` | Instrument Serif | 56 / 0.92 (44 / 0.95 step-down) | 400, -0.025em | App page title (group name, title name). Big editorial |
| `quote` | Instrument Serif | 24 / 1.25 | 400 italic | A friend's note on title detail |
| `title-m` | Inter | 20 / 1.3 | 600, -0.01em | Sheet and dialog titles, empty-state headings |
| `heading` | Inter | 17 / 1.35 | 600, -0.005em | Section headings, card titles on detail |
| `body` | Inter | 16 / 1.5 | 400 | Default app text (marketing uses 18 / 1.6) |
| `body-strong` | Inter | 16 / 1.5 | 600 | Names, emphasis |
| `label` | Inter | 15 / 1.3 | 500 (600 on buttons) | Buttons, chips, tabs, form labels |
| `card-title` | Inter | 15 / 1.3 | 600 | Titles under posters |
| `caption` | Inter | 13 / 1.4 | 400 | Meta lines, timestamps, helper text |
| `overline` | Inter | 12 / 1.3 | 600, +0.08em, uppercase | Marketing eyebrows only |
| `label-caps` | Inter | 15 / 1.3 | 600, +0.08em, uppercase | The title page's vouch button and section label (v3.6.0); pill buttons and "New conversation" (v3.7.0) |

#### 3.2.2 Rules
- **Instrument Serif only at 24px and up.** It's a display face and falls apart smaller. Everything under 24px is Inter.
- **Italic is emphasis, used once.** At most one italic word or phrase per heading, and never in UI controls.
- **One `title-l` per screen**, and it is the page's `<h1>`. Visual size never decides heading level; document structure does.
- **Big editorial page titles.** `title-l` is set large (56px) directly under the top bar, 4px below it, with 12px to the meta line beneath (members, counts) and 18px to the controls. It may wrap to 2 lines. If a name would need 3 lines at 56px, step down to 44px (line height 0.95); never go smaller and never truncate a page title. Because the title is this large, the top bar never repeats it as a heading (the group switcher is a control, not a title).
- **Sentence case everywhere.** Uppercase only for `overline` on the marketing page and `label-caps` on the title page (v3.6.0) and a new conversation (v3.7.0). The words are still written in sentence case in `messages/en.json`; CSS sets the case, so screen readers don't spell them out.
- **Minimum 13px.** Nothing smaller, anywhere.
- **Inputs are 16px or larger** to prevent iOS Safari's auto-zoom.
- **Line length** for paragraphs is capped at `--width-reading` (65ch).
- **Headings** use `text-wrap: balance`; paragraphs use `text-wrap: pretty`. Never justify text. No automatic hyphenation.
- **Numbers** in counts and badges use tabular figures (`font-variant-numeric: tabular-nums`).
- **Friends' notes** are shown as quotes, never in a handwriting face: in lists, Inter `body` in `--text-muted` inside curly quotes; on title detail, `quote` (Instrument Serif italic).
- **Truncation:** titles under posters clamp at 2 lines, names at 1 line, notes at 2 lines, each with an ellipsis. Truncated content must be available in full on the detail screen and in the element's accessible name. Never truncate a person's name to fewer than 8 visible characters.
- **Fonts** load via `next/font` with `font-display: swap` and metric-matched fallbacks to prevent layout shift. Subset to Latin.

### 3.3 Space, layout, and grid

#### 3.3.1 Spacing
- A 4px base. Use only tokens from the scale.
- **Whitespace is the main layout tool.** Separate groups with space, not lines, wherever possible; use hairline dividers only in dense lists.
- **Proximity carries meaning.** Related elements 4 to 8px apart, list items 12 to 16px, sections 32 to 48px in the app, 96 to 128px on marketing.

#### 3.3.2 Grid
| Breakpoint | Viewport | Columns | Outer margin | Gutter | List grid |
|---|---|---|---|---|---|
| base | 360 to 767 | 4 | 20px | 12px | 2 columns |
| `sm` (v3.9.0) | 384 and up | | | | Only for a Home card's two actions: below it their icons step aside so both labels fit |
| `md` | 768 to 1023 | 8 | 32px | 20px | 3 columns |
| `lg` | 1024 to 1439 | 12 | 40px | 24px | 4 columns |
| `xl` | 1440 and up | 12 | auto (centered) | 24px | 5 columns, capped at `--width-content` |

- Design baseline is 390px wide. Verify at 360, 390, 768, 1024, and 1440.
- Content widths: detail screens `--width-detail`, the title page `--width-title-page` (480px, v3.6.0, everything but its full-width poster), lists `--width-content`, paragraphs `--width-reading`.

#### 3.3.3 Layout rules
- Left-align by default. Center only short, single-purpose blocks (empty states, dialogs).
- Fixed elements (top bar, tab bar, sheets) respect safe-area insets (8.2).
- **Focus must never hide behind a sticky bar.** Set `scroll-padding-top` and `scroll-padding-bottom` to the bars' heights.
- Use CSS logical properties (`margin-inline`, `padding-block`) everywhere.

### 3.4 Shape and elevation

#### 3.4.1 Shape
- **Borders are 1px hairlines.** `--border-subtle` on cards, rows, and menus; `--border-strong` on fields and controls (3.1.2).
- **Radius:** posters 6, controls 8, cards, menus, and dialogs 12, sheet top corners 16, pills for chips, avatars, badges, and the composer.
- **Posters** have no border; an inset 1px `--poster-edge` keeps light posters from bleeding into the page.

#### 3.4.2 Elevation model
Depth is quiet: most things sit flat on the page, and only temporary layers float.

| Level | Treatment | Used for | Meaning |
|---|---|---|---|
| 0 | No border or shadow, or a hairline divider | Page content, list rows, comments, text | Part of the page |
| 1 | `--surface-raised` + `--border-subtle` + `--shadow-sm` | Cards, posters, secondary buttons, inputs | An object you can act on |
| 2 | `--shadow-md` | Hovered cards (pointer only), menus, popovers, the Add button | Lifted or anchored above content |
| 3 | `--shadow-lg` + `--scrim` behind where modal | Sheets, dialogs, toasts | Temporary, above everything |

- **Never nest two raised objects.** A card inside a sheet drops to level 0 (a hairline divider at most).
- **Never** use colored, hard-offset, inner, or glowing shadows. No gradients, glass, or blur effects.

### 3.5 Iconography
- **Phosphor** (`@phosphor-icons/react`) is the only icon library in the project.
- **Weight:** `regular` by default, which matches Inter's stroke and the hairline aesthetic. `fill` only for the active tab and the "on" state of a toggle. No `bold`, `thin`, `light`, or `duotone`.
- **Size:** 20px default, 24px in the tab bar and top bar, 16px inline with `caption` text. Always `currentColor`.
- Import icons individually. Wrap them in one `Icon` component so weight and size defaults live in one place. A lint rule blocks importing any other icon library.
- **Icons never stand alone as meaning.** Navigation icons always have visible labels. Icon-only buttons must have an accessible name and, on desktop, a tooltip (4.1.14).
- No emoji as UI. No icons as decoration.

**Icon map**
| Meaning | Phosphor | Meaning | Phosphor |
|---|---|---|---|
| Add / put in a good word | `Plus` | Vouched / success | `Check` |
| Search | `MagnifyingGlass` | Close / dismiss | `X` |
| Back | `CaretLeft` | Group switcher | `CaretDown` |
| Share | `ShareNetwork` | Copy link | `LinkSimple` |
| Settings | `GearSix` | Group | `UsersThree` |
| Activity | `Bell` | More actions | `DotsThree` |
| Where to watch | `MonitorPlay` | Home tab | `House` |
| My Recs tab | `UserCircle` | Private / visibility | `LockSimple` |
| Edit | `PencilSimple` | Remove | `Trash` |
| Error | `WarningCircle` | Offline | `WifiSlash` |
| Help | `Question` | Robot guess | `Robot` |
| Sign out | `SignOut` | Conversation, comment count | `ChatCircle` |
| Mention | `At` | Spoiler | `EyeSlash` |
| Send comment | `PaperPlaneRight` | Add screenshots (5.18) | `Images` |
| Friends, friend link | `UserPlus` | Caught up | `Check` |
| Expand a section (5.7) | `CaretDown` | Collapse a section (5.7) | `CaretUp` |
| Filters (5.6, v3.8.0) | `SlidersHorizontal` | Want to watch (off / on) | `BookmarkSimple` (regular / fill) |
| Share a title (Home card, v3.9.0) | `Export` | | |
| Replay the tour (Settings, v3.11.0) | `ArrowCounterClockwise` | | |
| Profile photo | `Camera` | | |
| Go to the title (5.17) | `CaretRight` | | |
| Cast (5.7, v3.12.0) | `UsersFour` | Cultural context (5.7, v3.12.0) | `Lightbulb` |
| Grid view (4.1.25, v3.17.0) | `SquaresFour` | Cards view (4.1.25, v3.17.0) | `Columns` |
| Single view (4.1.25, v3.17.0) | `Square` | | |
| Behind the scenes (5.7, v3.12.0) | `FilmSlate` | | |
| Title details (5.7) | `Info` | | |

### 3.6 Imagery
- **Posters are the color.** Real TMDB images in product mode, with a typographic fallback (4.2.1). Never crop, filter, tint, or invert them, in either theme. Show them large enough to enjoy.
- **Avatars:** initials on a people tone. No photos or illustrated faces in the MVP.
- **No illustration** in the product. Empty states use type and, at most, faint outlines of empty poster slots (4.1.18).
- **Brand assets:** the wordmark and monogram follow `BRAND.md`. TMDB and JustWatch attribution logos follow their own guidelines (4.2.1, 5.7).

### 3.7 Motion

#### 3.7.1 Principles
1. **Motion explains.** It shows where something came from or went. It never decorates.
2. **Quiet and quick.** Things fade and settle a few pixels. Nothing bounces, tilts, or overshoots.
3. **Exits are faster than entrances.** About 70% of the enter duration, with `--ease-exit`.
4. **Nothing loops** except skeleton pulses.

#### 3.7.2 Motion specs
| Interaction | Duration | Easing | Movement |
|---|---|---|---|
| Hover (pointer only) | `--dur-fast` | standard | Background or shadow change, no movement |
| Press | `--dur-fast` | standard | Background to `--surface-pressed` or `--action-hover`; buttons scale to 0.98 |
| Toggle and selection | `--dur-fast` | standard | Color, weight, and icon swap |
| Toast in / out | `--dur-base` / 120ms | enter / exit | 6px rise with fade |
| New card on list | `--dur-base` | enter | Fade in from 6px above |
| Sheet in / out | `--dur-slow` / 200ms | enter / exit | From the bottom edge |
| Dialog in / out | `--dur-base` / 120ms | enter / exit | Fade with scale 0.98 to 1 |
| Vouch success | `--dur-base` | enter | Icon cross-fades from `Plus` to `Check` |
| Milestone moment | `--dur-slow` | enter | Fade and 8px rise, once |
| Marketing entrances | `--dur-expressive` | enter | Fade and 8px rise when 20% visible, once, 60ms stagger |

#### 3.7.3 Reduced motion
With `prefers-reduced-motion: reduce`, all transforms, scales, slides, and pulses are removed. State still changes, instantly, with at most an opacity fade of `--dur-fast`.

### 3.8 Interaction states
Every interactive component expresses these states the same way. This table is the contract.

| State | Visual treatment | Semantics |
|---|---|---|
| **Default** | Per component and elevation level | |
| **Hover** (pointer devices only, `@media (hover: hover)`) | Neutral controls: `--surface-hover` background. Primary: `--action-hover`. Cards: `--shadow-md` | |
| **Focus-visible** | `--focus-width` outline in `--focus-ring`, `--focus-offset` away. Never removed, never replaced by hover. Visible on every surface, both themes | `:focus-visible` only |
| **Pressed** | Neutral: `--surface-pressed`. Primary: `--action-hover`. Buttons scale to 0.98 | |
| **Selected / on** | Chips and segments: `--inverse-surface` fill with `--inverse-text`, or a raised segment with 600 weight. Form controls: `--action` fill. Your good word: `--action-wash` with `--action-text`. **Always** with an icon, label, or weight change too | `aria-pressed`, `aria-selected`, `aria-checked`, or `aria-current` |
| **Disabled** | 40% opacity, no hover or press | See the rule below |
| **Loading** | Label replaced with a spinner after 300ms; width locked, no layout shift | `aria-busy="true"` |
| **Error** | `--danger` border, `WarningCircle` icon, message text in `--danger` | `aria-invalid="true"` with `aria-describedby` |
| **Success** | Brief `Check` and label change, then return to default or selected | Announced via a live region |

**Rule on disabled controls:** avoid them. A disabled button can't explain itself and fails people who don't know why. Prefer keeping the action enabled and explaining what's missing when it's used ("Add a title first"). When disabling is unavoidable, use `aria-disabled="true"` (so it stays focusable) plus visible text explaining why.

### 3.9 Touch, pointer, and keyboard
- **Targets:** 44×44px minimum, with at least 8px between adjacent targets. Visually smaller elements (chips, avatar stacks, icon buttons) extend their hit area with padding or a pseudo-element.
- **Thumb zone:** primary actions live in the bottom third on mobile. Destructive actions never sit where a thumb rests.
- **Gestures always have a visible alternative.** Swipe-to-dismiss on sheets also has a close button. No gesture is the only way to do anything.
- **No hover-dependent content.** Anything revealed on hover must also be reachable by tap and focus.
- **Long-press** is not used in the MVP.
- **Keyboard:** everything reachable and operable, in visual order. Esc closes the top layer. Enter activates, Space toggles.
- **Desktop shortcuts** (shown in a shortcuts sheet under Help, never required):
  - `/` focuses search
  - `n` opens "Put in a good word"
  - `g` then `h` goes to Home, `g` then `y` goes to My Recs, `g` then `a` goes to Activity
  - `?` shows shortcuts

  Shortcuts never fire while typing in a field.

### 3.10 Theming and dark mode
**Status: prepared, not shipped.** Turning it on later should mean flipping a switch and tuning values, never editing components.

**Enforced now**
1. Components use semantic roles only. They never reference primitives or hex values. A lint rule fails the build otherwise (11.5).
2. Neutral roles invert in dark mode; the cobalt accent lightens (`#8EA2FF`) and `--on-action` becomes dark. People tones stay the same, with a subtle `--poster-edge` ring.
3. Shadows get stronger in dark mode, because soft light shadows vanish on dark surfaces; `--surface-raised` being lighter than `--surface` does most of the depth work.
4. Images are never filtered in dark mode.
5. Every contrast pairing must pass in both themes (3.1.3).

**Shipped now:** the dark token block, the lint rule, and a dev-only theme toggle on `/styleguide` (also `?theme=dark`). The marketing route group forces `data-theme="light"`.

**When it's switched on:** set `data-theme` on `<html>` from a tiny inline script before first paint (no flash). Default from `prefers-color-scheme`, with a System / Light / Dark setting. Update `<meta name="theme-color">` to match.

**Forced colors (Windows High Contrast):** soft shadows and tinted backgrounds disappear in forced-colors mode. Under `@media (forced-colors: active)`, give cards, fields, chips, and buttons a 1px `CanvasText` border, make selected states use `Highlight`, and keep focus outlines. Never rely on a shadow or tint alone to separate something that matters.

---

## 4. Components

### 4.0 How every component is specified
Each component documents: **purpose**, **anatomy**, **variants and sizes**, **states** (per 3.8), **behavior**, **accessibility** (role, keyboard, announcements), **content rules**, and **don'ts**. A component isn't done until it meets the component definition of done (12.2).

**Choosing the right component**
| If you need to… | Use | Not |
|---|---|---|
| Trigger an action | Button | Link styled as a button |
| Go somewhere | Link | Button that navigates |
| Toggle one thing on or off in settings | Switch | Checkbox |
| Pick several from a list in a form | Checkbox | Filter chips |
| Narrow what's shown right now | Filter chip | Checkbox |
| Switch between 2 to 4 views of one set | Segmented control | Tabs |
| Show a task or picker on mobile | Sheet | Full page |
| Require a decision before continuing | Dialog | Sheet or toast |
| Confirm an action the user just took | Toast | Dialog |
| Report an ongoing system condition | Banner | Toast |
| Offer 3 or more secondary actions on an object | Menu | Row of icon buttons |

### 4.1 Primitives

#### 4.1.1 Button
- **Purpose:** trigger an action.
- **Variants:**
  - `primary`: `--action` fill, `--on-action` label. One per screen.
  - `secondary`: `--surface-raised` fill, `--border-subtle` hairline, `--shadow-sm`, `--text` label.
  - `ghost`: no fill, border, or shadow; `--surface-hover` on hover. For low-emphasis actions.
  - `danger`: `--surface-raised` fill, hairline, `--danger` label; `--danger-tint` on hover.
  - `outline` (v3.7.0): `--surface-raised` fill, 1px `--border-strong`, `--text` label. The quieter partner of a primary pill (Want to watch on the title page, a vouched `block` button).
  - `wash` (v3.9.0): `--action-wash` fill, `--action-text` label. A toggle that's on, quietly: the vouch button once vouched.
- **Shapes** (v3.7.0): `control` (default, `--radius-control`, `label` at 600) and `pill` (`--radius-pill`, `label-caps`). Pills are only for the full-width actions on the title page, at `lg`. `round` (v3.9.0): `--radius-pill` with `label` at 600 in sentence case, 12px padding and a 4px icon gap, for a Home card's two side-by-side actions (4.2.2).
- **Sizes:** `lg` 48px (main action on a screen or sheet), `md` 40px visual with a 44px hit area (default), `sm` 32px visual with a 44px hit area (dense rows only).
- **Anatomy:** `--radius-control`, `label` text at weight 600, optional leading 20px icon, 16px horizontal padding (20px for `lg`).
- **States:** all from 3.8, including the 0.98 press scale.
- **Behavior:** full-width on mobile when it's the main action of a sheet or form.
- **Which one** (v3.10.0, the CTA audit): a page's or form's main action is `primary` `lg` (Add to My Recs, Send feedback, Unsubscribe); an empty state's one action is `primary` `lg` (4.1.18); Retry in an error state is `secondary` (4.1.19); a page that can't load offers its way out as `secondary`. Something that goes somewhere is a link styled as a button (`ButtonLink`), never a `<button>` that navigates. Text actions inside a bar or a line (Clear all) are `ghost` `sm`, never a hand-styled underline.
- **Accessibility:** native `<button>`. The accessible name matches the visible label.
- **Content:** a verb plus an object ("Add a movie or show I recommend", "Copy link", "Leave group"). Never "OK", "Submit", "Yes", "Continue", "Choose", or "Click here"; a count alone ("12 good words") isn't a label either: "Show 12 good words".
- **Don't:** use primary for destructive actions, put two primaries side by side, disable instead of explaining, or use the `pill` shape anywhere but the title page (elsewhere pills are for chips).

#### 4.1.2 Icon button
- **Purpose:** a frequent, well-understood action where space is tight (close, more, back).
- **Anatomy:** 44px square hit area, 20 to 24px icon in `--text` (or `--text-muted` when secondary), no border. Hover and press use a 36px `--radius-control` `--surface-hover` / `--surface-pressed` background.
- **Accessibility:** `aria-label` is required. A desktop tooltip mirrors the label.
- **Don't:** use it for an action whose icon isn't universally understood. Use a labeled button instead.

#### 4.1.3 Link
- Inline links are `--text` with a 1px underline in `--border-strong`, offset 3px (never color-only). On hover the underline and text turn `--action`.
- Standalone links (for example "See all 12 comments") are `label` weight 500 in `--action-text`, with an underline on hover.
- External links open in the same tab unless the user is mid-task, in which case they open in a new tab with a visually hidden "(opens in new tab)" label and an icon.

#### 4.1.4 Text field
- **Anatomy:** label above (always visible, never placeholder-only, `label` in `--text`), 44px field, `--radius-control`, 1px `--border-strong`, `--surface-raised` fill, 16px text, helper or error text below in `caption`.
- **States:** default, hover (border `--text-muted`), focus (border `--action` plus focus ring), filled, error (`--danger` border, icon, message), disabled, read-only (`--surface-sunken` fill, no border).
- **Behavior:** validate on blur and on submit, never on first keystroke. Clear an error as soon as the input becomes valid. Never clear the user's input on error.
- **Accessibility:** `<label for>`, `aria-describedby` linking helper and error text, `aria-invalid` on error, correct `type`, `inputmode`, and `autocomplete` (`email` for sign-in).
- **Content:** labels are nouns ("Email"). Helper text explains format before the error does.

#### 4.1.5 Textarea (note field)
- Same as the text field, auto-growing from 2 to 5 lines.
- **Character counter** appears at 100 of 140 characters ("40 left"), turns `--danger` at 0, and hard-stops input there. The count is announced politely at 20 left and at the limit, not on every keystroke.
- A draft survives accidental sheet dismissal for the session (5.4).

#### 4.1.6 Checkbox
- 20px box, 1px `--border-strong`, radius 5, `--surface-raised`. Checked: `--action` fill with a white `Check`. The entire row is the hit target (44px tall). Used in the group picker.
- Native `<input type="checkbox">` visually restyled, never a div.

#### 4.1.7 Switch
- For settings that take effect immediately (email digest on/off). Track 44×26, thumb 22px white with `--shadow-sm`. Off: `--border-strong` track. On: `--action` track, thumb slides right. A visible "On"/"Off" label sits beside it so state isn't color or position alone.
- `role="switch"` with `aria-checked`. Never used in a form that needs a Save button; use a checkbox there.

#### 4.1.8 Segmented control
- For All / Movies / Shows. A `--surface-sunken` track with `--radius-control`, 2px inner padding. The selected segment is `--surface-raised` with `--shadow-sm` and weight 600; unselected segments are `--text-muted` at weight 500.
- Implemented as a radio group (`role="radiogroup"`), arrow keys move selection. Changes apply immediately and update the URL. The selected segment slides between positions in `--dur-fast` (instant under reduced motion).

#### 4.1.9 Chips
- **Group chip:** shows which list something is on. Pill, `--surface-sunken` fill, 8px dot in the group's people tone, name in `caption` weight 500. Not interactive unless it's a link to that list.
- **Filter chip:** toggle for narrowing. Unselected: `--surface-raised`, `--border-subtle` hairline, `label` weight 500. Selected: `--inverse-surface` fill, `--inverse-text`, leading `Check` 16px. `aria-pressed`. Optional count in tabular figures ("Netflix 12").
- Visual height: group chips 32px, filter, chip button, and removable chips 36px with 16px padding (v3.9.0, Sydney's mockup); hit area 44px.
- **Chip button** ("Filters", v3.8.0): the filter chip's unselected look with a leading icon (`SlidersHorizontal`) in place of the trailing caret, and `aria-haspopup="dialog"`. When filters are on, it shows how many in a 20px `--inverse-surface` count circle ("Filters, 2 on"), and its border becomes `--border-strong`. Not a toggle, so no `aria-pressed`. Always labeled (v3.10.0): the icon-only form is retired, since an icon alone doesn't say "filters" to everyone.
- **Removable chip** (retired, v3.10.0): filters picked in the sheet now show in the bar as selected filter chips, which already turn off when tapped.

#### 4.1.10 Avatar and avatar stack
- Circle in a people tone assigned deterministically from the user id, initial in `--on-people`, Inter 600. Sizes 24, 32, 40, 56, 80 (My Recs' header, v3.8.0). **Photo** (v3.8.0): when the person has a profile photo, it fills the circle (`object-cover`) over the initial, which shows again if the image fails. Photos load in one batch per screen. No border in light mode; a 1px `--poster-edge` ring in dark mode.
- **Stack:** overlap 25%, each avatar separated by a 2px ring in the background color, max 3 visible, overflow as "+N" in `caption` on `--surface-sunken`. The stack is one element with an accessible name ("Priya, Jonah, and 2 others"). Individual avatars inside are `aria-hidden`.

#### 4.1.11 Badge
- **Count badge** (unread Activity, new comments): pill, `--action` fill, `--on-action` text, `caption` weight 600, tabular figures, min width 18px. Never above "99+".
- **Label badge** ("New" on cards): pill, `--action-wash` fill, `--action-text`, `caption` weight 600.
- Always has a text equivalent for screen readers.

#### 4.1.12 Menu
- For 3 or more secondary actions on an object (edit note, change groups, remove). Opens from a `DotsThree` icon button.
- Mobile: renders as a sheet with full-width rows. Desktop: popover anchored to the trigger, level 2 (`--surface-raised`, `--border-subtle`, `--radius-card`, `--shadow-md`), rows 40px tall with `--surface-hover` on hover.
- **Accessibility:** menu button pattern (`aria-haspopup`, `aria-expanded`), arrow keys move, Esc closes and returns focus. Destructive items sit last, in `--danger`, separated by a divider.

#### 4.1.13 Sheet and dialog
- **Sheet (mobile tasks and pickers):** slides from the bottom, `--surface-raised`, `--radius-sheet` top corners, `--shadow-lg`, a 36×4 drag handle in `--border-subtle`, a visible close button, `--scrim` behind. Title in `title-m`. Max 90% of the visible height (above the keyboard when it's open, so the title and fields never slide off the top); content scrolls inside, header and primary action stay pinned. The Add sheet is always that full height on phones, so the search field stays put as results come and go and steps don't jump in size. On desktop it becomes a centered modal up to 480px wide.
- **Dialog (decisions only):** centered, up to 400px, `--surface-raised`, `--radius-card`, `--shadow-lg`, 24px padding, a title that asks the specific question, one sentence of consequence, then actions: the safe action first in reading order, the committing action last. Destructive commit uses the `danger` button.
- **Both:** focus moves to the first meaningful element (the title for dialogs, the first field for sheets), focus is trapped, Esc and scrim tap close (except dialogs guarding irreversible actions, where the scrim does nothing), focus returns to the trigger, body scroll locks. Use native `<dialog>` where possible, with `aria-labelledby` pointing at the title.
- **Don't:** stack a sheet on a sheet (replace the content instead), or use a dialog to confirm something that has Undo.

#### 4.1.14 Tooltip
- **Desktop only**, supplementary only: mirrors the label of icon-only buttons and shortcut hints. Appears on hover after 500ms and immediately on focus; dismissible with Esc; never contains essential or interactive content.
- Never on touch. If information matters, it's visible text.

#### 4.1.15 Toast
- Bottom-center above the tab bar (bottom-left on desktop), `--inverse-surface` with `--inverse-text`, `--radius-control`, `--shadow-lg`, `body` text. Actions (Undo, Retry) are `--inverse-text` at weight 600 with an underline. Max one visible; a new toast replaces the old.
- Auto-dismisses after 5 seconds; 8 seconds if it has an action (Undo, Retry). The timer pauses on hover and focus.
- `role="status"` (polite). The action is a real button reachable by keyboard.
- **Don't:** use a toast for errors that need input, for anything the user must read, or for success of something they can see already happened.

#### 4.1.16 Banner
- A persistent, inline message at the top of the content area for an ongoing condition (offline, sign-in link expired, TMDB unavailable). Full width, `--radius-card`, `--border-subtle` hairline, icon plus one sentence plus an optional action.
- Tones: info (`--surface-sunken`), warning and error (`--danger-tint` with `--danger` icon). Non-critical banners are dismissible.
- `role="status"`, or `role="alert"` only for errors that block the current task.

#### 4.1.17 Skeleton and spinner
- **Skeleton** for content regions: `--surface-sunken` blocks matching the final layout's shapes and sizes exactly, with a slow opacity pulse (static under reduced motion). The region has `aria-busy="true"` and a visually hidden "Loading list".
- **Spinner** only inside buttons and small inline actions, never for a content region. 16 to 20px, `currentColor`.
- **Show loading indicators only if loading takes more than 300ms**, and once shown, keep them for at least 500ms to avoid flicker.

#### 4.1.18 Empty state
- Left-aligned on mobile, centered on wide screens, max `--width-reading`: a `title-m` heading, one sentence of body in `--text-muted`, and one primary action. The only visual is optional: a row of three empty poster-shaped outlines in `--border-subtle` (dashed), suggesting a list waiting to be filled.
- Must say **why** it's empty and **what to do next**. Never blank, never "No data". No illustrations or mascots.

#### 4.1.19 Error state
- Same shape as the empty state, for a region that failed to load: a 24px `WarningCircle` icon in `--text-muted`, a plain-language heading, one sentence on what to try, and a Retry button. Keep any content that did load visible around it.

#### 4.1.20 Milestone moment
- For the few moments worth marking: first good word, first group created, first friend joins, 10th good word.
- A quiet card at the top of the list (level 1): a `display-m` line in Instrument Serif ("Your first good word."), one sentence in `--text-muted`, and a close button. It fades and rises into place once (3.7.2) and stays until dismissed or the next visit.
- No confetti, stickers, achievement badges, or sounds.
- Announced once via a polite live region ("Milestone: your first good word").

#### 4.1.21 Tabs (removed, v3.8.0)
- Replaced on My Recs by the filter bar's Movies and Shows chips (5.6). Choose with a segmented control (4.1.8), a filter chip, or a title menu (4.1.22).

#### 4.1.23 Breadcrumbs (v3.10.0)
- **Purpose:** say where a page sits and offer the way up, on pages below a tab (Settings and its pages, Friends, Help, Add recs) and on Add. Following NN/g: they show the hierarchy, not your history; they supplement the tab bar and rail, never replace them; they start at Home; the current page is last and isn't a link; they're never on a top-level page (Home, My Recs, Activity) or on the title page, whose Back floats on the poster.
- **Anatomy (768px and up):** one line in `label`, `--text-muted` links with `CaretRight` 16px separators, and the current page in `--text` at weight 500: Home › My Recs › Settings › Notifications. Links are 44px tall.
- **Anatomy (phones):** only the page above, as a 44px link with `CaretLeft` 20px: "‹ Settings". One line, truncated with an ellipsis, never wrapped or shrunk (NN/g: wrapping and tiny targets are the mobile failures).
- **Placement:** the first thing in the page's content, under the header and above the `<h1>`, with 8px below it.
- **Accessibility:** `<nav aria-label="Breadcrumb">` around an ordered list; the current page has `aria-current="page"`. On phones the hidden levels are hidden from everyone, and the parent link is named "Back to Settings".

#### 4.1.24 Settings rows (v3.10.0)
- **Purpose:** an index of settings, each row opening a page that does one job (5.16).
- **Anatomy:** a group's heading in `label-caps`, `--text-muted`; then rows on `--surface-raised` with `--radius-card` around the group and hairlines between rows. A row is 56px at least: an optional 20px leading icon in `--text-muted`, the label in `body`, the current value in `body`, `--text-muted`, right-aligned and truncated, then `CaretRight` 20px. The Profile row leads with your 56px avatar, your name in `body-strong`, and "Photo, cover photo, and name" in `caption`.
- **Behavior:** the whole row is one link, `--surface-hover` on hover and `--surface-pressed` when pressed.
- **Accessibility:** a list of links; each link's name is its label, then its value ("Notifications, All on").

#### 4.1.22 Title menu (v3.8.0)
- **Purpose:** a page title that switches what the page shows, when the views are siblings: My Recs and **Want to watch**.
- **Anatomy:** the current view's name in `display-m` with a 24px `CaretDown` in `--text-muted`, 44px tall, `--surface-hover` on hover. It's the page's `<h1>`. The menu (4.1.12) lists every view, with `Check` on the current one.
- **Behavior:** picking a view changes it at once and pushes the URL (`?view=`), keeping the shared filters; the last view is remembered on the device.
- **Accessibility:** a menu button named "Showing My Recs. Switch view"; arrow keys move, Enter picks, Esc closes and returns focus. No rotation on the caret.

#### 4.1.25 View mode toggle (v3.17.0)
- **Purpose:** how a scrolling set of titles is laid out, the way photo apps offer it: **Grid** (posters only, dense), **Cards** (two across, each with its title, who recommended it, and the note), and **Single** (one card at a time, full column width).
- **Anatomy:** three 36px icon buttons in a `--surface-sunken` track, `--radius-control`, the picked one on `--surface-raised` with `--shadow-sm` (the segmented control, 4.1.8, icon-only): `SquaresFour` Grid, `Columns` Cards, `Square` Single, each in `--text-muted`, `--text-default` when picked, with a tooltip naming it. It sits at the end of the filter bar's chip row (4.1.9), outside the part that scrolls; on the public shared list it sits beside the heading.
- **Where:** My Recs and Want to watch (default Grid), a person's view (default Cards), the public shared list (default Cards), and Home (default Single, the `home` card; Grid and Cards use the `grid` rec card, whose poster opens the title page).
- **Layouts:** Grid is 3 posters across on phones (4 from 768px, 5 from 1024px), 4px apart (`--space-1`); Cards is today's `grid` card layout; Single is one `grid` card per row, at most `--width-reading` wide and centered (Home's Single is its `home` cards).
- **Behavior:** picking a mode applies at once and replaces the URL (`?layout=grid`, `cards`, or `single`; the default is left out), keeping filters; `?view=` stays the title menu's (4.1.22). It isn't a filter, so it doesn't count toward Filters or Clear all.
- **Accessibility:** a radio group named "Layout", each radio named by its mode ("Grid"), arrow keys move (4.1.8). 44px hit areas around the 36px buttons.

### 4.2 Domain components

#### 4.2.1 Poster
- 2:3 ratio, `--radius-poster`, inset 1px `--poster-edge`, `--shadow-sm`. A fixed aspect-ratio box so it never shifts layout. `--surface-sunken` placeholder while loading. Lazy-loaded below the fold. `alt` is the title and year, or empty when the title is written right next to it.
- **Image sizes** come from TMDB's size variants via `srcset` (Section 9). The `feature` size (Home cards) is the full column width, flush like `hero`, edge to edge on phones, with up to w780 in the srcset (v3.6.1).
- **`hero`** (the title page, 5.7, v3.6.0): always 100% of the available width, edge to edge, at every screen size (beside the rail on desktop, and the whole pane beside a conversation), flush: no radius, shadow, or edge ring, so the image meets the screen's edges. Still 2:3 and still reserves its space. Its srcset adds TMDB's `original` (about 2000px) so it stays sharp on wide screens.
- **Fallback (typographic poster)** when there's no image or it fails: a people-tone fill, the title in Instrument Serif (white, sized to fit, max 3 lines, never under 24px on grid cards; on 64px row posters show only the first letter), and year and type in `caption` in solid white.
- **Fallback tone comes from genre.** Use the first genre TMDB lists, mapped by mood:

  | Tone | Mood | TMDB genres |
  |---|---|---|
  | clay | Heat and intensity | Action, Adventure, Action & Adventure, Thriller, Horror, War, War & Politics, Western |
  | ochre | Light and warm | Comedy, Family, Kids, Animation, Music, Reality, Talk |
  | moss | Grounded and real | Documentary, History, Crime, News |
  | plum | Dreamy and emotional | Drama, Romance, Fantasy, Science Fiction, Sci-Fi & Fantasy, Mystery, Soap, TV Movie |

  - The mapping lives in one constant (`genreAccent`), whose values are `clay`, `ochre`, `moss`, and `plum`.
  - Unmapped or missing genres fall back to a tone picked deterministically from the title id.
  - The tone is resolved once when the title is first saved and stored on the title record, so it never changes later.
  - Color is decoration only. The genre is always shown as text on the detail screen.
- **TMDB attribution is required**, persistently, in About (under My Recs › Help): the TMDB logo and "This product uses the TMDB API but is not endorsed or certified by TMDB."

#### 4.2.2 Rec card
One component, four variants. Home uses the same component (`variant="home"`), never a separate card (PRD F16.11).
- **`grid`** (lists): no card box. The poster (level 1) is the object; beneath it, 10px apart: title (`card-title`, 2 lines max), meta (`caption`, `--text-muted`, "Series · 2024"), the vouched-by row, and, if there is one, the most recent friend note as a quote (`caption` in `--text-muted`, in curly quotes, 2 lines max). When the group's conversation has comments, a comment count sits at the end of the meta line (`ChatCircle` 16px and the number), with a 6px `--action` dot when there are comments you haven't seen. A "New" label badge (4.1.11) sits on the poster's top-left corner, 8px in.
- **`grid`, poster** (My Recs and Want to watch, v3.7.0): the poster alone, posters 8px apart (`--space-2`), like a photo grid. The link's accessible name still carries the title, type, year, who vouched, where it's shared ("Only you", "Shared with your friends", groups), New, and comments, so nothing is lost to a screen reader.
- **`row`** (search results, dense lists): 48×72 poster left; title, meta, and vouched-by right; vouch button trailing. Level 0, hairline `--border-subtle` dividers between rows, 12px vertical padding.
- **`detail`** (title screen, 5.7, v3.6.0): the `hero` poster, always full width, with Back floating on it, the title as `title-l`, the count of people you know who have it on their list (`caption`, `--text-muted`, `BookmarksSimple`), then **Add to watch list** and **Recommend this** side by side exactly as on a `home` card (v3.16.0: two `round` `md` buttons, 8px apart, each half the row; Recommend this fills the row once vouched, as `wash` "Your good word" with its menu), the overview to 3 lines with More and Less, then **Good words** as cards in a sunken panel (yours, then friends'), then **Conversations** apart from them (v3.11.0); then group conversations (flag on); then the collapsed Where to watch and Details sections, Details showing the meta line in its row.
- **`home`** (Home, 5.19, v3.9.0 from Sydney's "Feed, option C" mockup): image-first, like a photo shared by a friend. Level 0, no card box, the full width of Home's column (edge to edge on phones), with an 8px `--surface-sunken` band closing each card. Top to bottom:
  1. **Who:** avatar stack (32) and names in `body-strong`, newest first ("Jonah", "Jonah and Tess", "Jonah, Tess and 2 more"; you're named as "You" when you've vouched); each name is a link to that person's profile (`/people/[userId]`, "You" to `/you`), underlined on hover (v3.15.0), then the relative time of the newest good word (`caption`, `--text-muted`), and, with the groups flag on, the group's chip only when the card reached you through that group and not through friendship. A 56px row with 16px side padding.
  2. **Poster:** the `feature` poster (4.2.1), full width, flush, 2:3. It's the link to the title page, named by the title. The New badge sits on its top-left corner, 16px in. **Share** floats on its top-right corner, 12px in: a 44px `--surface-raised` circle with `--shadow-md` and `Export` 20px, named "Share The Night Ferry". It shares a picture (v3.11.0): the poster alone, edge to edge at 780 × 1170 (2:3, TMDB's w780, never cropped or scaled up), with one small tag on its bottom-right corner, 28px in: the monogram and "Recommended by" (Instrument Serif italic, graphite) and your name (ink), 34px, on paper with a 20px radius and a soft shadow so it reads on any artwork, about 12pt when Messages shows the picture at a third of its width. A name over 24 characters ends in an ellipsis. Without a poster, or when it doesn't load within 5 seconds, the typographic stand-in (4.2.1) takes its place with the same tag. The picture is sent alone, with no title or text beside it, through the system share sheet; where there's no way to share a picture, it downloads with a toast. The name is always the sharer's; a friend's note or name never travels.
  3. **Note** (v3.15.0, like an Instagram caption): right under the poster, one run of `body` text: the author's name in `body-strong` (a link to their profile; your own name for yours), a space, then the note as typed, in `--text-default`, without quotation marks, never truncated or auto-capitalized; it wraps under the name. The newest note from someone other than you leads (yours only when there's no other). With several good words, "See all 3 good words" (tertiary link to the title page) sits under it. With no note, only See all shows (or nothing). No title name: the poster carries it (v3.9.0). 16px side padding, 12px above. Comments are hidden (PRD v1.14.0), so a caption can't be mistaken for one; if conversations come back, revisit how the two differ.
  4. **Actions:** two `round` `md` buttons (4.1.1) side by side, 8px apart, each half the row: **Add to watch list** (4.2.17; `secondary` with `Plus`, then `primary` with `Check` reading "On my watch list") and **Recommend this** (the vouch button, 4.2.3: `secondary` with `Plus`; once vouched, `wash` with `Check` reading "Your good word", filling the row since Add to watch list hides). Below `sm` (384px) their icons step aside so both labels fit.
  5. **Comments from friends:** after a hairline, "Comments from friends (12)" (`label` at 600, the count in parentheses in `--text-muted` on the same baseline, never wrapping apart from the words (v3.14.0), with a 6px `--action` dot for unseen comments) and **View all** (tertiary link) at the right, then the latest comment led by its author's avatar (32): name in `body-strong`, text on one line with ellipsis, or "a spoiler comment" in italic. Then your avatar (32) beside **Add a comment…**: a 44px `--surface-sunken` pill in `body`, `--text-muted`, which opens the conversation with the composer focused. With no comments, only Add a comment shows, never "0".
  - **Never on the card:** hearts, likes, view counts, double-tap, where to watch, type or year, or a share that carries a friend's words.
  - **Accessibility:** each card is an `<article>` named by its first line ("Jonah and Tess recommended The Night Ferry"). Because it has several targets, the card itself isn't a link; the poster is. View all is named "View all 12 comments on The Night Ferry"; the comments heading is a level 3 heading naming its section.
- **Friends chip** (My Recs cards and your own good word on title detail, PRD F16.2): the group chip's style with the `UserPlus` icon in place of the people-tone dot, labeled "Friends", before any group chips. The accessible name says "Shared with your friends."
- **Vouched-by row:** avatar stack (24px) plus names in `caption` ("Priya, Jonah +1"). Always visible. Your own good word is listed as "You".
- **Behavior:** the whole card is one link to the detail screen. In `row`, the vouch button is a separate target, and the rest of the row is the link. No nested interactive elements inside the card link. Desktop hover raises the poster to `--shadow-md`; nothing moves.
- **Accessibility:** the accessible name reads as a sentence: "The Night Ferry, series, 2024. Vouched for by Priya and Jonah." 

#### 4.2.3 Vouch button (signature component)
- **Purpose:** put in (or take back) your good word on a title.
- **States:**
  - Not vouched: `primary` on the detail screen (it's that screen's one primary action), `secondary` in rows. `Plus` icon, "Put in a good word". In rows below 768px the label is just "Add" (the title is part of its accessible name: "Add The Night Ferry"), so the title and names keep their room on small phones.
  - Vouched: `--action-wash` fill, `--action-text` label and `Check` icon, "Your good word". `aria-pressed="true"`.
- **Behavior:**
  - Tapping when not vouched opens the confirm sheet (5.4) so the user can add a note and see who will see it.
  - Tapping when vouched opens a small menu: Edit note, Change groups, Remove from My Recs (v3.17.1; was "Take it back"). "Remove from My Recs" removes immediately with an Undo toast, unless the conversation under the good word has comments: then a dialog asks first (5.11, v3.11.0).
  - Updates are optimistic. On failure, the state reverts and a toast offers Retry.
  - Success cross-fades the icon from `Plus` to `Check` (3.7.2).
- **Sizes:** `lg` on the detail screen, `md` in rows.
- **`block`** (the title page, v3.6.0): full width, 48px tall, `--radius-pill`, the label in `label-caps` (`label` size, semibold, uppercase, `overline` tracking). Not vouched: `primary`, `Plus`. Vouched: the `outline` variant (4.1.1), `--text` label, `Check`, "Your good word", opening the same menu.

#### 4.2.4 Title search
- Full-width field with `MagnifyingGlass` icon and a clear button. Autofocus on the Add page.
- Debounce 250ms; minimum 2 characters. Results are rows led by a 64×96 poster, then the title (`card-title`) and the year only (`caption`), then the annotation. No type, runtime, or genres: the poster carries recognition (v3.5.0).
- **Result annotations** prevent duplicates: "On your list" for titles you already vouched for; friends' avatars for titles they vouched for ("Priya vouched for this").
- **States:** empty (recent searches, up to 5, clearable), loading (3 skeleton rows), results, no results ("Nothing for 'nite ferry'. Check the spelling, or try the original title."), error ("Search isn't working right now. Try again." with Retry), offline ("You're offline. Search needs a connection, so try again when you're back." with Retry).
- **Accessibility:** combobox pattern with a listbox (`role="combobox"`, `aria-expanded`, `aria-activedescendant`). Arrow keys move, Enter selects, Esc clears then closes. Result count announced politely ("6 results").

#### 4.2.5 Group switcher
- Top-bar control on Home and on group lists: the current place ("Home" or the group name) plus `CaretDown`. Opens a sheet listing **Home** first, then your groups (sorted by recent activity, each with avatar stack and member count), then "Create a group". There is no All groups; Home replaces it (PRD F16.8).
- The current place is always named on screen.
- Each group row shows a count badge (4.1.11) of new good words since your last visit (PRD F5.5). The switcher's button shows an unread dot when any group has some; on desktop the rail's group rows show the counts.

#### 4.2.6 Visibility line
- A one-line statement of audience wherever content is created or shared: `LockSimple` icon plus the audience in words: "Visible to your friends", "Visible to your friends and College crew", "Visible to your friends and 3 groups", "Visible to College crew · 6 people", "Visible to 2 groups · 14 people". A people count shows only when the audience is groups alone; friends are never counted (5.14).
- Tapping it opens the **audience picker**: a **Your friends** checkbox first (`UserPlus`, on by default, described "Everyone you're friends with", or "No friends yet. They'll see it once you add some."), then each of your groups as a checkbox (off by default) (PRD F16.2). It updates live. Without the home_enabled flag there's no Friends option and groups default to all of them.
- This is how the "private by default, visibly so" principle shows up in UI. It is required on the confirm sheet, the Add recs screen, the composer, and invite screens.
- With everything off it reads "Only you, for now" in the default muted color; that's allowed (PRD F4), so it's not an error. With Friends on and no friends yet, it reads "Visible to your friends, once you add some".
- **In the composer** (4.2.11) it's compact and read-only: "College crew will see this" in a group conversation, and "Everyone who can see Jonah's good word will see this" (or "your good word") under a good word. It never names groups or counts the viewer can't see (PRD F16.6, rule 4).

#### 4.2.7 Invite card
- Group name, avatar stack, member count, the invite link in a read-only field, "Copy link" (`secondary`), and "Share" (`primary`, uses the Web Share API with copy as fallback).
- Copying confirms with a toast ("Link copied. Send it to someone whose taste you trust.").
- States: link active, link reset (owner only, 5.8), expired.
- **Friend link variant** (Friends screen, 5.20): your name and avatar instead of a group's, no member count, the heading "Your friend link", the same Copy link and Share, and Reset link in a menu. Share text: "Be friends with me on Good Word, where we share the shows and movies we'd vouch for."

#### 4.2.8 App bars and navigation
- **Top bar:** 52px, `--surface` fill. Switcher on the left ("Home" or the group name in `heading` with `CaretDown`, 4.2.5); on the right, the Activity icon button (`Bell`, with a count badge, 4.1.11) and the invite icon button. A hairline `--border-subtle` bottom border appears only once content scrolls under it. No blur or translucency. The page's `title-l` sits below the bar in content, not in it.
- **In the app today (below 1024px):** the header holds the wordmark on the left and the Activity bell on the right; on Home, the wordmark has the tagline under it in `caption`, `--text-muted`: "Recommendations from people you like and trust" (v3.9.0); the switcher sits in Home's own bar, and the switcher, group details, and invite button sit in a group list's own bar. The conversation screen has its own compact header (5.17) and no tab bar. The title page has no header either: its Back button floats on the poster (5.7, v3.6.0); the tab bar stays.
- **Tab bar (mobile):** 72px plus safe-area inset (`--tabbar-height`, v3.9.0), `--surface` fill with a hairline top border. Three destinations: **Home**, **Add**, **My Recs**. Home and My Recs are 24px icons over `caption` labels; inactive in `--text-muted` with `regular` icons, active in `--text` with `fill` icons, weight 600, and `aria-current="page"`. **Add** is centered: a 56px `--action` circle with a white `Plus` (v3.9.0, Sydney's mockup), `--shadow-md`, sitting within the bar (not floating above it); a link to the Add page named "Add a movie or show I recommend" (v3.10.0).
- **Rail (1024px and up):** 240px left rail on `--surface` with a hairline right border: the wordmark, a full-width primary **Add a rec** link (v3.10.0, Sydney's name for it; the rail is too narrow for the full "Add a movie or show I recommend", which is the Add page's title), then Home, Activity, and My Recs as 40px rows (`--surface-hover` on hover, `--surface-sunken` with weight 600 when current), then the group list with people-tone dots.
- Add is a page (v3.10.0): the tab bar's Add and the rail's button are links to `/add` (5.4).

#### 4.2.9 Robot guess card
- Only shown after the user explicitly asks for a robot guess (5.15).
- **Must be visually unmistakable from human good words:** `--surface-sunken` fill, `--radius-card`, a **1px dashed `--border-strong`** border, a `Robot` icon with the label "Robot guess" in `caption` weight 600, no avatars, no quote, no vouched-by row. Level 0, no shadow.
- Never appears inside a list or mixed into a list of human good words. It can be converted into a real good word only if a human vouches for it, at which point it becomes a normal card.

#### 4.2.10 Comment
- **Purpose:** one message in a conversation: under a good word, or on a title within a group (5.17).
- **Anatomy:** avatar (32) · name (`body-strong`) · relative time (`caption`, in a `<time>` element) · "edited" (`caption`, if edited) · body (`body`, max `--width-reading`) · more-actions icon button (`DotsThree`) for the author, and for the group owner. Level 0 on `--surface`, no border or shadow. Comments are separated by `--space-4`.
- **Reply** (v3.7.0): on someone else's comment, **Reply** sits at the end of the name row, quiet like the time (`caption` at 600, `--text-muted`, `--text` on hover, a 44px hit area), named "Reply to Priya". It puts "@Priya " in the composer and focuses it, unless they're already mentioned. Replies are comments like any other; there are no nested threads.
- **Grouping:** consecutive comments by the same person within 5 minutes collapse the avatar and name, so a burst reads as one turn (standard messaging pattern). The time shows on the first of the group.
- **Mentions** render as `@Name` in `body-strong`. A mention of **you** is shown in `--action-text` on an `--action-wash` pill (4px horizontal padding), so it's findable at a glance; the text itself (your name) means it never relies on color alone.
- **Variants:** default, mentions-you (a 2px `--action` bar on the leading edge plus the visually hidden label "Mentions you"), spoiler (4.2.12), sending (body at 60% opacity with "Sending…" caption), failed (`WarningCircle`, "Didn't send." with Retry and Delete), new (the first unseen comment is preceded by a "New" divider).
- **Actions:** author: Edit, Delete. Group owner: Delete (on anyone's comment). No reactions in the MVP.
- **Edit** happens inline in place (the body becomes a textarea with Save and Cancel). Edited comments show "edited", because unlike notes, conversations depend on what was said when.
- **Delete** is immediate with an Undo toast (5.11). Deleted comments disappear entirely; there are no nested replies to orphan.
- **Accessibility:** each comment is an `<article>` in an ordered list, with an accessible name like "Priya, 2 hours ago". The actions button is labeled "More actions for Priya's comment".
- **Don't:** nest replies, show read receipts, or show typing indicators.

#### 4.2.11 Composer (with mentions)
- **Purpose:** write a comment in the current conversation.
- **Anatomy:** pinned to the bottom of the conversation screen above the safe area (and above the keyboard, via `visualViewport`, 8.2): the compact visibility line ("College crew will see this", or "Everyone who can see Jonah's good word will see this", 4.2.6), then an auto-growing textarea (1 to 5 lines, `--surface-raised`, 1px `--border-strong`, pill radius at 1 line, `--radius-card` when taller), then a row with the Mention button (`At`), the Spoiler toggle (`EyeSlash`, `aria-pressed`, label "Spoiler", shown in `--action-text` with `fill` weight when on), and the Send button (`PaperPlaneRight` in white on a 36px `--action` circle, 44px hit area). Under that row, a helper line in `caption` `--text-muted` explains the toggle and is its description (`aria-describedby`): "Tap Spoiler if your comment gives away part of the story.", and once it's on, "Marked as a spoiler. It stays covered until someone taps to reveal it." (v3.14.0). The composer sits on `--surface` with a hairline top border.
- **Placeholder:** "Say something to College crew…" in a group conversation; "Say something about this…" under a good word.
- **Send:** named "Send"; in a new conversation, "Start conversation" (5.17, v3.7.0).
- **Limits:** 500 characters; counter appears at 400 (same behavior as 4.1.5).
- **Send:** tap Send on touch; on desktop, Enter sends and Shift+Enter adds a line. On mobile, Return adds a line. Sending is optimistic (the comment appears immediately in the "sending" variant).
- **Empty composer:** Send is `aria-disabled` with the label "Write something to send". This is the one sanctioned exception to 3.8's disabled rule, because an inactive send button is the universal messaging convention (Jakob's law) and needs no explanation.
- **Draft protection:** an unsent draft is kept per conversation for the session, and restored when you return.
- **Mention autocomplete:**
  - Typing `@` (or tapping the Mention button, which inserts `@`) opens a suggestion list above the composer showing members of **this group only** (under a good word: only people who can see it **and** whom you already know: your friends, people in your groups, and people who've commented there, so the list never reveals anyone's friends), excluding you, filtered by what's typed after `@` (first-name prefix match first, then contains), up to 6 rows of avatar plus name.
  - Arrow keys move, Enter or Tab inserts, Esc closes; tapping a row inserts. The list closes on a space after no match, or when the caret leaves the token.
  - An inserted mention becomes an atomic token (`@Priya` in `body-strong`): Backspace removes the whole token. It's stored by user id, so renamed people still resolve correctly.
  - Typing `@` followed by a name that isn't in the list stays plain text. You can't mention people outside the conversation's audience, and the list never reveals anyone outside it.
  - **Accessibility:** combobox pattern on the textarea (`aria-autocomplete="list"`, `aria-controls`, `aria-activedescendant`), with the result count announced politely ("3 people").
- **Don't:** add attachments, GIFs, or formatting in the MVP.

#### 4.2.12 Spoiler cover
- A comment marked as a spoiler shows a cover instead of its body: a `--surface-sunken` block, `--radius-control`, 1px dashed `--border-strong`, `EyeSlash` icon in `--text-muted`, and "Spoiler from Priya · Tap to reveal" in `caption`.
- The body is **not rendered** until revealed, so screen readers and search-in-page can't expose it (never a visual blur over real text). The cover is a `<button aria-expanded="false">`.
- Revealing lasts for the session. The author sees their own spoiler uncovered, labeled "Marked as spoiler".
- Anywhere a spoiler comment is previewed (activity, email, title detail preview), the text is replaced with "a spoiler comment".

#### 4.2.13 Activity item
- **Purpose:** one entry in the Activity list (5.17).
- **Anatomy:** actor avatar (40) · one sentence naming the person, the action, the title, and the group ("**Priya** mentioned you on **The Night Ferry** in College crew") · a one-line quote of the comment in `caption` (or "a spoiler comment") · relative time · 64×96 poster on the trailing edge. Unread items have a leading 8px `--action` dot plus the visually hidden word "Unread" and use `body-strong` for the sentence.
- The whole row is one link to the exact comment. Opening it marks it read.
- Types: mention, new comment in a conversation you're part of (including under your good words), a conversation started in one of your groups, someone joined your group (owners only), a friend request, and a friend request accepted.
- **Friend request** items aren't one link: the sentence ("**Mo** wants to be friends") sits beside **Accept** (secondary) and **Decline** (tertiary), each at least 44px. **Friend accepted** links to their person view.
- Level 0 rows with hairline `--border-subtle` dividers, like `row` rec cards. Unread rows also get an `--action-wash` background.

#### 4.2.14 Caught-up marker
- **Retired in v3.6.1** (Sydney): Home runs new cards straight into earlier ones, with no marker and no Put in a good word. Kept below for history.
- **Purpose:** tells you Home has ended, so it never feels endless (5.19).
- **Anatomy:** a centered row: hairline `--border-subtle` rules either side of `Check` (16px, `--text-muted`) and "You're all caught up" in `body-strong`. `--space-8` above and below. The 24 most recent earlier cards follow it, always; "Show earlier good words" (tertiary button) sits after them while there are more (v3.5.0).
- The text is an `<h2>`, so screen reader users can jump to where new ends. Loading earlier cards announces "24 earlier good words loaded" politely.
- When nothing is new, it sits at the top of Home with **Put in a good word** (primary) under it.

#### 4.2.15 Import roll-up line
- **Purpose:** one quiet line on Home for a friend's import, instead of a card per title (PRD F16.3).
- **Anatomy:** avatar (24), "**Luis** added 40 titles to their list" in `body`, relative time in `caption`. Level 0, between cards, with the same dividers. The whole row links to their person view.
- The number counts only good words the viewer can see.

#### 4.2.17 Want to watch toggle (v3.8.0)
- **Purpose:** save a title for later, privately (PRD F17).
- **Anatomy:** on a Home card (v3.9.0), a `round` button beside Recommend this: `secondary` with `Plus`, "Add to watch list"; once on, `primary` with `Check`, "On my watch list" (the one place cobalt marks a state, by Sydney's mockup). On the title page, an `outline` `lg` pill at full width under the vouch button: `BookmarkSimple` 20px and "Add to my want to watch", or "On your want to watch" with the icon filled once it's on.
- **Behavior:** toggles at once (optimistic), with a toast and Undo ("The Night Ferry is on your want to watch."); a failed write reverts with Retry (5.10). Hidden once you've vouched for the title.
- **Accessibility:** `aria-pressed`; the name carries the title ("Add to watch list, The Night Ferry" on a Home card; "Add to my want to watch, The Night Ferry" on the title page).

#### 4.2.18 Cast row (v3.12.0)
- **Purpose:** who's in a title, inside the title page's collapsed **Cast** section (PRD F16.12).
- **Anatomy:** up to 10 entries in billing order, in one row that scrolls sideways (scroll-snap), bleeding to the column's edges. Each entry is 88px wide: a 2:3 headshot with `--radius-poster` on `--surface-sunken`, then the name (`label`, medium, `--text`, 2 lines max) and the character (`caption`, `--text-muted`, 2 lines max). With no photo, or one that fails, the person's initials (`title-m`, `--text-muted`) sit centered on the fill: never a people tone, since these aren't people in the app.
- **Behavior:** names are text, not links. Images load lazily from TMDB's `w185` and `h632` sizes.
- **Accessibility:** the scrolling row is a focusable region named "Cast, in billing order" (so it scrolls from the keyboard), holding a list; each entry reads "Name, as Character" (the "as" is visually hidden). Headshots are decorative (`alt=""`): the name says who it is.

#### 4.2.19 Title facts (v3.12.0)
- **Purpose:** **Cultural context** and **Behind the scenes** on the title page, each in its own collapsed section, only when it has facts (PRD F16.12).
- **Anatomy:** a bulleted list of up to 3 facts (`body`, `--text`, markers `--text-muted`, 12px apart), then one credit line in `caption`, `--text-muted`: "From Wikipedia" · "Text adapted under CC BY-SA 4.0", both inline links with 44px targets that open in a new tab.
- **Voice:** context, never a pitch (PRD principle 1): no "you should watch", no scores, no exclamation marks.
- **Never:** an empty state. A section with nothing to show isn't there.

#### 4.2.20 Home search (v3.18.0)
- **Purpose:** on Home, find whether a friend has recommended a title, or find a friend (PRD F16.3, v1.16.0).
- **Anatomy:** a text field (4.1.4) with a hidden label ("Search your friends' recs"), the placeholder "Search a title or a friend", `MagnifyingGlass` leading, and a Clear button (`X`) trailing once there's text, inside a `role="search"` form. Results under the filter bar: **Friends** (`caption` semibold, `--text-muted`) with one row per friend (avatar 40, name in `body-strong`, `CaretRight`), each row a 44px+ link to their person view; then **Recommended by friends** and the matching titles as Home cards in the current view mode.
- **Behavior:** searches as you type, no submit and no spinner, since Home is already loaded. Escape clears. The filter bar's count reads "3 results" while searching.
- **Nothing from friends** (v3.19.0): the movie database's first 5 matches as rows (`row` poster, title in `body-strong` linking to the title page, meta, and "None of your friends have recommended this" or "In your Recs" in `caption` `--text-muted`), each with a `secondary` `sm` **Add** (`Plus`; named "Add The Night Ferry to My Recs"), under the heading "None of your friends have recommended “zz”" (`title-m`) and "Is it one of these? Add it to My Recs." Three row skeletons while it searches. Nothing there either: the empty state.
- **Never:** strangers, suggestions, recent searches, or a dropdown over the cards.

#### 4.2.21 Friends pill (v3.19.0)
- **Purpose:** the way into a friends sheet, on My Recs (yours, with the count) and a friend's profile (theirs, no count).
- **Anatomy:** a `--radius-pill` button, 44px tall, `--surface-raised` with a 1px `--border-strong` edge: up to 3 faces (avatar stack, 24), the label in `label` 600, and `CaretRight` 16px `--text-muted`. Hover `--surface-hover`, pressed `--surface-pressed`.
- **Never:** another person's friend count.


#### 4.2.16 Person row
- **Purpose:** one person on the Friends screen (5.20).
- **Anatomy:** avatar (40), name (`body-strong`), an optional `caption` line ("In College crew", "Wants to be friends", "Requested"), and trailing actions: **Accept** (secondary) and **Decline** (tertiary) for a request to you; **Cancel** (tertiary) for one you sent; **Add** (secondary) for someone from your groups; a `DotsThree` menu with **Remove friend** for a friend. Level 0 rows with hairline dividers, at least 56px tall.
- The name links to their person view.
- **Never:** another person's friend count, mutual-friend counts, or "people you may know" beyond your own groups. Your own count appears only on your My Recs (5.6, v3.11.0).

---

## 5. Patterns

Each pattern names the user problem, the solution, and the rules. Screens in the product spec compose these.

### 5.1 Navigation and information architecture

**MVP sitemap**
```
/                      marketing page (signed out) or redirect to Home (signed in)
/sign-in               sign in
/join/[code]           invite landing: a group, or a person's friend link
/home                  Home                  (Home tab)
/list/[groupId]        a group's list        (from the switcher)
/title/[type]/[id]     title detail
/title/[type]/[id]/conversation?group=[groupId]   a group's conversation about a title
/title/[type]/[id]/conversation?word=[goodWordId] the conversation under a good word
/activity              mentions, replies, and joins (Bell in the top bar)
/you                   your list, friends, groups, settings, help (My Recs tab)
/you/friends           your friend link, requests, and friends
/you/settings          your profile and a row per settings page (5.16)
/you/settings/[page]   profile, services, notifications, sharing, account
/add                   Add: search (5.4)
/add/[type]/[id]       your good word for one title
/groups/new            create a group
/groups/[id]           group details, members, invite
```
Add is a page (v3.10.0), reachable from anywhere, that returns you to where you were when you're done. Pages below a tab carry breadcrumbs (4.1.23).

**Rules**
- **Every meaningful state has a URL.** Filters, sort, and the selected group live in the query string, so Back undoes a filter change, links can be shared, and refresh keeps your place.
- **Back does what users expect.** It closes the top sheet first, then returns to the previous screen. Never trap the user or skip a step.
- **Scroll position is restored** when returning to a list from a detail screen.
- **Deep links always land somewhere useful.** A signed-out user following a deep link signs in and then lands exactly where the link pointed.
- **Maximum depth of two** from any tab (list → title → back). No nested navigation stacks.

### 5.2 Joining a group (first run for invitees)
Most people will meet Good Word through an invite link. This is the most important first impression.

1. **Invite landing (`/join/[code]`), signed out.** Shows: who invited you (avatar and first name), group name, member count, and one sentence about Good Word. The list's contents stay hidden until you join (privacy). Primary action: "Join College crew". Secondary: "What's Good Word?" (links to the marketing page).
2. **Sign in** (5.3). The invite context stays visible at the top ("Joining College crew") so the user never loses the thread.
3. **Land on the group's list**, not a tutorial. A one-time welcome banner: "You're in. Here's what College crew vouches for."
4. **First-good-word prompt** after the user has looked around (on first scroll end or after 20 seconds, whichever comes first), as a small inline card, not a modal: "What's something you'd tell these folks to watch?" with a button to Put in a good word.

**Rules**
- **One short tour, no taste quiz** (v3.11.0, Sydney's call, 2026-12-10; this replaces "no tutorial carousels"). Otherwise teach in context through empty states and the first-good-word prompt.
- **The tour** opens on Home once, by itself, for an account set up since it shipped, and from Settings' **Replay the tour** (`/home?tour=1`) for anyone. A sheet (4.1.13) titled "How Good Word works" with four cards, one idea each: **Add what you'd recommend** (`Plus`), **Put in a good word** (`ChatCircle`), **Bring your friends** (`UsersThree`), **Save it for later** (`BookmarkSimple`). Each card: "1 of 4" in `label` muted, the icon at 24px in a 56px `--action-wash` circle, the heading in `display-m`, one or two sentences in `body` muted, and step dots (8px, the current one 24px wide in `--action`). Footer: **Next tip** (`primary` `lg`) and **Skip the tour** (`ghost`); on the last card **Add a movie or show I recommend** (`primary` `lg`, opens Add) and **Look around first** (`ghost`). No pictures of the app, which go stale. Each card's heading takes focus. Skip, Close, Esc, a swipe down, or Add all end it, and it's recorded as seen.
- **Progressive disclosure:** name, notifications, and groups beyond this one are never asked for before they're needed.
- **Invalid or expired link:** a friendly error state ("This invite link has expired. Ask Priya for a new one.") with a way to learn about Good Word.
- **Already a member:** skip straight to the list with a toast ("You're already in College crew").

### 5.3 Signing in
- **Passwordless:** email magic link, plus "Continue with Google". No passwords, no puzzles, no memory tests (meets WCAG 3.3.8 Accessible Authentication).
- **Email step:** one field (`type="email"`, `autocomplete="email"`), one button "Email me a sign-in link". Validate format on submit.
- **Check-your-email step:** shows the address the link went to, a "Use a different email" link, and "Resend link" that becomes available after 30 seconds with a visible countdown. States that the link works for 15 minutes.
- **Link opened on a different device or browser:** sign the user in there and continue, rather than erroring.
- **Expired or used link:** a banner explaining it plus a one-tap resend, prefilled with the email.
- **Session length:** stay signed in for 90 days on a device. Signing out is in My Recs › Settings.
- **Name:** asked once, after the first sign-in, as a single field: "What should friends call you?" Prefilled from Google when available. It's the name shown on every good word.

### 5.4 Putting in a good word (the core flow)
Target: median under 10 seconds from tapping Add to seeing the confirmation.

1. **Tap Add** (tab bar, rail, `n` on desktop, or the vouch button on any title). The Add page (`/add`, v3.10.0) opens: breadcrumbs (My Recs › Add), the title "Add a movie or show I recommend" in `title-l`, and search with the keyboard up, recent searches, and Add recs under it.
2. **Pick a result.** Annotations prevent duplicates (4.2.4). The title's own page opens (`/add/[type]/[id]`); Back returns to the search.
3. **Confirm:** poster-first: the poster (128px wide) beside the title and year; the note field (optional, placeholder "ep 3 is where it gets you"); **Who sees it**, the audience as checkboxes in place, **Friends** on and groups off (4.2.6); and the primary `lg` button **Add to My Recs**, with **Cancel** (`ghost`) beside it. Nothing else: no type, runtime, or genres (v3.5.0). The button sits in the flow under the fields, so it stays reachable with the keyboard open.
4. **Tap the button.** You're back where you opened Add, the card appears at the top of My Recs with the insert animation, and a toast names the audience: "Your friends and College crew can see this." with Undo.

**Rules**
- The note is skippable with zero extra taps. The primary button is reachable one-handed with the keyboard open.
- **Already vouched:** the page for a title you vouched for shows your note and audience to edit, with "Your good word is already in" above them and **Save changes**. Edit note and Change who sees it open the same page.
- **A friend already vouched:** your good word joins theirs on the same card. One card per title per group, with a growing vouched-by row. Never a duplicate card.
- **Draft protection:** leaving the page with a typed note asks nothing; the note is kept, and reopening the same title restores it for the session.
- **Native sheets:** on the web, Add is a page. Revisit a native sheet once Good Word is an app (16).
- **Offline:** the good word is queued, shown with a "Sending when you're back online" caption, and sent automatically (5.12).
- **Editing later:** Edit note and Change who sees it from the vouch menu, both on the Add page. Edits are silent (no "edited" label) because the stakes are low.

### 5.5 Search
- Search is scoped to titles in TMDB, not to people or groups, in the MVP.
- Recent searches appear when the field is empty and are stored per device.
- Queries of 2+ characters search as you type (250ms debounce). Pressing Enter selects the highlighted result.
- Every no-results message suggests a concrete next step.

### 5.6 Browsing and filtering the list
- **Default sort:** newest good word first. Alternative: "Most vouched". Home has no sort: it's always newest first (5.19).
- **My Recs** (v3.8.0, v3.10.0, v3.11.0) leads with you: your cover photo (3:1, `--radius-card`, 4:1 from 768px), or without one the same band in `--surface-sunken` with a `secondary` `sm` **Add a cover photo** (`Camera`) in its top-start corner, which opens Settings › Profile at the cover; then your avatar (80, your photo when you have one, overlapping the cover's bottom edge by half with a 4px `--surface` ring) and name (`title-m`), centered, then your friend count as a **friends pill** (4.2.21, v3.19.0: up to 3 friends' faces, "4 friends" or "No friends yet", `CaretRight`) which opens the **friends sheet**: a `Sheet` titled Friends with the count, a search field once there are more than 8, and a row per friend (avatar 40, name, `CaretRight`, at least 56px, a link to their Recs), then a `secondary` **Add friends** to the Friends screen; with none, the empty state "No friends yet" with a primary **Add friends**; a name search with no match says "No friends named “zz”". The count is only ever yours. Then a More menu (`DotsThree`) at the top right (on a `--surface-raised` circle when it sits on the cover): **Edit profile** (Settings › Profile, 5.16), Friends, Add recs, Settings, Help. No text sits on the picture, so any picture is legible: the name is below it, the avatar sits on its edge with a `--surface` ring, and More sits on a raised circle. A person's Recs (5.6, F8) show their cover, or the plain band, above their name; on a friend's profile, a friends pill reading "Jonah's friends" (faces, no count) opens the friends sheet titled "Jonah's friends" with your mutual friends (captioned "Your friend") and their friends who allow friends of friends, without Add friends (v3.19.0, PRD F16.13). A friend of a friend's profile reads "Friend of a friend" under the name. Then a segmented control (4.1.8, up to 360px wide, v3.19.0) showing **My Recs** and **Want to watch**, one selected (the page's `h1` names the selected list for screen readers), and under it a subhead (`body`, `--text-muted`): "Movies and shows I'd tell my friends to watch." under My Recs, "Movies and shows I've saved for later." under Want to watch (v3.11.0); then the controls and the poster grid (4.2.2). My Recs' posters carry **More** on their top corner (v3.11.0). Want to watch's posters each have a `ghost` `sm` **Recommend this** under them, which opens Add, and a muted Remove icon button at the row's end (v3.11.0). Empty, My Recs offers **Add a movie or show I recommend**; Want to watch says "Your couch is wide open" with a link to Home.
- **Controls** stick under the top bar (v3.8.0, quiet on purpose; v3.9.0; cleaned up in v3.10.0): one row of chips that scrolls sideways on phones: **Filters** (the chip button with its icon, name, and count, 4.1.9; a sheet on phones and a dialog on wider screens); then everything picked in the sheet that the row wouldn't otherwise show (other services, people, genres, length, groups on My Recs, hiding your own) as selected filter chips, so what's on is always in view (a person reads "From Jonah"); then the most used filters: Movies, Shows, On my services (if you've picked services), and the three most common services. Sort sits apart at the end, a `ghost` `sm` menu button ("Newest" or "Most vouched"). With filters on, one line under the row: the result count in `caption` and **Clear all** (`ghost` `sm`). 12px above and below the row; nothing else in the bar. The sheet holds every filter grouped under `label-caps` headings, in the order people decide (v3.9.0): **Movies or shows**; **Where to watch** (On my services, then every service, one per family: "Netflix" covers its ad plan, "HBO Max" its Amazon channel); **Recommended by** (the people on the list other than you, with counts; shown with two or more); **Genres** (one name per kind of story across movies and shows: "Sci-fi", not "Science Fiction" and "Sci-Fi & Fantasy"); **Length** (Under 30 minutes, Under 2 hours, One season, with the hint "Shows go by episode length."); **Shared in** (groups, My Recs); and **Your Recs** ("Hide ones I've recommended", on lists where you've recommended something). Every chip toggles: tap the picked one again to turn it off, so there's no "All" or "Any" chip. Its footer holds **Clear all** (`ghost`, with filters on) and **Show 12 good words** (`primary` `lg`). Filters apply the moment they're tapped. The same bar on Home, a group list, My Recs, and Want to watch; Home and Want to watch have no sort. A hairline appears under the controls once the list scrolls beneath them; on Home it always shows, since cards start right under it.
- **Active filters are always visible**, in the row, with "Clear all" and a result count ("12 good words").
- **Filters combine** with AND across types (Movies + Netflix) and OR within a type (Netflix OR Hulu), and the UI says so implicitly by grouping chips by type.
- **Empty result:** "Nobody's vouched for a Netflix movie yet." with Clear filters, plus the robot-guess offer where it applies (5.15).
- **Pagination:** infinite scroll with a visible "Load more" fallback button and a footer ("That's the whole list") so users know when they've reached the end. Screen readers get the result count and the load-more button.

### 5.7 Title detail
- Order of content, most to least important (PRD F16.4, v3.6.0, from Sydney's UI handoff). The poster spans the screen; everything after it is in one column up to 480px wide, centered:
  1. **Poster:** `hero` (4.2.1), the full width of the screen at every size, outside the 480px column. **Back** floats on its top-left corner, 12px in: a 44px circle on `--surface` with `CaretLeft`. It returns to wherever you came from, or to Home. Below 1024px the page has no app header (4.2.8); the tab bar stays.
  2. **Title** (`title-l`, stepping down for long names), 20px under the poster, with 16px side padding from here down.
  3. **Count:** "3 people you know recommend this" (`caption`, `--text-muted`, `BookmarksSimple` 16px). Only good words the viewer can see, not their own; hidden at 0 (5.14).
  4. **Vouch button** (`block`, 4.2.3): the page's one primary action. Under it, until you've vouched, the Want to watch toggle (4.2.17) as an `outline` pill (v3.8.0).
  5. **Overview** (`body`), clamped to 3 lines with **More**, and **Less** once open (a disclosure button that changes the text in place).
  6. After a hairline divider, two parts with 40px between them (v3.11.0, replacing From your friends):
     - **Good words** (`label-caps`, `--text-muted`): a `--surface-sunken` panel (`--radius-card`, 12px in, 16px from 768px) holding up to two cards, each `--surface-raised`, `--radius-card`, `--shadow-sm`, 16px in. Every card has a header row (avatar or avatar stack at 32, the heading in `body-strong`, the relative time), then the `row` poster beside the title (`label` 600) and the note on one line in curly quotes (`body`; "No note" in `--text-muted`), then the way into its conversation (`standalone` text link with `ChatCircle`, "Open your conversation" or "Open Mo's conversation", with " · 3 comments" in `--text-muted`; with no comments yet it opens with the composer focused). Only a saved good word shared with friends has one.
       - **Card A, "You recommended this":** your good word, your sharing chips, your conversation.
       - **Card B, "Mo also recommended this"** ("Mo recommended this" when you haven't): the newest friend's good word. With more, "Mo and 2 others also recommended this", an avatar stack, and **Show 2 more** (`aria-expanded`), which lists the rest under a hairline: avatar, name (a link to their person view), time, the note to 2 lines, and their conversation link. **Show fewer** closes it.
       - Only yours: Card A, then "None of your friends have recommended this yet." Neither: "Nobody you know has vouched for this yet." in the panel.
     - **Conversations** (`label-caps`, `--text-muted`), only when one has comments: one 72px row per conversation, a link to it: an avatar stack (32) of the good word's author and the latest commenters, their names (`body-strong`, "You" for you), the latest comment on one line (`caption`, `--text-muted`, "Mo: …", or "a spoiler comment" in italic), its relative time, and the 6px `--action` dot when you haven't seen it all. Its accessible name ends with whose good word it's under.
  7. **Group conversations** (groups flag on only, 5.17).
  8. **More about this title.**
- **More about this title** is a stack of collapsible sections, collapsed by default: **Where to watch** (`MonitorPlay`), **Cast** (`UsersFour`, the cast row, 4.2.18), **Cultural context** (`Lightbulb`) and **Behind the scenes** (`FilmSlate`) (title facts, 4.2.19; each only when it has facts), and **Details** (`Info`: type, year, runtime or seasons, genres, and original title as a description list). Each is a heading holding a disclosure button (`aria-expanded`, `aria-controls`): a 60px row with the section's icon, its name in `body-strong`, an optional summary right-aligned on one line (`caption`, `--text-muted`; Details shows the meta line, "Film · 2023 · 1h 52m"; hidden from the button's accessible name, since the panel holds the same facts), and `CaretDown` (`CaretUp` when open; the icon swaps, nothing rotates), with hairline dividers between rows. Each opens and closes on its own. The content stays in the DOM, hidden until opened, so Where to watch still streams in. Opening `#where-to-watch` from a link opens that section.
- Nothing on the page hints at good words or conversations the viewer can't see: no counts, no "more from people you don't know" (5.14).
- **Where to watch** comes from TMDB's watch provider data for the user's region, showing provider names and logos grouped by Stream / Rent / Buy. **Major services first** (v3.16.0): each group lists only the big services by their plain names (Netflix, Hulu, Disney+, Max, Prime Video, Apple TV+, Peacock, Paramount+, and for Rent and Buy Apple TV, Amazon Video, Google Play Movies, YouTube, Fandango at Home); everything else (smaller services, ad tiers, and channels like "Max Amazon Channel") waits behind **See more streaming services**, a disclosure (`details` and `summary`, 44px, `label` 600 `--action-text`, `CaretDown`) under the groups that opens the rest in the same Stream / Rent / Buy groups. When no major service carries the title, everything shows with no disclosure. **JustWatch attribution is required** alongside this data, per TMDB's terms. If nothing is available: "Not streaming in your region right now." Each provider links to TMDB's watch page for the title and opens in a new tab, since the user is mid-choice (4.1.3). It loads after the rest of the screen, with its own skeleton and its own error state with Retry (5.12, partial).
- The overview is collapsed to 3 lines with "More" when longer, and "Less" folds it again.

### 5.8 Groups
- **Create:** one field ("Name your group", with examples like "College crew") and a Create button. Then land directly on the invite card. Nothing else is asked.
- **Roles (MVP):** the creator is the owner and can rename the group, remove members, reset the invite link, and delete the group. Everyone else is a member and can invite and leave.
- **Leave group:** dialog ("Leave College crew? Your good words will leave this list too. You can rejoin with an invite.") with Cancel and a danger "Leave group".
- **Remove member (owner):** dialog naming the person and the consequence.
- **Delete group (owner):** dialog stating it can't be undone and how many good words and members are affected. The danger button repeats the specific action: "Delete College crew".
- **Reset invite link:** the old link stops working immediately; the confirm dialog says so.

### 5.9 Forms and validation
- Ask for as little as possible. Every field must justify its existence.
- One column. Labels above fields. Optional fields marked "(optional)"; required ones are unmarked, because most are required.
- Validate on blur and on submit, never on the first keystroke. Remove errors as soon as they're fixed.
- **On submit with errors:** move focus to the first invalid field. Forms with 3+ fields also show an error summary at the top linking to each error.
- Never clear what the user typed. Never ask for the same information twice in a session (WCAG 3.3.7 Redundant Entry).
- The submit button stays enabled and explains what's missing when pressed (3.8).

### 5.10 Feedback and system status

**Response time rules** (based on Nielsen's response-time limits)
| Response time | What the user sees |
|---|---|
| Under 100ms | Nothing extra; it just happens. Use optimistic updates for all writes |
| 100ms to 1s | Nothing for the first 300ms, then a loading state on the triggering control |
| 1 to 10s | Skeleton for content regions; the rest of the UI stays usable |
| Over 10s | Determinate progress, an estimate, and the option to leave and be notified (future imports only) |

**Choosing the feedback channel**
| Situation | Channel |
|---|---|
| A field is invalid | Inline, next to the field |
| The user completed an action | Toast, with Undo if reversible |
| A background action failed | Toast with Retry; the optimistic change reverts |
| An ongoing condition (offline, expired link) | Banner |
| A region can't show content | Empty state or error state in that region |
| An irreversible decision | Dialog |
| A milestone | Milestone moment (4.1.20), once |

Never use a dialog for success. Never use a toast for something the user must act on to continue.

### 5.11 Destructive actions
- **Prefer Undo over confirmation.** Confirmation dialogs train people to click "Yes" without reading; Undo lets them act fast and recover.
- **Reversible** (take back a good word, remove a filter, edit a note): act immediately, show a toast with Undo for 8 seconds.
- **Irreversible or affecting others** (delete group, remove member, leave group, reset invite link, delete account): a dialog that names the object and the consequence, with the danger button repeating the action ("Delete College crew").
- **Taking back a good word with comments under it** (v3.11.0) affects others, since its conversation goes too: "Take The Night Ferry off My Recs?", "The conversation under your good word goes with it, including 3 comments from you and your friends.", with **Keep it** and a danger **Take it off**. Undo still follows in the toast. With no comments it stays immediate.
- Destructive actions are never the default focused button, never cobalt, and never placed where a thumb rests.

### 5.12 Screen states
**Every screen must design and build all of these.** A screen spec without them is incomplete.

| State | Definition | Rule |
|---|---|---|
| **Ideal** | Full of real content | The design most people imagine |
| **Empty (first use)** | No content yet because the user or group is new | Explain the value and give one action |
| **Empty (no results)** | Filters or search exclude everything | Say what was excluded and how to clear it |
| **Loading** | Waiting on data | Skeletons that match the ideal layout (4.1.17) |
| **Partial** | Some content, or one region failed | Show what loaded; isolate the failure to its region |
| **Error** | Nothing could load | Plain-language error state with Retry (4.1.19) |
| **Offline** | No connection | Banner; show cached content; queue writes; disable nothing silently |

**Offline specifics:** reads show the last cached list with a caption ("Last updated 2h ago"). Writes (good words, note edits, comments) queue locally and send on reconnect, with the item captioned "Sending when you're back online". Actions that can't work offline (inviting, joining) explain why when tapped.

### 5.13 Notifications and email
Nudges are a core part of the strategy, so they have to feel like a friend, not a marketer.
- **Every notification names a person or a title.** "Priya put in a good word for The Night Ferry", never "You have new activity".
- **Every notification deep-links** to exactly what it mentions.
- **Weekly digest email** is on by default and can be turned off in one tap from the email itself (one-click unsubscribe) and in Settings. It lists the week's good words per group with posters (with alt text), names, and notes, and works in plain text and in dark-mode email clients.
- **Frequency caps:** at most one digest per week and at most one nudge per day across all channels. Quiet hours from 9pm to 9am in the user's timezone.
- **Push permission (when the app supports it)** is requested only after a value moment (for example, the first time a friend's good word lands in your group), with an in-app pre-prompt explaining what you'll get. Never on first launch, and never again for 30 days if dismissed.
- **Mentions are direct and timely.** A mention appears in Activity immediately and sends an email batched over 15 minutes (so an edit or a burst of mentions becomes one email). Mention emails respect quiet hours but are **exempt from the one-nudge-per-day cap**, because someone asked for you personally. On by default.
- **New comments in conversations you're part of** (you commented, or you vouched for that title in that group) appear in Activity. They don't email individually; the weekly digest summarizes them ("12 new comments on 3 titles").
- **Never notify people about their own actions**, and never for a comment that was deleted before the notification went out (retract the Activity item too).
- **Per-type controls** in Settings: digest, mentions, conversation activity, group joins, and reminders, each independently on or off, per channel.
- **Record the source** of each good word (organic, digest, nudge) so the team can tell whether people log on their own (12.4).

### 5.14 Privacy and trust
- **Nothing is public unless you turn on a share link.** No public profiles, no discoverable groups, no search engine indexing of app routes (`noindex`). The one exception is Share my list (PRD F9): off by default, turned on only by you, revocable at any time, `noindex`, and showing only your own good words and notes, never your groups, other people, or their notes.
- **Audience is shown before sharing,** always, via the visibility line (4.2.6).
- **No read receipts or "who viewed"** of any kind.
- **Membership is visible to members:** anyone in a group can see who else is in it.
- **Friends are mutual and uncounted.** Your friends are listed in full only on your own Friends screen. Nobody sees anyone's friend count, and there's no people search beyond your own friends on Home (4.2.20). A friend's profile lists only your mutual friends and their friends who allow friends of friends (v3.19.0, PRD F16.13); those people opted in, and everyone else stays off the list. People who comment under a friend's good word are visible to everyone who can see that good word, and the composer says so (4.2.6).
- **A conversation is exactly as visible as what it sits under.** A group conversation is visible only to that group's members; a conversation under a good word is visible to everyone who can see that good word. No group ever sees another group's conversation or even whether one exists, and nothing hints at good words or conversations you can't see.
- **Nothing gets more visible without its author.** Existing good words aren't shared with friends until their author chooses to (PRD F16.10).
- **Account controls** in Settings: download my data, delete my account (irreversible dialog, 5.11). Deleting an account removes that person's good words from every list.
- Plain-language privacy summary in About, above the legal text.

### 5.15 Robot guess (opt-in, if and when built)
- Offered **only** when a request or filter has no human results, as a secondary action below the empty state: "Want a robot's guess?"
- Results render as robot guess cards (4.2.9) in their own labeled section, never inside a list.
- A robot guess never appears unrequested, never sends a notification, and is never counted as a good word.

### 5.16 Help and settings
- **Consistent help location:** Help lives in My Recs' More menu and in the desktop rail footer, in the same place on every screen (WCAG 3.2.6). It includes a short FAQ, keyboard shortcuts, and a way to contact Sydney.
- **Contextual help** appears in empty states and helper text at the moment of need, never as a tour.
- **Settings** (v3.10.0) is an index, like a phone's: breadcrumbs, the `title-l` title, the **Profile** row (your avatar, name, and "Photo, cover photo, and name"), then settings rows (4.1.24) in groups: **Preferences** (Streaming services, Notifications), **Privacy** (Share my Recs), **Account** (Account, Help); then **Sign out** (`secondary`, full width on phones) on its own. Each row says what's set, so a glance answers most questions, and opens a page that does one job: **Profile** (photo, cover photo, name), **Streaming services** (region, then your services), **Notifications**, **Share my Recs**, and **Account** (your email address, Download my data, Delete account). Settings take effect immediately (switches and checkboxes; the name has **Save name**) and confirm with a toast only when the effect isn't visible. Resetting a share link asks first, like resetting an invite link.
- **Photos:** Profile shows your cover and avatar as My Recs does, with **Choose photo** or **Change photo** and **Remove** under each. Picking a picture opens the crop in a sheet: a circle for your photo, 3:1 for the cover; drag and zoom, then **Use this photo** (`primary` `lg`) or **Pick another** (`ghost`).

### 5.17 Conversations, mentions, and activity
**User problem:** people want to talk about what they're watching with the friends who recommended it ("wait until ep 6", "@Tess you'd love the ending"), without moving to the group chat and losing the thread.

**Where conversations live**
- A conversation sits **under one good word** (visible to everyone who can see it, PRD F16.5) or belongs to **one title in one group**. Group conversations work as below; conversations under a good word work the same way except where noted. Any title can have a group conversation, whether or not it's on that group's list. The first comment gives every other member an Activity item ("**Tess** started a conversation about **The Night Ferry** in College crew"), so a conversation is discoverable even when the title isn't on the list.
- **Entry points:** the conversation preview on title detail, the comment count on list cards, the conversation row and Comment action on Home cards, Activity items, and mention emails.
- **Under a good word on title detail,** each good word's conversation is collapsed to its count and latest comment, and opens in place to its 3 most recent comments, "See all 12 comments", and "Add a comment", which opens the full conversation (`?word=`). Its compact header reads "Jonah's good word" instead of a group name.
- **On title detail**, the conversation preview shows the group's name, the 3 most recent comments, "See all 12 comments", and a tappable "Add a comment" field that opens the full conversation with the composer focused. If you're in several groups, a group chip row above the preview lists all of them and switches between their conversations (`?group=`). The default is the group you arrived from (`?group=`), then the one with the most recent comment, then one whose list the title is on, then your most recently joined group.
- **The full conversation** (`/title/[type]/[id]/conversation?group=`) is its own screen (v3.7.0): a header with Back, an avatar stack (32) of who's talking other than you (the good word's author, then everyone who's commented), the place as the heading (the group's name with its dot, or "Jonah's good word"), and their names beneath; then, below 1024px, a title bar (row poster, title, meta, `CaretRight`) that opens the title page; the comment list; and the composer pinned to the bottom (4.2.11).
- **A new conversation** (no comments yet) shows, in place of the list: "New conversation" (`label-caps`, `--text-muted`), an **About The Night Ferry** link with the row poster, where it lives ("Under Jonah's good word" with Jonah's avatar, "Under your good word", or the group's dot and name), "No one's said anything about this yet. Start the conversation.", and **Write the first comment** (`secondary`), which focuses the composer. The composer's visibility line says who will see it, and its send reads **Start conversation**. Who can read it doesn't change: everyone who can see the good word, or the group (PRD F16.5). Below 1024px it hides the tab bar, like a messaging screen, and Back leaves it. On desktop it's a panel beside the title detail rather than a separate page.

**How the list behaves** (standard messaging patterns)
- **Chronological, oldest at the top, newest at the bottom.** Flat, with no nested replies; people reply by mentioning.
- **Opening a conversation** scrolls to the first unseen comment below a "New" divider, or to the bottom if everything's been seen. Older comments load in pages of 30 when scrolling up, with scroll position preserved.
- **Live updates:** while the conversation is open, new comments from others appear at the bottom. If you're scrolled up reading, they don't move your view; a pill appears ("2 new comments") that jumps to them. Screen readers get a polite "New comment from Priya", throttled to one announcement per 10 seconds.
- **Your own comment** appears immediately (optimistic) and the view scrolls to it.

**Mentions**
- Only members of the conversation's group can be mentioned; under a good word, only people who can see it and whom you already know (4.2.11). A mention notifies the person (5.13) and links straight to that comment, highlighted for 2 seconds on arrival (no motion under reduced motion).
- Editing a comment to add a mention notifies the newly mentioned person; editing never re-notifies people already mentioned. Deleting a comment retracts its unread Activity items.

**Spoilers**
- The composer's Spoiler toggle covers the comment for everyone else (4.2.12). Suggest it (never force it) with a one-time hint the first time someone comments on a series: "Talking about a specific episode? Mark it as a spoiler."

**Activity** (`/activity`, the `Bell` in the top bar)
- A reverse-chronological list of activity items (4.2.13), grouped by Today, This week, and Earlier. The bell shows the unread count (max "99+").
- Opening Activity doesn't mark everything read; opening an item does. A "Mark all as read" action sits at the top when there are unread items.
- Items older than 90 days are removed.
- **Empty state:** "Nothing yet. When friends mention you, reply, or ask to be friends, it'll show up here."

**States** (5.12)
| State | Conversation | Activity |
|---|---|---|
| Empty | A new conversation: what it's about, where it lives, "No one's said anything about this yet. Start the conversation.", and **Write the first comment**, which focuses the composer (v3.7.0) | See above |
| Loading | 4 skeleton comments | 5 skeleton rows |
| Error | Error state with Retry; the composer and any draft stay usable | Error state with Retry |
| Offline | Cached comments; new comments queue as "Sending when you're back online" | Cached items with the offline banner |

**Moderation (small private groups)**
- Authors can edit and delete their comments; group owners can delete any comment in their group. Who can delete comments under a good word besides their authors is PRD open question 16. Removing a member leaves their past comments visible, attributed to them, but they can no longer read or post. The same goes for people who leave (decided 2026-09-29). Reporting is out of scope for the MVP.

### 5.18 Adding recs in bulk
How someone turns a list they already have into recs (PRD F15). One decision per card; nothing lands until it's confirmed.

- **Input screen:** page title "Add recs" (`title-l`). A `Textarea` with a visible label and helper text (the dictation tip, per platform), never placeholder-only. Below it, **Add screenshots** (secondary) opens the native picker; thumbnails show in a row of up to 5, each with a Remove icon button. On desktop the textarea's card is also a drop zone, and paste takes images. The visibility line sits above the one primary button, **Find my titles**, which is disabled until there's input.
- **Finding:** the input stays on screen, dimmed and read-only, under a live region reading "Found 14 so far" with a `Spinner` and a secondary **Cancel**.
- **Review deck:** a progress line ("3 of 14") and **Back** (tertiary, `ArrowLeft`) at the top. The card shows the poster (342w), title (`title-m`), and meta line ("Series · 2024"), then the note field when opened or prefilled. Low-confidence cards and Edit show **alternatives**: up to 3 rows (poster, title, meta) as radio choices, plus **Search instead**. On phones the alternatives replace the note area; at 1024px and up they sit in a column beside the card.
- **Action bar:** fixed to the bottom on phones (above the safe area, and above the keyboard when it's open), inline under the card on desktop. **Skip** (secondary), **Edit** (secondary), **Add** (primary), each at least 44px tall with 12px between. On desktop each shows its shortcut as a `kbd` hint (A, E, S; ← for Back). **Add all remaining (N)** is a tertiary button above the bar when there are high-confidence cards left.
- **Swipe:** dragging the card right adds and left skips once it passes 96px; it follows the finger and springs back otherwise. Reduced motion: no follow, the action still happens. Buttons always do the same thing (2.5.7).
- **Toasts:** "Added" and "Skipped", each with Undo, timed per 4.1.15.
- **Done:** `title-l` "Your recs are in", a summary line, then **View My Recs** (primary) and **Add more** (secondary).
- **Resume:** My Recs shows a `Banner` ("You have 6 recs left to review" · **Finish**) while an import has unreviewed cards.

### 5.19 Home
**User problem:** opening the app, people want to know what their friends are watching, without a stream they can scroll forever (PRD F16.3).

- **Layout:** Home's bar (the switcher, 4.2.5, groups flag on only), the filter bar (5.6, without sort) right under the header with no gap above it (v3.10.0), then `home` rec cards (4.2.2) newest first in one column, at most `--width-reading` wide and centered on larger screens. Import roll-up lines (4.2.15) sit between cards at their time.
- **New, then earlier:** cards new since your last visit come first, each with the New badge; then, with no marker between them (v3.6.1), the 24 most recent earlier cards, always, so Home never looks empty when friends have vouched before; then "Show earlier good words", which adds 24 more and stays at the end until there are no more ("That's everything from your friends"). No infinite scroll on Home.
- **Order never changes under you.** New good words that arrive while you're on Home wait behind the live pill ("2 new good words", F5.6). Comments never move a card; they light the card's dot.
- **Filters** narrow the cards and keep the marker between new and older.
- **Search** (4.2.20, v3.18.0) sits between the milestone and the filter bar. While it has text, Home shows matching friends, then matching titles all at once (no new and earlier split, no roll-up lines, no end line).
- **Primary action:** the Add tab. On Home, **Put in a good word** is primary only in the empty and nothing-new states; otherwise Home has no primary button of its own, so cobalt stays meaningful.
- **States** (5.12): per PRD F16.3. Loading shows 4 `home` card skeletons; offline keeps loaded cards under the banner; errors use 4.1.19 with Retry.
- **Scroll position** is restored when returning from title detail.

### 5.20 Friends
**User problem:** people want their friends' good words without anyone becoming a follower, and without being pushed to add strangers (PRD F16.1).

- **Friends screen** (`/you/friends`, from My Recs): title "Friends" (`title-l`), then the friend link invite card (4.2.7), then sections with `heading` labels, each hidden when empty: "Asked to be friends" (requests to you), "People from your groups", "Your friends", and "Requested" (ones you sent). Rows are person rows (4.2.16). Share is the screen's one primary action.
- **Friend link landing** (`/join/[code]`, friend kind): the inviter's avatar (56, as on a group invite) and "Priya wants to be friends on Good Word", one sentence ("Friends see the shows and movies each other vouch for."), and **Add Priya as a friend** (primary). Signed out, it carries the context through sign-in like a group invite (5.2), and lands on Home afterward. Never shows their good words before accepting.
- **After joining a group,** a dismissible inline card on the group's list: "Add the people here you're not friends with yet." with each person's Add, and **Not now**. Shown once per group.
- **Decline** is silent and immediate, with no dialog: the row leaves the screen, and the requester's "Requested" row quietly returns to **Add**, as on Instagram. No toast tells the requester anything.
- **Remove friend:** confirm dialog (5.11): "Remove Jonah as a friend? You'll stop seeing each other's good words, unless you share a group." with Cancel and a danger "Remove friend". Not notified.
- **"Share your Recs with friends?"** (once, after the flip, PRD F16.10): a sheet listing your friends (avatars and names), with **Share all** (primary), **Choose**, and **Not now**. **Choose** turns the same sheet into a checklist of your good words not shared with friends yet (poster, title, meta), all unchecked, with **Share** (primary, "Share 3") and **Back** (Sydney's call: no select mode on My Recs). Sharing shows a toast ("Your friends can see 12 of your good words."). It doesn't return once answered.

---

## 6. Content design

### 6.1 Voice
Good Word sounds like **a friend with great taste**: considered, confident, and warm, never trying too hard. Our copy frames; friends' notes and comments carry the emotion. (See `BRAND.md` 3.)

| We are | We are not |
|---|---|
| Warm | Gushing |
| Specific | Vague |
| Dry, occasionally | Jokey, or funny in serious moments |
| Confident | Loud |
| Understated | Cold or corporate |

### 6.2 Tone by situation
Voice stays constant; tone adapts to the user's state.

| Situation | Tone | Example |
|---|---|---|
| Success | Warm, brief | "On your list. Priya and Jonah will see it." |
| Empty, first use | Inviting | "No recs yet. What's something you'd tell a friend to watch?" |
| Error | Calm, plain, no jokes | "That didn't save. Check your connection and try again." |
| Destructive | Clear, serious, specific | "Delete College crew? This removes 42 good words for 6 people and can't be undone." |
| Waiting | Reassuring | "Sending when you're back online." |
| Milestone | Quietly pleased, once | "Your first good word." then "Your friends will see it on their lists." |

### 6.3 Writing rules
- **Front-load.** The most important words come first. People scan the first two words.
- **Buttons are verb + object** and match what happens: "Put in a good word", "Leave group", "Copy link".
- **Use the user's language** from the glossary (1.4). Never internal terms.
- **Address the user as "you".** The product is "we" only in legal and help text.
- **Name people.** "Priya vouched for this" beats "1 friend vouched for this".
- **Sentence case, contractions, no exclamation marks** anywhere in our copy. Friends' own notes and comments can say whatever they like.
- **Never:** "Oops!", "Whoops", fake urgency, guilt ("You haven't added anything in a while…"), or marketing words (revolutionize, seamless, unlock, elevate, empower, supercharge, curated).
- **Plain language:** aim for about a 6th to 8th grade reading level in UI copy.

### 6.4 Formatting
- **Dates:** relative for the past week ("just now", "5m ago", "2h ago", "yesterday", "3d ago"), then absolute ("Sep 12", adding the year if it's not this year). Full date and time in the accessible name and a `<time datetime>` element.
- **Name lists:** "Priya", "Priya and Jonah", "Priya, Jonah, and Tess", "Priya, Jonah, and 3 others". Use `Intl.ListFormat` and `Intl.PluralRules`, never string concatenation.
- **Counts:** numerals always ("3 friends"), thousands separators via `Intl.NumberFormat`, badges cap at "99+".
- **Titles** of shows and movies are shown as TMDB provides them, never in quotes or italics in UI.
- **Meta lines:** "Series · 2024", "Film · 2023 · 1h 52m". Middle dot with spaces.

### 6.5 Error message formula
**What happened + why (if useful) + what to do.** No blame, no codes in the main text.

| Bad | Good |
|---|---|
| "Error 500" | "Good Word is having a moment. Try again in a minute." |
| "Invalid input" | "That email looks incomplete. Check for a missing @ or dot." |
| "Link invalid" | "This sign-in link has expired. We can send a new one." |
| "Failed to save" | "That didn't save. Check your connection and try again." |

Technical details, when useful for support, go in a collapsed "Details" line.

### 6.6 Microcopy library
| Where | Copy |
|---|---|
| Primary log action | Put in a good word |
| Vouched state | Your good word |
| Take it back | Take it back |
| Undo toast after taking back | Taken back. **Undo** |
| Log success, nobody else yet | On your list. Invite friends to share it. **Invite** |
| Log success, nobody picked | On your list. Only you can see it for now. |
| Visibility line, nobody picked | Only you, for now |
| Visibility line, friends with none yet | Visible to your friends, once you add some |
| Log offline | You're offline. Good words need a connection, so try again when you're back. |
| Log rate limit | That's a lot of good words for one hour. Try again in a little while. |
| Note label | Anything to add? (optional) |
| Note placeholder | ep 3 is where it gets you |
| Visibility line | Visible to your friends and College crew |
| Visibility line, groups only | Visible to College crew · 6 people |
| Log success | Your friends and College crew can see this. **Undo** |
| Composer audience, group | College crew will see this |
| Composer audience, under a good word | Everyone who can see Jonah's good word will see this |
| Composer audience, under your good word | Everyone who can see your good word will see this |
| Composer placeholder, under a good word | Say something about this… |
| Title page, nobody you know | Nobody you know has vouched for this yet. |
| Title page, count | 1 person you know has this on their list · 3 people you know have this on their list |
| Title page, good words | Good words · You recommended this · Mo also recommended this · Mo and 2 others also recommended this · Show 2 more · Show fewer · Open your conversation · Open Mo's conversation · None of your friends have recommended this yet. |
| Title page, overview | More · Less |
| Title page, Back | Back |
| Conversation header, under a good word | Jonah's good word · Your good word |
| Home caught up | You're all caught up |
| Home earlier | Show earlier good words |
| Home, the very end | That's everything from your friends |
| Home empty, no friends or groups | Start your own list. Then send your friend link to someone whose taste you trust. |
| Home empty, nothing from anyone | Nothing from your friends yet. |
| Import roll-up | Luis added 40 titles to their list |
| Home card, no comments | Say something |
| Home card, several notes | See all 3 good words |
| Vouch too (Home card, v3.9.0) | Recommend this |
| Home tagline (v3.9.0) | Recommendations from people you like and trust |
| Home card comments (v3.14.0) | Comments from friends (2) · View all |
| Share a title (v3.9.0) | Share The Night Ferry · The Night Ferry, on Good Word · Link copied. |
| Filters sheet (v3.9.0) | Where to watch · Recommended by · One season · Shows go by episode length. · Your Recs · Hide ones I've recommended · From Jonah |
| Friend landing | Priya wants to be friends on Good Word |
| Friend landing action | Add Priya as a friend |
| Friend link expired | This invite link has expired. Ask Priya for a new one. |
| After-join prompt | Add the people here you're not friends with yet. |
| Activity, friend request | Mo wants to be friends |
| Activity, friend accepted | Mo accepted your friend request |
| Share prompt | Share your Recs with friends? |
| Share prompt, body | Your friends will see the good words you share. Nothing changes for your groups. |
| Share prompt, choose | Choose what to share · Share 3 |
| Share prompt, done | Your friends can see 12 of your good words. |
| Already on list | Your good word is already on these lists. |
| Empty group list | Nothing here yet. Be the first to put in a good word. |
| Empty personal list | No recs yet. What's something you'd tell a friend to watch? |
| Empty filter result | Nobody's vouched for a Netflix movie yet. |
| Robot offer | Want a robot's guess? It won't be from your friends. |
| Search empty | Search for a show or movie |
| Search no results | Nothing for "nite ferry". Check the spelling, or try the original title. |
| Search error | Search isn't working right now. Try again. |
| Search offline | You're offline. Search needs a connection, so try again when you're back. |
| Add recs, label | List everything you'd recommend |
| Add recs, tip (phone) | Tip: tap the mic on your keyboard and just start listing shows. |
| Add recs, tip (desktop) | Tip: use your computer's dictation (Mac: Edit > Start Dictation, Windows: Win + H). |
| Add recs, finding | Found 14 so far |
| Add recs, nothing found | We couldn't find titles in that · Try rewording it, or search for titles one at a time. |
| Add recs, offline | You're offline. Finding titles needs a connection. |
| Add recs, done | Added 11 recs. 2 were already in My Recs. |
| Title didn't load | This title didn't load · Good Word is having a moment. Try again in a minute. |
| Title not found | We couldn't find that title · The link may be broken, or the title was removed. Try searching for it with Add. |
| Page not found (any unknown URL) | We couldn't find that page · The link may be broken, or the page has moved. Action: Go to Home (signed in) or Go to Good Word (signed out). |
| Offline banner | You're offline. We'll send your changes when you're back. |
| Queued item | Sending when you're back online |
| End of list | That's the whole list. |
| Invite copied | Link copied. Send it to someone whose taste you trust. |
| Invite landing | Priya invited you to College crew. 6 people are already sharing what they'd watch. |
| Expired invite | This invite link has expired. Ask Priya for a new one. |
| Sign-in sent | Check your email. We sent a link to sam@example.com. It works for 15 minutes. |
| Name prompt | What should friends call you? |
| Leave group | Leave College crew? Your good words will leave this list too. |
| Delete group | Delete College crew? This removes 42 good words for 6 people and can't be undone. |
| First good word milestone | Your first good word. · Your friends will see it on Home. |
| 10th good word milestone | Ten good words. · That's a list worth browsing. |
| First-good-word prompt | What's something you'd tell these folks to watch? |
| List didn't load | This list didn't load · Good Word is having a moment. Try again in a minute. |
| Offline banner (before queued writes, PRD F12) | You're offline. You can keep browsing what's already loaded. |
| Filter bar result count | 12 good words · **Clear** |
| Sort | Newest · Most vouched |
| Filters (v3.8.0) | Filters · Filters, 2 on · Clear all · Remove Drama · 12 good words |
| Length filter | Any · Under 30 minutes · Under 2 hours |
| Empty filter result, no services or type | Nobody's vouched for anything on Netflix yet. |
| Empty filter result, with genres or length | Nobody's vouched for anything like that yet. |
| Empty filter result, body | Clear filters to see the whole list. |
| Empty filter result, length on, some runtimes unknown | Titles without a known length are left out while a length filter is on. |
| Empty filter result, My Recs | You haven't vouched for anything like that. |
| Filters sheet, no services | None of these are streaming in your region yet. |
| Load more | Load more |
| New good words in the switcher | 3 new good words |
| Where to watch, didn't load | Where to watch didn't load · Good Word is having a moment. Try again in a minute. |
| JustWatch attribution | Streaming data from JustWatch |
| Conversation preview heading | Talk about it in College crew |
| Add a comment field | Add a comment… |
| Composer placeholder | Say something to College crew… |
| Empty conversation | No one's said anything about this yet. Start the conversation. |
| New conversation (v3.7.0) | New conversation · About The Night Ferry · Under Jonah's good word · Write the first comment · Start conversation |
| Reply (v3.7.0) | Reply (named "Reply to Priya") |
| My Recs views (v3.8.0) | My Recs · Want to watch (named "Showing My Recs. Switch view") |
| Want to watch (v3.8.0) | Add to my want to watch · On your want to watch · The Night Ferry is on your want to watch. · Took The Night Ferry off your want to watch. · Recommend it |
| Want to watch, empty (v3.8.0) | Your couch is wide open · Save anything your friends vouch for, and it'll wait here for a night when the remote's all yours. · Find something on Home |
| Want to watch, no results | Nothing on your want to watch like that. |
| Edit profile (v3.8.0) | Edit profile · Choose photo · Change photo · Remove photo · Use this photo · Pick another · Drag to move it. Only the circle shows. |
| Photo errors | That photo is over 15 MB. Try a smaller one. (and the unreadable and upload failures, in `messages/en.json`) |
| See all | See all 12 comments |
| New comments pill | 2 new comments |
| Spoiler cover | Spoiler from Priya · Tap to reveal |
| Spoiler hint | Talking about a specific episode? Mark it as a spoiler. |
| Spoiler helper (v3.14.0) | Tap Spoiler if your comment gives away part of the story. · Marked as a spoiler. It stays covered until someone taps to reveal it. |
| Comment failed | Didn't send. **Retry** |
| Comment deleted toast | Comment deleted. **Undo** |
| Mention activity | **Priya** mentioned you on **The Night Ferry** in College crew |
| Comment activity | **Jonah** commented on **The Night Ferry** in College crew |
| Conversation started activity | **Tess** started a conversation about **The Night Ferry** in College crew |
| Comment activity, under your good word | **Mo** commented on your good word for **The Night Ferry** |
| Comment activity, under someone's good word | **Mo** commented on **The Night Ferry**, under Jonah's good word |
| Mention activity, under a good word | **Priya** mentioned you on **The Night Ferry**, under Jonah's good word (or "under your good word for **The Night Ferry**") |
| Mention email, under a good word | Under Jonah's good word · You're getting this because someone mentioned you on Good Word. |
| Join activity | **Mo** joined College crew |
| Mention email subject | Priya mentioned you on The Night Ferry |
| Empty activity | Nothing yet. When friends mention you or reply, it'll show up here. |

---

## 7. Accessibility

**Standard: WCAG 2.2 Level AA**, as a floor. Accessibility is part of the definition of done, not a later pass.

### 7.1 Criteria that shape this product
| Criterion | What we do |
|---|---|
| 1.4.3 Contrast (minimum) | All text pairings verified (3.1.3) |
| 1.4.11 Non-text contrast | Fields and controls use `--border-strong` (3:1 or more); focus rings and checked states use cobalt (5:1 or more); state never relies on color alone (3.1.3) |
| 1.4.10 Reflow | Works at 320 CSS px wide and 400% zoom without horizontal scrolling |
| 1.4.12 Text spacing | Layouts survive increased line, letter, and word spacing; no fixed-height text containers |
| 1.4.4 Resize text | Works at 200% text size |
| 1.4.13 Content on hover or focus | Tooltips are dismissible, hoverable, and persistent |
| 2.1.1 Keyboard | Every function works by keyboard |
| 2.4.3 Focus order | Follows visual order; sheets and dialogs trap and restore focus |
| 2.4.7 Focus visible | 2px cobalt focus ring with a 2px offset, both themes, every interactive element |
| 2.4.11 Focus not obscured | `scroll-padding` keeps focused elements clear of sticky bars |
| 2.5.7 Dragging movements | Every drag (sheet swipe-down) has a button alternative |
| 2.5.8 Target size | 44px minimum, beyond the 24px requirement |
| 3.2.6 Consistent help | Help is in the same place everywhere (5.16) |
| 3.3.1 / 3.3.3 Error identification and suggestion | Error formula (6.5), linked to fields |
| 3.3.7 Redundant entry | Never ask for the same info twice (5.9) |
| 3.3.8 Accessible authentication | Magic link and Google, no passwords or puzzles |
| 4.1.3 Status messages | Toasts, result counts, and queued states use live regions |

### 7.2 Screen reader patterns
- **Landmarks:** `header` (top bar), `nav` (tab bar or rail, labeled "Main"), `main`, and `aside` where needed. A "Skip to content" link is the first focusable element.
- **Headings:** one `h1` per screen (the `title-l`), then a logical outline.
- **Cards** have one accessible name written as a sentence (4.2.2). Decorative elements (empty poster outlines, dots) and duplicate avatars are `aria-hidden`.
- **Live regions:** one polite region for toasts and status, created at app load (not on demand, which some screen readers miss). `role="alert"` only for blocking errors.
- **Route changes** move focus to the new page's `h1` and update `document.title` ("College crew · Good Word").
- **Icons** are `aria-hidden` when next to text, labeled when alone.

### 7.3 Cognitive accessibility
- Plain language (6.3), consistent terminology (1.4), and one primary action per screen.
- No time limits except the 15-minute sign-in link, which is stated upfront and resendable.
- Nothing flashes more than three times per second. Nothing auto-plays.

### 7.4 Testing protocol
- **Automated:** axe-core in CI on `/styleguide` and every route, in both themes. Zero violations to merge.
- **Keyboard:** full pass of every new flow with no mouse.
- **Screen readers:** VoiceOver on iOS Safari (primary), VoiceOver on macOS Safari, NVDA on Windows Chrome for major releases.
- **Zoom and reflow:** 200% text and 320px width checks on every new screen.
- **Reduced motion and forced colors:** checked in `/styleguide`.

---

## 8. Platform and responsive behavior

### 8.1 Responsive behavior by component
| Component | Mobile (base) | Tablet (`md`) | Desktop (`lg`+) |
|---|---|---|---|
| Navigation | Bottom tab bar | Bottom tab bar | Left rail |
| Add | Center tab button, opens sheet | Same | Rail button, opens modal |
| Sheets | Bottom sheet | Bottom sheet, max 560px wide, centered | Centered modal, max 480px |
| Menus | Sheet | Sheet | Popover |
| List grid | 2 columns | 3 columns | 4 columns |
| Title detail | Stacked | Stacked, wider poster | Poster left, content right |
| Toasts | Bottom-center above tab bar | Same | Bottom-left |

Layouts must be designed for each breakpoint, not just scaled.

### 8.2 iOS Safari (the primary platform)
- `viewport-fit=cover` and `env(safe-area-inset-*)` on all fixed elements.
- Use `100dvh`, never `100vh`, for full-height layouts.
- Inputs at 16px or larger to prevent auto-zoom.
- Sheets containing inputs position against `visualViewport` so the keyboard never covers the primary button.
- `overscroll-behavior: contain` inside sheets so scrolling doesn't pull the page.
- Suppress the default tap highlight only because the system provides its own press state.
- Use the native share sheet (Web Share API) for sharing, with copy as fallback.

### 8.3 Installable web app readiness
- Web app manifest (name, short name "Good Word", icons, `theme-color` from `--surface`, `display: standalone`).
- Standalone mode respects safe areas and has in-app back navigation (no browser chrome).
- Service worker for offline shell and queued writes (5.12).

### 8.4 Native app readiness (future)
- Tokens move to a W3C Design Tokens (DTCG) JSON file generating `tokens.css`, Tailwind config, and Swift constants via Style Dictionary, when a native app begins. Until then, `tokens.css` is canonical.
- Patterns in Section 5 are written platform-agnostic so a SwiftUI build follows the same behavior, adopting native controls where iOS users expect them.

---

## 9. Performance as UX

Perceived speed is part of the design.

| Metric (mobile, mid-tier phone, 4G) | Budget |
|---|---|
| Largest Contentful Paint | under 2.5s (marketing under 2.0s) |
| Interaction to Next Paint | under 200ms |
| Cumulative Layout Shift | under 0.1 (marketing under 0.05) |
| JavaScript per route (compressed) | under 170KB |

- **Optimistic updates** for every write so interactions feel instant (5.10).
- **Poster images** use TMDB size variants via `srcset`: `w154` for row cards, `w342` for grid cards, `w500` for detail. Always set width and height or aspect ratio.
- Only the first row of posters loads eagerly; the rest lazy-load.
- Fonts subset to Latin, Inter and Instrument Serif preloaded, with metric-matched fallbacks.
- Skeletons, not spinners, for content (4.1.17).

---

## 10. Internationalization readiness
English (US) only for the MVP, built so other languages don't require a redesign.
- **No hardcoded strings** in components. All copy lives in a messages file keyed by id, even with one language.
- **Plan for 40% text expansion.** Buttons and chips grow; they never truncate labels.
- **No text in images.** Fallback posters render text in HTML.
- **Logical CSS properties** everywhere for future right-to-left layouts.
- **`Intl` APIs** for dates, numbers, lists, and plurals (6.4).
- **Region-aware data:** where-to-watch uses the user's region.

---

## 11. Implementation

### 11.1 Structure
```
/styles
  tokens.css               # Section 3.1.1, the only place raw values live
/components
  ui/                      # primitives (Section 4.1)
  domain/                  # domain components (Section 4.2)
  icon.tsx                 # the one Phosphor wrapper
/lib
  genre-accent.ts          # genreAccent map
  people-color.ts          # deterministic avatar and group colors
  format.ts                # Intl-based dates, lists, counts
/messages
  en.json                  # all UI copy
/app
  (marketing)/             # existing marketing page, forced light
  (app)/                   # product screens
  styleguide/              # living reference (Section 14)
```

### 11.2 Tailwind
- Map semantic tokens into the Tailwind theme (via `@theme` in Tailwind v4, or the config in v3, whichever the marketing page already uses). Class names use token names: `bg-surface`, `text-muted`, `border-subtle`, `border-strong`, `shadow-md`, `rounded-card`, `duration-fast`, `ease-standard`.
- Arbitrary values (`bg-[#…]`, `text-[17px]`, `shadow-[…]`) are banned in components.

### 11.3 Component API conventions
- Typed props. Variants via an explicit, small API (`variant`, `size`, `tone`), never free-form class overrides.
- Native elements first (`button`, `a`, `input`, `dialog`, `details`), styled with Tailwind.
- Components forward refs and pass through `aria-*` and `data-*` attributes.
- No inline styles, no one-off colors, no copy strings inside components (use messages).

### 11.4 Accessibility primitives
- Hand-build simple components. For complex keyboard patterns (combobox, menu, dialog focus management), a headless, unstyled library such as React Aria may be used, since accessible behavior is hard to get right by hand. It must add no styles of its own.

### 11.5 Lint rules (fail the build)
- Raw primitives (`--paper`, `--ink`, `--cobalt`, `--clay`, etc.) or hex values inside `/components` or `/app/(app)`.
- Font families other than Inter and Instrument Serif; Instrument Serif below 24px.
- Tailwind arbitrary color, size, or shadow values.
- Importing icon libraries other than `@phosphor-icons/react`.
- Hardcoded UI strings in JSX in `/components` and `/app/(app)`.
- `outline: none` without a replacement focus style.

### 11.6 Rebuilding the marketing page on v3
Do this once, before building app screens. The existing page was built on the v1 playful direction.
1. Create `tokens.css` (3.1.1) and the Tailwind mapping. Remove the v1 tokens and fonts (Fraunces, Figtree, Gochi Hand) from the project.
2. Build the shared primitives the marketing page needs (button, avatar, poster, rec card, chip) in `/components`, per Section 4, and show them in `/styleguide`.
3. Rebuild the page from `good-word-marketing-page-spec.md` (v2) using only those components and tokens. Keep routing, metadata, and accessibility structure where they still fit.
4. Verify at 360, 390, 768, 1024, and 1440, and against the spec's acceptance checklist.
5. Report anything in the spec that conflicts with this doc, and ask which wins.

---

## 12. Quality

### 12.1 Screen definition of done
A screen is done when:
- [ ] Its purpose and single primary action are clear
- [ ] All states from 5.12 are designed and built (ideal, both empties, loading, partial, error, offline)
- [ ] Layouts are intentional at 360, 390, 768, 1024, and 1440
- [ ] One `h1`, logical headings, correct landmarks, sensible focus order
- [ ] Keyboard-only and VoiceOver passes completed
- [ ] Works at 200% text, 320px reflow, reduced motion, and in both themes
- [ ] All copy comes from the messages file and follows Section 6
- [ ] URL reflects meaningful state; Back and refresh behave correctly
- [ ] axe-core reports zero violations
- [ ] Performance budgets met

### 12.2 Component definition of done
- [ ] Purpose, anatomy, variants, states, behavior, accessibility, content, and don'ts documented here
- [ ] Every state from 3.8 implemented and shown in `/styleguide`
- [ ] Uses only semantic tokens; passes lint
- [ ] Correct role, name, keyboard behavior, and announcements
- [ ] Works in both themes, forced colors, reduced motion, and at 200% text
- [ ] Visual snapshot and axe test in CI

### 12.3 Testing
- **Visual regression:** Playwright screenshots of `/styleguide` and key screens at 390 and 1440, in light and dark, on every change.
- **Accessibility:** axe-core in CI (7.4) plus the manual protocol for new patterns.
- **Usability:** before each major flow ships, a round of 5 moderated sessions with people outside the team, using realistic tasks ("You just finished a show you loved. Tell your friends about it."). Fix severity-1 and severity-2 issues before release.
- **Heuristic review:** each new screen is walked through against the table in 1.2.

### 12.4 UX metrics
Measure whether the design works, not just whether it ships. Adapted from Google's HEART framework.

| Goal | Signal | Metric | Target (initial) |
|---|---|---|---|
| Adoption | Invitees join | % of invite link opens that end in a joined member | 60%+ |
| Activation | New members contribute | % who put in their first good word within 7 days of joining | 50%+ |
| Task success | The core flow is fast | Median time from Add to confirmation; completion rate | under 10s; 90%+ |
| Engagement | People log on their own | Good words per active member per week, split by source (organic vs digest vs nudge) | Trend up; organic share 50%+ |
| Retention | People come back | Members active in week 4 after joining | 40%+ |
| Happiness | It feels good | Occasional one-question pulse, never more than once a quarter | Qualitative |

Event logging is first-party and minimal, stores no viewing history beyond good words, and is described in the privacy summary.

---

## 13. Governance

### 13.1 Ownership
Sydney owns the design system. Changes are proposed, reviewed, and recorded here before code changes.

### 13.2 How to change the system
1. **Propose** the change in this doc (a new or edited section), with the reason and the principle or heuristic it serves.
2. **Implement** it in tokens and components.
3. **Review** it in `/styleguide` in both themes, with contrast re-verified for any color change.
4. **Record** it in the changelog (Section 17) with a version bump.

### 13.3 Versioning
Semantic versioning for the system:
- **Major:** breaking changes (a token renamed or removed, a component API change, a pattern that changes user-facing behavior).
- **Minor:** new tokens, components, or patterns; new variants.
- **Patch:** value tweaks, bug fixes, documentation.

### 13.4 Adding and retiring things
- **Adding a component:** only when the same need appears in two or more places. Until then, build it locally in the screen and promote it later.
- **Deprecating:** mark it deprecated here and add a lint warning for one minor version, then remove it in the next major.
- **Exceptions:** a screen may deviate from the system only with a written reason. Repeated exceptions are a signal to change the system.

---

## 14. The `/styleguide` route
One page that renders:
- **Foundations:** color swatches with live-computed contrast ratios for every pairing in 3.1.3, in both themes; the type scale; spacing; elevation levels; radii; motion demos (with a reduced-motion toggle); the full icon map.
- **Components:** every component in every state from 3.8, every variant and size.
- **Patterns:** one working example of each pattern from Section 5, including all screen states from 5.12. Patterns are added step by step: each build step adds the patterns it builds, using the real components and behavior, rather than all patterns being mocked up front in step 0.
- **Controls:** dev-only theme toggle (light / dark, also `?theme=dark`), reduced-motion simulation, forced-colors preview note, and a 200% text toggle.

It is excluded from search indexing and from production navigation, and it's the target for visual regression and axe tests.

---

## 15. Acceptance checklist

**Foundations**
- [ ] `tokens.css` is the only place raw values are defined, with light and (gated) dark sets
- [ ] Tailwind maps semantic tokens; arbitrary values are blocked by lint
- [ ] Fields and controls use `--border-strong`; nothing relies on color alone for state (3.1.3)
- [ ] Contrast verified live in `/styleguide` for both themes; all pass
- [ ] Phosphor is the only icon library, `regular` weight, through one `Icon` wrapper
- [ ] Motion follows 3.7; reduced motion removes all movement

**Components**
- [ ] Every component in Section 4 exists and meets 12.2
- [ ] No rotation, stickers, handwriting, illustration, gradients, or hard shadows anywhere (2.3)
- [ ] Instrument Serif appears only at 24px and up; everything else is Inter
- [ ] Posters use TMDB images with genre-colored typographic fallback, stored on the title record
- [ ] Robot guess cards use a dashed `--border-strong` on a sunken surface, and never appear inside a list

**Patterns and screens**
- [ ] Every screen meets 12.1, including all states in 5.12
- [ ] Filters and selected group live in the URL; Back and refresh work
- [ ] The log flow completes in under 10 seconds for a new user in testing
- [ ] Visibility line appears everywhere content is shared
- [ ] Undo is used for reversible actions; dialogs only for irreversible ones
- [ ] TMDB and JustWatch attributions present
- [ ] Conversations never leak across groups; mentions only offer members of the current group
- [ ] Spoiler text is never in the DOM, previews, or emails until revealed

**Accessibility and platform**
- [ ] WCAG 2.2 AA criteria in 7.1 met; axe clean in CI
- [ ] VoiceOver on iOS Safari pass for every flow
- [ ] Safe areas, `100dvh`, and 16px inputs on iOS
- [ ] Performance budgets in Section 9 met

**Marketing reconciliation**
- [ ] Marketing page on tokens and shared components, pixel-identical, forced light

---

## 16. Decisions and open questions

**Decided**
- Visual direction: editorial, calm, and minimal; one cobalt accent (v3.0, `BRAND.md`)
- Type: Instrument Serif (display, 24px and up) and Inter (everything else) (3.2)
- Icons: Phosphor, `regular` (3.5)
- Poster fallback tone: from the title's first genre (clay, ochre, moss, plum), stored once (4.2.1)
- Dark mode: prepared, not shipped (3.10)
- Robot guess: dashed `--border-strong` on a sunken surface, so it can never be mistaken for a friend's good word (4.2.9)
- Auth: passwordless (magic link and Google) (5.3)
- One card per title per group; vouches accumulate on it (5.4)
- When someone leaves a group, their good words leave that list (5.8)
- Conversations belong to one title in one group, are flat (no nested replies), and allow mentions of that group's members only (5.17)
- Any title can have a conversation in any of your groups, not only titles on the list; the first comment tells the group (5.17; decided 2026-09-29)
- Comments from people who leave a group stay visible and attributed (5.17; decided 2026-09-29)
- Spoilers are covered and never rendered until revealed (4.2.12)
- Title detail order: friends first, then where to watch, the vouch button, the conversation preview, and the overview (PRD F6, 4.2.2, 5.7; decided 2026-09-29)

**Open**
1. **Marketing page in dark mode:** proposed to stay light-only as a fixed brand surface. Confirm.
2. **Dark mode depth:** tune the dark shadows and `--surface-raised` by eye in `/styleguide`.
3. **Avatar photos:** initials only for the MVP. Revisit once real groups exist.
4. **Digest day and time:** proposed Thursday at 5pm local, ahead of the weekend. Confirm.
5. **"Watched it" signal:** should people be able to say they watched something because of a friend's good word? It would measure the product's real value, but adds a new action. Revisit after the MVP.
6. **Tokens to DTCG JSON:** move when a native app starts (8.4).
7. **Reactions on comments** (a single "same" or heart): deliberately left out of the MVP to keep conversations about words. Revisit after beta.
8. **Add as a native sheet:** Add is a page on the web (5.4, v3.10.0). Once Good Word is an iOS or Android app, revisit a native sheet with detents (PRD question 20).

---

## 17. Changelog

- **v3.20.0 (2026-12-15):** Sydney's request. Home cards: the who line ends "recommend this", "See details" always shows, a "For you" label when a friend recommended it to you, and your good word is a raised tag (`--surface-raised`, `shadow-md`, check icon, caret) on the poster's bottom-start corner. Title page good words: a summary line with an avatar stack, up to 3 one-line rows, and a `secondary` `sm` **See all** opening a sheet. Recommend-to sheet: checkbox rows with avatar 40, search past 8 friends, a privacy caption, **Not now** and a primary **Recommend to 2 friends**. Friends screen: intro copy, a **Find a friend** field filtering every section, and a "Friends of your friends" section with Add; avatars and names link to profiles. Home search database rows: **See details** link and a half-and-half **Add to My Recs** / **Want to watch** row. Add and the review deck: a `ghost` **Add to Want to watch instead** at the bottom.
- **v3.19.0 (2026-12-15):** Sydney's request. My Recs and Want to watch are a segmented control (5.6), replacing the title menu there. The friend count is a **friends pill** (4.2.21). Home search shows the movie database's matches with Add when no friend has recommended one (4.2.20). Friends of friends (PRD F16.13): the friends pill and sheet on a friend's profile, "Friend of a friend" on theirs, and the setting under Settings › Share my Recs.
- **v3.18.0 (2026-12-15):** Sydney's request. **Home search** (4.2.20, 5.19): a search field on Home for titles your friends recommended and for friends by name.
- **v3.17.1 (2026-12-11):** Sydney's review. **Recommend, not vouch** (1.4): every piece of UI copy, email, and marketing line that said "vouch" or "vouched for" now says "recommend" or "recommended" ("Most recommended", "Jonah recommended The Night Ferry", "Nobody you know has recommended this yet."). Code names keep "vouch". The good word menu's "Take it back" reads "Remove from My Recs" (4.2.3).
- **v3.17.0 (2026-12-11):** Sydney's review. **View mode toggle** (4.1.25): Grid, Cards, and Single on My Recs, Want to watch, a person's view, the public shared list, and Home, in the URL as `?layout=`. New icons `SquaresFour`, `Columns`, `Square` (3.5). **A person's view** (5.6) leads like My Recs: their cover (or the plain band) with their photo overlapping its bottom edge by half, then their name. **Add** (5.4): "Have a list already? Add recs" becomes a card link: "Add several movies or shows at once" with a line on what it takes (screenshots from Letterboxd or your notes, a pasted list, or dictation).
- **v3.16.0 (2026-12-11):** Sydney's review. The title page (`detail`, 4.2.2; 5.7) uses the Home card's buttons: Add to watch list and Recommend this side by side as `round` `md` buttons, so Recommend this is `secondary` there too, not the `primary` `block` pill. Where to watch (5.7) shows the major services first, with **See more streaming services** for the rest.
- **v3.15.0 (2026-12-11):** Sydney's review. The `home` card's note is styled like an Instagram caption: the author's name in `body-strong` and the note in `body`, one run of text, no quotation marks (4.2.2); names on the card link to profiles. **Why it matters** is **Cultural context** (5.7, 4.2.19). Want to watch's posters get the More button (`DotsThree`) with **Recommend this** and **Remove from Want to watch** (4.2.2 poster), replacing the ghost button and icon button under each poster; My Recs and Want to watch share the one More button.
- **v3.14.1 (2026-12-11):** Conversations are hidden behind a flag (PRD v1.14.0, F16.5). With it off, the `home` card (4.2.2) ends with its actions (no Comments from friends, no Add a comment), `grid` cards drop the comment count, the title page drops Comment and Conversations (5.7), Activity shows only friend (and, with groups on, group) items, and the onboarding tour's Bring your friends tip no longer promises you can talk about good words. The specs for these pieces stay as written for when it's on.
- **v3.14.0 (2026-12-11):** Sydney's phone review of Home and conversations. The `home` card (4.2.2) puts the note right under the poster as its caption, a `quote` pull quote with "Tess's good word" under it, above Add to watch list and Recommend this; the good word mark leaves the card. Comments from friends shows its count in parentheses, "Comments from friends (2)", on one baseline. The composer (4.2.11) explains the Spoiler toggle with a helper line under its row. Share draws the whole picture before sending it, and falls back to the typographic stand-in when the poster can't be drawn, so a poster the renderer can't read never breaks the picture.
- **v3.13.0 (2026-12-10):** Step 30 (PRD v1.13.0). Settings › Profile's cover section adds **Or pick a design** (5.16) between the cover's buttons and Or use a color: a group labeled in `label` `--text-muted`, then a grid of previews (2 columns, 3 from 768px), each a button with the 3:1 picture (`--radius-card`, `--border-subtle`) and its name under it (`caption`, `--text-muted`), labeled "Use Golden hour" for screen readers. The whole grid is disabled while a cover saves. The designs are user content, like a cover photo, so the no-gradient and no-illustration rule (3) still applies only to UI.
- **v3.12.0 (2026-12-10):** Step 29 (PRD v1.12.0, F16.12). The title page's More about this title gains **Cast** (the cast row, 4.2.18) and **Why it matters** and **Behind the scenes** (title facts, 4.2.19), between Where to watch and Details. New icons `UsersFour`, `Lightbulb`, and `FilmSlate` (3.5). Numbered 4.2.18 and 4.2.19 because 4.2.17 was already taken.
- **v3.11.0 (2026-12-10):** Step 28 (PRD v1.11.0).
  - **Removing from a list:** the `poster` rec card can float one control on its top corner, beside its link, never inside it (4.2.2); My Recs uses it for **More** (the round 44px button Share uses on Home, `DotsThree`): Edit note, Change who sees it, **Remove from My Recs**. Want to watch posters get a muted Remove icon button beside Recommend it. Take it back confirms when comments would go with it (5.11).
  - **The tour** (5.2): one short first-run tour in a sheet, four cards, shown once and replayable from Settings; replaces the "no tutorial carousels" rule at Sydney's request. New icon `ArrowCounterClockwise` (3.5).
  - **Cover photos** (5.6, 5.16): without one, every profile shows the plain `--surface-sunken` band (yours with **Add a cover photo**), so a profile always has the same shape. Settings › Profile adds **Or pick a design** (v3.13.0: twelve original pictures in a 2-column grid of 3:1 previews with names) and **Or use a color**: four 44px swatches in the people tones (clay, ochre, moss, plum) that save a 1500 × 500 cover in that tone.
  - **The good word mark** (4.2.2 home): a Home card's note is led by the monogram at 32px and "Tess's good word" in `--action-text`, in curly quotes, so it no longer reads as a comment. Off the poster, so the poster and title stay clean.
  - **Share** (4.2.2 home): the picture is now just the poster with a small "Recommended by" tag in its bottom-right corner, sent alone, and falls back to the typographic poster when the poster is missing or slow.
  - **Friends on My Recs** (5.6, 4.2.16): your friend count under your name opens a friends sheet with search past 8 and **Add friends**; the count is shown only to you.
  - **Good words apart from conversations** (5.7): the title page's good words become a sunken panel of two cards, "You recommended this" and "Mo also recommended this" ("Mo and 2 others", expandable), each with the poster, the title, the note on one line, and the way into its conversation; Conversations follow under their own label, 40px below. "From your friends" is retired. The glossary holds: "recommended" and "conversation", never "posted" or "thread".
  - **Want to watch's subhead** (5.6): "Movies and shows I've saved for later.", the same `body` muted line as My Recs' subhead.
- **v3.10.0 (2026-12-10):** Step 27 (PRD v1.10.0). **CTA audit** (4.1.1): when a button is `primary` `lg`, `secondary`, or `ghost` `sm`; links that look like buttons are links; "Continue", "Choose", and a bare count aren't labels. **Add is a page** (5.1, 5.4): search, then the title's page with the note, Who sees it in place, and **Add to My Recs**; the same page edits; the tab bar's Add and the rail's **Add a rec** are links (4.2.8); a native sheet waits for an app (16). **Breadcrumbs** (4.1.23), per NN/g: the full trail from 768px, the parent alone on phones. **Settings rows** (4.1.24) and Settings as an index of pages (5.16). **Cover photos** on My Recs and Profile (5.6, 5.16). The **filter bar** (4.1.9, 5.6): Filters always labeled, picked filters as selected chips in the row, one result line, "Show 12 good words"; the removable chip is retired. My Recs' subhead (5.6). Home's filter bar sits right under the header (5.19). **Share** sends a picture of the poster with "Recommended by" and your name (4.2.2).
- **v3.9.0 (2026-12-09):** Home from Sydney's "Feed, option C" mockups (PRD v1.9.0). The `home` card (4.2.2): who in a 56px row, the full-width poster with **Share** floating on it (a new exception: it shares the title's link, never a friend's words), **Add to watch list** and **Recommend this** side by side as `round` buttons, the note led by its author's avatar, no title name, then **Comments from friends** with View all, the latest comment with its author's avatar, and your avatar beside an Add a comment pill; an 8px sunken band between cards. New: button `round` shape and `wash` variant (4.1.1), the `sm` breakpoint (3.3.2), icon `Export` (3.5), the icon-only chip button and 36px filter chips (4.1.9), the Home tagline in the header, a 72px tab bar with a 56px Add (4.2.8). Filters (5.6): the sheet in decision order, services merged by family, genres merged across movies and TV, Recommended by, One season, and Hide ones I've recommended; no All or Any chips. Glossary (1.4): the Home card's "watch list" and "Recommend this" labels.

- **v3.8.0 (2026-12-09):** Step 25 (PRD v1.8.0). **My list is My Recs** again (1.4), and **Want to watch** joins the glossary. New: the title menu (4.1.22) switching My Recs and Want to watch; the Want to watch toggle (4.2.17) replacing Comment on Home cards and under the title page's vouch button; the removable chip and the Filters chip button with its icon (4.1.9); avatar photos and size 80 (4.1.10); icons `SlidersHorizontal`, `BookmarkSimple`, and `Camera`. The filter bar is redesigned (5.6): Filters with a count, quick chips in one row that scrolls sideways, sort apart, removable chips, Clear all; More filters and the two dropdowns are gone. My Recs' header (5.6) is your photo and name with Edit profile in the More menu; Add to list, the Edit profile pill, and the tabs (4.1.21, removed) are gone. The title page count reads "N people you know recommend this".
- **v3.7.0 (2026-12-09):** Step 24 (PRD v1.7.0), My list and conversations from Sydney's UI handoff, keeping cobalt, the glossary, and today's conversation model. Button gains an `outline` variant and a `pill` shape in `label-caps` (4.1.1); the title page's `block` vouch button uses them. New Tabs component (4.1.21). The `grid` rec card gets a poster-only form for My list (4.2.2). My list leads with your avatar, name, **Add to list**, and **Edit profile**, then All / Movies / Shows tabs over a poster grid; Friends, Add recs, Settings, and Help move to a More menu (5.6, 7). Conversations: a header of who's talking, a title bar back to the title, a **Reply** action that mentions the person (4.2.10), and a new-conversation state whose send reads **Start conversation** (4.2.11, 5.17). New icon `CaretRight` (3.5). The handoff's bio, usernames, nested threads, and chosen participants aren't built: the first two need data the app doesn't have, and the last two would change who can read a conversation.

- **v3.6.1 (2026-12-09):** PRD v1.6.3, from Sydney's screenshots. Code cleanup: the `detail` card always takes From your friends; its plain variant, used only by the styleguide, is gone (4.2.2). The `home` card's `feature` poster becomes full width and flush, edge to edge on phones (4.2.1, 4.2.2). The Streaming services dropdown lists every service on the list, not the five most common. The caught-up marker is retired (4.2.14, 5.19). The filter bar's segmented control and service chips become two dropdown filters, Movies or shows and Streaming services, at the top of the bar (5.6).
- **v3.6.0 (2026-12-09):** Step 23 (PRD v1.6.2), the title page from Sydney's UI handoff, keeping cobalt and the glossary (her call). New `hero` poster size: always the full width of the screen, flush, with TMDB's original in its srcset (4.2.1). New type style `label-caps`, the only uppercase in the app (3.2.1, 3.2.2). The `detail` rec card and 5.7: Back floats on the poster and the page has no app header below 1024px (4.2.8); the title, then the count of people you know who have it on their list, a `block` vouch button (4.2.3: full width, 48px pill, uppercase label, an outline with `Check` once vouched), the overview to 3 lines with More and Less, From your friends (good words with a Comment link, then conversation rows with an avatar stack and the latest comment), then the collapsed sections, now 60px rows with an optional summary (Details shows the meta line). Replaces the conversations open under each good word (v3.4.7, v3.5.0). Copy in 6.6.
- **v3.5.1 (2026-12-09):** Step 21 accepted and merged with step 22: the first-good-word milestone reads "Your friends will see it on Home." (6.6).
- **v3.5.0 (2026-11-06):** Step 22 (PRD v1.6.0). Image-first and social-first. The `home` rec card leads with a `feature` poster under who vouched, with Comment and Vouch too beneath it, then the title's name, the note shown as the first comment, the latest comment, and "Add a comment…"; type, year, and Where to watch leave it (4.2.2). New `feature` poster size, with w780 (4.2.1). Home always shows the 24 most recent earlier cards under the caught-up marker (4.2.14, 5.19). The title page puts the poster, title, and a short preview with View more first, the conversation next, and Where to watch and Details in collapsed sections (disclosure buttons in headings) last (5.7); genres move into Details. Title search rows lead with a 64×96 poster and show only the year (4.2.4); the confirm step is poster-first (5.4). With the groups flag off (PRD F16.7) the switcher, the rail's groups, group chips, and group toggles don't render. The glossary says how a note is shown as the first comment while staying a note (1.4).
- **v3.4.9 (2026-11-06):** Step 21. The first-good-word milestone reads "Your friends will see it on Home." (6.6).
- **v3.4.8 (2026-10-07):** Step 20, the flip. Home, the Home tab, and the Home row in the switcher are the only versions now (4.2.5, 4.2.8); the Groups tab and All groups are gone, and `g` then `h` goes Home (`g` then `s` still goes to your lists, which open Home). The "Share your list with friends?" sheet's **Choose** is a checklist in the sheet (5.20). The weekly digest follows Home (PRD F7.1). Copy in 6.6.
- **v3.4.7 (2026-10-07):** Step 19. The title page with friends (5.7): the good words section has its own heading, "Good words" (`Check`, `heading`), like Where to watch; your vouch button sits under your good word, or at the top of the section when you haven't put one in. A good word's conversation row is a disclosure button (`aria-expanded`): `ChatCircle`, the count, the unseen dot, and the latest comment on one line; opened, the 3 newest comments, "See all 4 comments", and the "Add a comment…" field (5.17). With no comments it's the quiet "Say something" link, as on Home. Person view says "Your friend" for friends. Copy: "Nobody you know has vouched for this yet." (6.6).
- **v3.4.6 (2026-10-07):** Step 18. The conversation under a good word (`?word=`) is the group conversation screen with "Jonah's good word" (or "Your good word") where the group name goes, with the `UserPlus` icon in place of the group dot (5.17). Its composer says "Everyone who can see Jonah's good word will see this", never naming who that is, with the placeholder "Say something about this…"; mention suggestions are people who can see the good word and whom you already know (4.2.11). Activity items for comments and mentions under a good word name whose good word it is instead of a group (4.2.13), and so does the mention email. A good word's author can delete any comment under it (PRD open question 16). Someone who can't see the good word gets the same "We couldn't find that page" as any unknown URL. Microcopy in 6.6.
- **v3.4.5 (2026-10-06):** Step 17. The `home` card's note is the newest note from someone other than you, so your own good word without a note never hides a friend's words (4.2.2). The New badge sits just above the 48px poster's top edge, since it's wider than the poster. Home's h1 is visually hidden, because the switcher already names it. Vouch too keeps the title in its accessible name ("Vouch too The Night Ferry"), as Comment and Where to watch do. Home's empty state with nobody yet makes **Put in a good word** the primary action and the friend link's Share secondary, keeping one primary per screen. With the flag, the tab bar and rail lead with Home (`House`), the switcher's first row is Home, and `g` then `h` goes Home (4.2.5, 4.2.8, 3.9).
- **v3.4.4 (2026-10-06):** Step 15. The audience picker uses checkboxes, like the group picker it extends, with Your friends first (4.2.6); the line keeps the app's "Visible to …" wording ("Visible to your friends and College crew"), and 6.6 matches. The Friends chip uses the group chip's style with the `UserPlus` icon (4.2.2, Sydney's call). The vouch menu reads "Change who sees it" with the flag (4.2.3).
- **v3.4.3 (2026-10-06):** Step 14. Tooltips (4.1.14) hide while their button's menu is open, and Esc-dismiss now also works while hovering; before, a hover tooltip could sit over the first menu item on desktop and swallow the click. Activity items (4.2.13) gain the friend request (Accept and Decline in the item, not a link) and friend accepted types. Person row (4.2.16) and the friend link card (4.2.7) are in the styleguide. The friend landing uses the 56px avatar of the group invite landing (5.20).
- **v3.4.2 (2026-10-06):** Declining a friend request is silent, as on Instagram (5.20, PRD open question 13).
- **v3.4.1 (2026-10-06):** Step 13. Until Home ships (PRD slice 20), the first tab reads **Groups** with the `UsersThree` icon, and the switcher sheet is titled "Your groups", so no tab reads "List" beside "My list" (4.2.5, 4.2.8 describe the end state). The `g` then `s` shortcut stays until Home replaces it.
- **v3.4.0 (2026-10-06):** Home and friends (PRD v1.4.0, F16). Sydney's calls: **shelf becomes list** and **My Recs becomes My list** (glossary 1.4; the app follows in step 13), three tabs **Home · Add · My list** with the bell kept in the header (4.2.8), and Home replaces All groups in the switcher (4.2.5). Glossary adds Home, friend, and vouch too, and redefines conversation, mention, and activity. Rec card gains the `home` variant (4.2.2). The visibility line becomes the audience picker, with Friends on by default and no friend counts (4.2.6). Friend link variant of the invite card (4.2.7). Comment, composer, and Activity item cover conversations under a good word and friend requests (4.2.10, 4.2.11, 4.2.13); the composer's audience line never names what the viewer can't see, and mention suggestions under a good word show only people you already know. Icon map: Home tab is `House`, friends are `UserPlus`; the shortcut `g` then `h` goes to Home (it was `g` then `s`). New: caught-up marker (4.2.14), import roll-up line (4.2.15), person row (4.2.16), Home (5.19), and Friends (5.20). Sitemap (5.1), core flow (5.4), list browsing (5.6), title detail (5.7), privacy (5.14), conversations (5.17), and microcopy (6.6) updated.
- **v3.3.1 (2026-10-02):** The Add recs daily-limit message is gone with the limit (PRD v1.3.2).
- **v3.3.0 (2026-10-01):** Adding recs in bulk (5.18, PRD F15). Sydney kept the word **rec**: the My shelf tab is now **My Recs** (glossary 1.4, tab bar, rail, shortcuts, and every "My shelf ›" path), and its empty state reads "No recs yet". Import microcopy (6.6). The `Images` icon for Add screenshots (3.5).
- **v3.2.9 (2026-10-01):** A site-wide 404 for unknown URLs, with copy approved by Sydney (6.6): "We couldn't find that page", linking to your shelf when signed in and to the home page when signed out. Sends noindex.
- **v3.2.8 (2026-09-30):** Sheets (4.1.13) cap at 90% of the visible height, so an open keyboard can't push a sheet's top off screen; the Add sheet is full height on phones.
- **v3.2.7 (2026-09-30):** Step 10: Settings groups (5.16) gain Streaming services and Share my shelf; About moved to Help in step 8.
- **v3.2.6 (2026-09-30):** Share my shelf allowed (PRD open question 2): 5.14 now reads "Nothing is public unless you turn on a share link".
- **v3.2.5 (2026-09-29):** Step 6. Any title can have a conversation in any of your groups; the first comment tells the group with a "started a conversation" Activity item, and title detail's chip row lists all your groups (4.2.13, 5.17). Open question 8 decided: comments from people who leave stay attributed. Below 1024px, the header holds the wordmark and the Activity bell, and the conversation screen hides the tab bar (4.2.8, 5.17). Microcopy for the new activity types (6.6).
- **v3.2.4 (2026-09-29):** Step 5. Open question 9 decided: title detail is friends first (4.2.2, 5.7), and each good word shows chips for which of your groups it's in. The chip button for More filters (4.1.9). New counts in the group switcher and rail, and a dot on the Shelf tab (4.2.5). Filter bar layout, sort placement, and active filters on the bar (5.6). Where to watch links, loading, and error (5.7). Microcopy for filters, no results, paging, and where to watch (6.6). Utility `scrollbar-none` for the chip row. `/styleguide` gains the browsing pattern, where-to-watch states, and New counts.
- **v3.2.3 (2026-09-29):** Step 4. The visibility line with no groups picked reads "Only you, for now" and isn't an error (4.2.6). Microcopy for the log flow's other toasts, the 10th good word milestone, the first-good-word prompt, a shelf that didn't load, and an offline banner that doesn't promise queued writes until PRD F12 builds them (6.6). `/styleguide` gains a Patterns section for 5.4 and the shelf states.
- **v3.2.2 (2026-09-29):** Step 3 additions. Title search gets an offline state (4.2.4). Microcopy for search offline, a title that didn't load, and a title that can't be found (6.6). Token `--rail-width` (240px) so content clears the desktop rail.
- **v3.2.1 (2026-09-29):** The You tab is renamed **My shelf** (tab bar, rail, shortcuts, and every "You ›" path), so your own shelf is a main navigation item. The icon stays `UserCircle`; routes stay under `/you`.
- **v3.2.0 (2026-09-28):** Tokens added for the marketing page (spec 6.7, 7.6, 8.3): `--inverse-text-muted` (white at 72% on ink, 10.3:1) and `--inverse-border` (white at 15%), `--width-subhead` (36ch), `--phone-width` and `--phone-height` (390 × 844), `--radius-device-screen` (34px, inside the 10px bezel), and `--stagger` (60ms). Also recorded from step 0: type-scale tokens in rem, `--radius-checkbox` (5px), exit durations `--dur-exit` and `--dur-exit-sheet`, and theme selectors that match any `[data-theme]` element so a region can pin its theme.
- **v3.1.2 (2026-09-28):** Vouch button in rows says "Add" below 768px (4.2.3). Title detail follows 4.2.2's order for now; the conflict with 5.7 is open question 9.
- **v3.1.1 (2026-09-28):** `/styleguide` patterns (14) are added step by step as each build step builds them; step 0 covers foundations and every Section 4 component in every state.
- **v3.1 (2026-09-27):** `title-l` becomes the big editorial page title: 56px (44px step-down), line height 0.92, tracking -0.025em, with spacing rules (3.2.2).
- **v3.0 (2026-09-27): Editorial.** A new visual language: calm, modern, minimal. Behavior, patterns, content rules, and accessibility requirements are unchanged, and section numbers are preserved so the product requirements still resolve.
  - **Breaking:** new palette (paper, ink, graphite, one cobalt accent, muted people tones clay, ochre, moss, plum); `--border` split into `--border-subtle` and `--border-strong`; removed `--highlight`, `--on-accent`, `--shadow-color`, `--radius-input`, and the v2 accent primitives; added `--action-hover`, `--action-text`, `--action-wash`, `--on-action`, `--surface-hover`, `--surface-pressed`, `--people-1` to `--people-4`, `--on-people`, `--poster-edge`, `--radius-control`, `--radius-device`.
  - Type: Instrument Serif (24px and up) and Inter replace Fraunces, Figtree, and Gochi Hand. New tokens `display-m`, `quote`, `card-title`, `overline`.
  - Shape and depth: 1px hairlines and soft shadows replace 2px ink borders and hard offset shadows. Smaller radii for controls; pills only for chips, avatars, badges, and the composer.
  - Icons: Phosphor `regular` instead of `bold`.
  - Components restyled; the Sticker becomes the Milestone moment (4.1.20); grid rec cards lose their card box so posters lead; friends' notes become quotes; empty states drop illustration.
  - Motion: quieter and shorter; no bounce or overshoot.
  - Contrast re-verified by computation for every pairing in both themes (3.1.3).
- **v2.1 (2026-09-27):** Added conversations, mentions, spoilers, and Activity.
  - Glossary: conversation, comment, mention, activity, spoiler; clarified note vs. comment.
  - Components: Comment (4.2.10), Composer with mention autocomplete (4.2.11), Spoiler cover (4.2.12), Activity item (4.2.13); comment count on grid cards; Activity bell in the top bar.
  - Patterns: 5.17 Conversations, mentions, and activity; mention and conversation notification rules (5.13); conversation privacy (5.14); conversation preview on title detail (5.7).
  - Icons: `ChatCircle`, `At`, `EyeSlash`, `PaperPlaneRight`. Microcopy for conversations.
- **v2.0 (2026-09-27):** Rebuilt as a full design system.
  - Added UX principles mapped to Nielsen's heuristics and Laws of UX, a product glossary, token tiers, an elevation model, a universal interaction-state contract, and touch, pointer, and keyboard rules.
  - Expanded components with a consistent spec template; added Icon button, Link, Textarea, Checkbox, Switch, Badge, Menu, Dialog, Tooltip, Banner, Error state, Visibility line, App bars, and Robot guess card.
  - Added the pattern library: navigation and IA, joining a group, sign-in, the log flow, search, filtering, title detail, groups, forms, feedback, destructive actions, screen states, notifications, privacy, help.
  - Added content design, WCAG 2.2 criteria and testing protocol, iOS and responsive rules, performance budgets, i18n readiness, definitions of done, UX metrics, and governance.
  - Verified contrast by computation. Found that accent fills fail 3:1 non-text contrast on paper; made the 2px border mandatory on accent-filled elements and changed the robot guess border from lilac to dashed `--border`.
  - **Breaking:** `--ease` renamed to `--ease-standard`; `--dur-slow` is now 320ms (sheets), and marketing entrances use the new `--dur-expressive` (500ms). Added `--scrim`, `--radius-poster`, `--radius-sheet`, focus and target tokens, layout widths, and new layer tokens.
- **v1.1:** Added Phosphor icons, genre-based poster tinting, and dark mode readiness.
- **v1.0:** Initial system extracted from the marketing page spec.
