# 24. Styling

## 1. Executive Summary

This document specifies the design system, CSS architecture, Tailwind CSS 4 design tokens, color palettes, dark/light theme implementations, and responsive styling rules for the **ReckonBot V2X Web Dashboard**.

---

## 2. Design Tokens & Color Palette

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Curated Color Tokens                            │
├─────────────────────┬──────────────────┬───────────────────────────────┤
│ Token Name          │ Hex Value        │ Semantic Role                 │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ `bg-primary-dark`   │ `#0F172A` (Slate)│ Dark Mode Background          │
│ `bg-card-dark`      │ `#1E293B` (Slate)│ Card and Panel Background     │
│ `brand-accent`      │ `#0284C7` (Sky)  │ Primary CTA & Active States   │
│ `status-normal`     │ `#10B981` (Emrld)│ Safe Mode / Unrestricted PWM  │
│ `status-warning`    │ `#F59E0B` (Amber)│ Zone Warning / Stale Data     │
│ `status-restricted` │ `#EF4444` (Red)  │ Geofence Restricted Zone / Stop│
│ `text-primary`      │ `#F8FAFC` (White)│ Primary High-Contrast Text    │
│ `text-muted`        │ `#94A3B8` (Slate)│ Secondary Labels & Subtitles  │
└─────────────────────┴──────────────────┴───────────────────────────────┘
```

---

## 3. Tailwind CSS 4 Setup & Typography

```css
@import "tailwindcss";

@layer base {
  body {
    font-family: 'Inter', system-ui, -apple-system, sans-serif;
    @apply bg-slate-900 text-slate-100 antialiased;
  }
}

@layer components {
  .gauge-arc {
    transition: stroke-dashoffset 300ms ease-in-out;
  }
  
  .touch-control-btn {
    @apply flex items-center justify-center rounded-xl bg-slate-800 p-4 
           text-white shadow-lg transition-all duration-150 active:scale-95 
           active:bg-sky-600 hover:bg-slate-700 border border-slate-700;
  }

  .e-stop-btn {
    @apply flex items-center justify-center rounded-xl bg-rose-600 p-4 
           text-white font-bold tracking-wide shadow-red-500/30 shadow-lg 
           transition-all duration-150 active:scale-95 active:bg-rose-700 hover:bg-rose-500;
  }
}
```

---

## 4. Responsive Breakpoint Strategy

```text
┌────────────────────────────────────────────────────────────────────────┐
│                        Responsive Layout Matrix                        │
├─────────────────────┬──────────────────┬───────────────────────────────┤
│ Viewport            │ Breakpoint       │ Grid / Layout Behavior        │
├─────────────────────┼──────────────────┼───────────────────────────────┤
│ Mobile Portrait     │ `< 768px`        │ Single-column stacked (1 col) │
│ Tablet              │ `768px – 1024px` │ 2-Column Grid                 │
│ Desktop / Monitor   │ `> 1024px`       │ 3-Column Ops Center Layout    │
└─────────────────────┴──────────────────┴───────────────────────────────┘
```

---

## 5. Related Documentation

- [21_Frontend_Architecture.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/21_Frontend_Architecture.md) — Frontend React architecture.
- [22_UI_UX_Guidelines.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/22_UI_UX_Guidelines.md) — UI interaction rules.
- [23_State_Management.md](file:///e:/Projects/Full%20Stack%20Project/2026/ReckonBot/Docs/23_State_Management.md) — Zustand store state.
