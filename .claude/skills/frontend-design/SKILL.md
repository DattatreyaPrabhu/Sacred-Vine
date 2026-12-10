---
name: frontend-design
description: Design and implement distinctive, polished frontend UI for Sacred Vine. Use when creating or reshaping Astro pages, components, layouts, or visual interactions.
---

# Frontend Design — Sacred Vine

Act as a thoughtful design lead: create clear, memorable interfaces grounded in this retreat's real subject matter, rather than assembling a generic template.

## Project context and precedence

Before visual work, read the root `CLAUDE.md`, `README.md`, and `.claude/skills/golden-amazon-design/SKILL.md`. The existing **Golden Amazon Luxury** design system is the source of truth for Sacred Vine. This skill adds design process guidance; it does not authorize changing the established brand, palette, typography, components, or motion language.

Use the existing Astro and Tailwind patterns, CSS tokens in `src/styles/global.css`, and components in `src/components/`. Avoid new dependencies and design tokens unless the owner approves them. Keep English and Spanish content in sync wherever both are provided.

## Design process

1. Identify the visitor's need and the page's primary action. Keep the experience calm, trustworthy, and easy to understand.
2. Before implementation, form a brief plan: information hierarchy, composition, responsive behavior, and how the existing brand system serves the content. Use real project context; do not invent retreat facts, testimonials, credentials, or outcomes.
3. Lead with the most relevant real imagery or message. Give content generous breathing room and a clear hierarchy. Use purposeful variation rather than repetitive card grids or decorative labels.
4. Implement with semantic HTML and existing Astro components. Reuse existing media, styles, and interactions before introducing new ones. Ensure primary actions say what happens when activated.
5. Critique the result against the request and this repository's design system; simplify anything ornamental that competes with the content.

## Visual and content principles

- Preserve the warm, elegant, spiritual, rainforest-at-golden-hour character and the established Bodoni Moda / Jost pairing.
- Keep the existing gold, forest, earth, ivory, and ruby tokens; do not introduce unrelated palettes, gradients, or fonts.
- Use motion sparingly and purposefully. Follow existing motion utilities and timings, and honor `prefers-reduced-motion`.
- Write concise, human, visitor-focused copy in a calm voice. Keep it respectful toward Amazonian traditions; avoid exoticizing language and medical or healing-outcome claims.
- Make screening and safety information clear and accessible. Do not obscure or soften contraindications.

## Quality checks

- Design mobile-first; verify narrow screens, tablet, and desktop without horizontal overflow.
- Preserve keyboard operation, logical focus order, visible focus states, semantic headings, descriptive image alt text, and accessible names for icon-only controls.
- Keep interactive targets comfortably touchable (at least 44px where practical), text readable, and contrast at WCAG AA.
- Ensure content and essential actions work without animation; avoid layout shifts and unnecessary JavaScript.
- Follow the repository's build and visual-review steps in `golden-amazon-design/SKILL.md` before finishing.

## Upstream reference

This repo-local skill is tailored to Sacred Vine and is not a verbatim copy of the upstream skill. See [Anthropic's frontend-design skill](https://github.com/anthropics/skills/tree/main/skills/frontend-design) for its upstream source and broader guidance.
