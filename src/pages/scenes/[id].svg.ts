import type { APIRoute, GetStaticPaths } from 'astro';
import { experimental_AstroContainer as AstroContainer } from 'astro/container';
import SceneSvg from '../../components/SceneSvg.astro';
import { palettes, SCENE_VARIANTS, type SceneName } from '../../lib/scene';

export const getStaticPaths = (() =>
  (Object.keys(palettes) as SceneName[]).flatMap((name) =>
    Array.from({ length: SCENE_VARIANTS }, (_, seed) => ({ params: { id: `${name}-${seed}` }, props: { name, seed } })),
  )) satisfies GetStaticPaths;

export const GET: APIRoute = async ({ props }) => {
  const container = await AstroContainer.create();
  const svg = await container.renderToString(SceneSvg, {
    props: { name: props.name, seed: props.seed, standalone: true, calm: true },
  });
  return new Response(svg.replace(/<!--[\s\S]*?-->/g, '').trim(), {
    headers: { 'Content-Type': 'image/svg+xml' },
  });
};
