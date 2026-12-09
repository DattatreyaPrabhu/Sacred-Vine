# Sacred Vine

Website for Sacred Vine, a plant dieta retreat in the Peruvian Amazon.
Built with **Astro** and **Tailwind CSS**, deployed on **Netlify**.

## Develop

```bash
npm install
npm run dev       # http://localhost:4321
npm run build     # builds to dist/ and creates the search index
npm run preview   # serve the production build (search works here)
```

## Structure

| Path | What it is |
| --- | --- |
| `src/config.ts` | Contact details, WhatsApp number, location (**placeholders, update these first**) |
| `src/i18n/ui.ts` | Navigation and shared English/Spanish strings |
| `src/pages/[...lang]/*.astro` | Every page. English at `/page`, Spanish at `/es/page`. Copy for both languages sits at the top of each file |
| `src/components/` | Header, menu, footer, hero, search, WhatsApp button, lightbox |
| `src/components/Scene.astro` | Media slot: placeholder scene now, real photo or video later |
| `src/scripts/app.ts` | Smooth scroll, animations, menu, search, forms, lightbox |
| `src/styles/global.css` | Design tokens (colours, fonts, easing) and shared styles |

## Replacing placeholders with real media

Placeholder visuals are generated rainforest scenes labelled "Placeholder". To use real media,
put the files in `public/media/` and pass them to `Scene`:

```astro
<Scene src="/media/maloca.jpg" alt="The maloca at dusk" />
<Scene video="/media/hero.mp4" poster="/media/hero.jpg" />
```

The home page hero film is in `src/pages/[...lang]/index.astro` (see the comment there).
Films on the Films page take a YouTube or Vimeo embed URL in the `films` list in `films.astro`.

## Forms (Netlify Forms)

Two forms: `application` (on `/apply`) and `enquiry` (on `/contact`). In the Netlify dashboard:
**Forms → Enable form detection**, then redeploy. Set up email notifications under
**Forms → Form notifications**.

## Search

Search is powered by [Pagefind](https://pagefind.app). The index is built after `astro build`,
so search only works on the built site (`npm run preview` or Netlify), not in `npm run dev`.
Press `⌘K` / `Ctrl+K` to open it.
