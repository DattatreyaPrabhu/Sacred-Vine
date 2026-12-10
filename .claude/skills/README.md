# Repo-local design skills

Claude Code loads these automatically in any session that uses this repository.

| Skill | What it's for | Source |
|---|---|---|
| `golden-amazon-design` | The Sacred Vine design system (palette, type, motion, photo style, content rules). **Always wins.** | This project |
| `frontend-design` | Distinctive, intentional visual design and typography | [Anthropic](https://github.com/anthropics/claude-plugins-official/tree/main/plugins/frontend-design) (Apache-2.0) |
| `impeccable` | Design direction, critique, audit, polish and animation, with sub-commands (`/impeccable audit`, `critique`, `polish`, `animate`…) | [pbakaus/impeccable](https://github.com/pbakaus/impeccable) (Apache-2.0) |
| `ui-ux-pro-max` | UX, accessibility and responsive rules, plus a searchable catalogue of styles, palettes, font pairings and UX guidelines (`scripts/search.py`) | [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill) (MIT) |

`frontend-design` and `ui-ux-pro-max` each have a `SACRED-VINE.md` with project-specific guidance that's read first.

Notes:
- The `impeccable` helper downloads its engine from the project's GitHub releases on first use (verified against `scripts/engine-checksums.txt`). If it can't, the skill falls back to reading the project files directly.
- `ui-ux-pro-max` search needs only Python 3: `python3 .claude/skills/ui-ux-pro-max/scripts/search.py "query" --domain style`.
- To update a skill, replace its folder with the newer upstream version and keep `SACRED-VINE.md`.
