# Handpick — UI/UX Design Standards
# These standards are NON-NEGOTIABLE. Every screen must meet them.

## Core philosophy
- Simple language everywhere. If a user has to think about what a word means, rewrite it.
- Photo first. Work photos are the first thing seen on every card and profile. Never text first.
- Mobile first. Design every screen for 390px width. Desktop is an enhancement.
- Trust visible. Badges, ratings, location — all shown on the search card, not hidden inside profiles.
- No hidden costs. Price, duration, surcharges shown before the booking step. Zero surprises.

## Visual identity
- Primary: Deep blue #1B6CA8 — trust, professionalism
- Success/guarantee: Emerald #1D7A4F — Satisfaction Guarantee badge, confirmed states
- New provider: Purple #5B4DA0 — New & Verified badge
- Discounted calendar day: Green #16A34A
- Premium calendar day: Amber #D97706
- Background: White #FFFFFF with gray-50 (#F9FAFB) for page backgrounds
- Cards: White background, subtle shadow (shadow-sm), rounded-xl corners
- Text: Gray-900 for headings, Gray-600 for body, Gray-400 for hints
- Never use more than 2 colors on any single component

## Typography
- Font: System font stack (Inter if available, otherwise system-ui)
- Headings: font-semibold, never font-bold in body copy
- Body: text-sm (14px) on mobile, text-base (16px) on desktop
- Labels: text-xs (12px), uppercase tracking-wide for section labels
- Two weights only: 400 regular, 600 semibold. Never 700 or 800.

## Component standards
- Buttons: rounded-lg, minimum 44px height for touch targets, never rounded-full except pills
- Cards: rounded-xl, no border by default, shadow-sm hover:shadow-md transition
- Inputs: rounded-lg, border-gray-200, focus:border-blue-500 focus:ring-2 focus:ring-blue-100
- Badges: rounded-full, text-xs font-medium, never all-caps
- Animations: Framer Motion for mount, route, reveal, layout, and gesture motion. CSS transitions are allowed for simple hover/focus color, opacity, and transform feedback. Fade-in on mount (opacity 0→1, y 8→0, 0.2s ease). Card hover lift (y -2px, 0.15s). No bounce, no spring, nothing flashy.
- Glassmorphism: Use ONLY on floating elements (nav on scroll, modals, sticky CTAs). bg-white/80 backdrop-blur-sm.

## Spacing
- Page max-width: 1280px, centered, px-4 on mobile px-6 on tablet px-8 on desktop
- Section spacing: space-y-16 between major sections on homepage
- Card grids: gap-4 on mobile, gap-6 on desktop
- Internal card padding: p-4 on mobile, p-6 on desktop

## Photography and images
- Provider work photos: aspect-[4/3] object-cover, rounded-lg
- Profile photos: aspect-square, rounded-full, ring-2 ring-white
- Always show a skeleton loader while images load
- Broken image fallback: gray-100 background with camera icon centered

## What NOT to do (ever)
- No gradients except subtle gray overlays on images
- No drop shadows larger than shadow-md
- No animations longer than 300ms
- No more than 3 pieces of information on a single line
- No modals for simple confirmations — use inline feedback
- No placeholder text that says "Coming soon"
- No lorem ipsum anywhere in the codebase
- No generic stock photos — every image should be a real work photo or a neutral gray placeholder
- No dark mode in the pilot — light mode only, designed to perfection
- No serif fonts
- No centered body text (only headings center on marketing sections)

## Page-specific rules

### Homepage hero
- Headline max 8 words. Subheadline max 15 words.
- Search bar is the hero's primary action — visually dominant, not an afterthought
- Hero background: white. No gradients. No hero images. The work photos below carry the visual weight.

### Search results / browse page
- List view only (no map in pilot)
- Cards in a 1-column list on mobile, 2-column grid on desktop (max 3-column on very wide)
- Each card: work photo (top, aspect-[4/3]), then all info below — name, specialty, rating, price, badges
- Filter bar sticky at top on scroll

### Provider profile
- Sticky "Book now" button at bottom on mobile (safe-area-inset-bottom)
- Portfolio in a masonry-style grid: 2 columns mobile, 3 columns desktop
- Service menu items: clean list, not a table. Price right-aligned on same line as service name.

### Booking flow
- One action per screen. Never ask for two decisions on the same step.
- Progress indicator showing which step they're on (Step 2 of 5)
- Back button always visible
- Confirmation page: celebratory but simple — green checkmark, summary, stylist contact info

### Dashboard (provider)
- Sidebar navigation on desktop, bottom tab bar on mobile
- Stat cards at top: 4 numbers in a 2x2 grid on mobile, 4-in-a-row on desktop
- Calendar: full month view, dates as clickable cells, color fill shows status

### Admin panel
- Data-dense, functional. Not pretty — efficient.
- Tables with zebra striping (gray-50 alternating rows)
- Action buttons (Approve / Reject / Feedback) always visible on each row, not in a dropdown
