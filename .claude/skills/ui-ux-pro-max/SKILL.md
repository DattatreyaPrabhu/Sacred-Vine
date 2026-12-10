---
name: ui-ux-pro-max
description: Apply a rigorous UI/UX, accessibility, responsive-design, and interaction-quality process to Sacred Vine's website. Use when designing, reviewing, or fixing visitor-facing pages, components, forms, and navigation.
---

# UI/UX Pro Max — Sacred Vine

Use this skill to make the Sacred Vine experience clear, accessible, responsive, and trustworthy. It is a project-tailored guide: the repository's existing Golden Amazon Luxury design system remains authoritative for visual style.

## Start with the repository

Read `CLAUDE.md`, `README.md`, and `.claude/skills/golden-amazon-design/SKILL.md` before making UI changes. Inspect the relevant Astro page/component, shared styles, and existing interaction scripts. Reuse project components and tokens; do not replace the site's identity with a generic UI kit or add dependencies without approval.

## Work in priority order

1. **Visitor task and trust:** clarify what a visitor needs to know or do; keep the primary action obvious and avoid unsupported promises or invented details.
2. **Accessibility:** use semantic HTML, logical heading order, descriptive links and buttons, visible keyboard focus, useful image alternatives, and sufficient text contrast. Do not rely on color, hover, or animation alone to convey meaning.
3. **Navigation and forms:** preserve predictable routes and back behavior. Give controls visible labels, appropriate input types, clear inline errors and submission feedback. Preserve Netlify Forms' `form-name` fields and `bot-field` honeypot.
4. **Responsive layout:** start at mobile widths, reflow content naturally, keep text readable, prevent horizontal scrolling, and maintain comfortable touch targets. Do not disable browser zoom.
5. **Performance:** use existing optimized media conventions, lazy-load non-critical imagery, reserve image space, and avoid unnecessary client-side JavaScript in Astro.
6. **Motion and feedback:** use the established slow, contemplative motion system. Animate only when it clarifies cause and effect; prefer transform/opacity, keep controls usable during transitions, and respect reduced-motion preferences.
7. **Consistency:** keep English and Spanish experiences aligned, reuse shared components, and preserve the design tokens and visual patterns already in the repository.

## Review checklist

- [ ] The page's purpose and primary action are clear.
- [ ] All interactive controls work with keyboard and touch and have visible focus/pressed states.
- [ ] Icon-only controls have accessible names; decorative imagery is not announced as meaningful content.
- [ ] Body copy is readable, contrast is sufficient, and text can reflow at small widths and zoom.
- [ ] Forms have associated labels, useful error/success feedback, and retain the existing Netlify submission conventions.
- [ ] No essential information depends solely on color, hover, autoplay, or motion.
- [ ] Reduced-motion users receive a complete, stable experience.
- [ ] There is no horizontal overflow, clipped content, or avoidable layout shift at mobile, tablet, and desktop sizes.
- [ ] Safety information remains easy to find and is not diluted by conversion-focused design.
- [ ] Build and visual checks follow `.claude/skills/golden-amazon-design/SKILL.md`.

## Searchable upstream resources

The full upstream UI/UX Pro Max package includes a searchable design/UX dataset and Python scripts; those are not vendored in this repo. Do not imply that its search CLI or catalogs are available locally. Consult the upstream project when its broader dataset is needed: [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill). Its documented installer is `npx -y skills add nextlevelbuilder/ui-ux-pro-max-skill --skill ui-ux-pro-max -y`; ask before using it to install or replace files in this repository.
