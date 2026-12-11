/* prerender.mjs — grava dist/event/<slug>/index.html para cada evento e dist/404.html (issue #71), e no dist/index.html
   o preload da capa do 1º card e a casca com o HTML da grade (#73).
   A lógica está em src/shared/seo/prerender.ts (testada); o Node 22 roda o .ts direto, sem compilar.
   Os eventos vêm da cópia gerada da API (npm run copias): os cards de src/entities/event/api/events.data.ts e o content
   de cada um de src/entities/event/api/conteudo/<slug>.ts (ADR 15 do learntech-content).
   A casca vem de src/app/prerender-home.tsx, compilado aqui com o Vite (build SSR em node_modules/.prerender-ssr):
   as URLs de assets saem iguais às do build do navegador, então o React hidrata o mesmo HTML.
   Uso: node scripts/prerender.mjs  (roda sozinho no npm run build, depois do vite build) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import { events as cards } from "../src/entities/event/api/events.data.ts";
import {
  contarCascasDaHome,
  contarPreloadsDoConteudo,
  contarPreloadsDaHome,
  montarPagina404,
  montarPaginaDoEvento,
  montarPaginaInicial,
  semExtrasDaHome,
} from "../src/shared/seo/prerender.ts";

const RAIZ = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const DIST = path.join(RAIZ, "dist");
const SSR = path.join(RAIZ, "node_modules", ".prerender-ssr");

/* Sem o preload e a casca da home: numa 2ª rodada, o dist/index.html já os tem (R19 do Esp QA do #92). */
const html = semExtrasDaHome(fs.readFileSync(path.join(DIST, "index.html"), "utf8"));

/* A cópia local é dividida (ADR 15 do learntech-content): o card vem do events.data.ts, e o content de cada evento do
   conteudo/<slug>.ts. A página do evento (JSON-LD com edições e link oficial) precisa dos 2; a home, só dos cards. */
const CONTEUDO = path.join(RAIZ, "src", "entities", "event", "api", "conteudo");
const events = await Promise.all(
  cards.map(async (card) => {
    const arquivo = path.join(CONTEUDO, `${card.slug}.ts`);
    if (!fs.existsSync(arquivo))
      throw new Error(`prerender: falta o content de ${card.slug} em ${path.relative(RAIZ, arquivo)} (rode npm run copias)`);
    return { ...card, content: (await import(pathToFileURL(arquivo).href)).default };
  }),
);

/* O pedaço do content de cada evento (o Vite o nomeia <slug>-<hash>.js), para o modulepreload na página do evento: sem
   ele, o content só é pedido depois que o Detail baixa e monta (R19 da Esp UX/UI do item 41). Tem de haver exatamente 1:
   um slug igual ao nome de outro pedaço (como "utils") daria 2, e o build para. */
const ASSETS = fs.readdirSync(path.join(DIST, "assets"));
const pedacoDoConteudo = (slug) => {
  const achados = ASSETS.filter((n) => n.startsWith(`${slug}-`) && /^-[A-Za-z0-9_-]{8}\.js$/.test(n.slice(slug.length)));
  if (achados.length !== 1) throw new Error(`prerender: ${achados.length} pedaço(s) do content de ${slug} em dist/assets; o esperado é 1`);
  return `/assets/${achados[0]}`;
};

for (const evento of events) {
  const pasta = path.join(DIST, "event", evento.slug);
  fs.mkdirSync(pasta, { recursive: true });
  fs.writeFileSync(path.join(pasta, "index.html"), montarPaginaDoEvento(html, evento, [pedacoDoConteudo(evento.slug)]));
}
/* O pedaço do NotFound, para o modulepreload do 404.html (bootcamps#108). Tem de haver exatamente 1. */
const pedacosDoNotFound = ASSETS.filter((n) => /^NotFound-[A-Za-z0-9_-]{8}\.js$/.test(n));
if (pedacosDoNotFound.length !== 1)
  throw new Error(`prerender: ${pedacosDoNotFound.length} pedaço(s) do NotFound em dist/assets; o esperado é 1`);
fs.writeFileSync(path.join(DIST, "404.html"), montarPagina404(html, [`/assets/${pedacosDoNotFound[0]}`]));

/* O HTML da grade da home (bootcamps#73). */
await build({
  root: RAIZ,
  logLevel: "warn",
  build: {
    ssr: "src/app/prerender-home.tsx",
    outDir: SSR,
    emptyOutDir: true,
    rollupOptions: { output: { entryFileNames: "prerender-home.mjs" } },
  },
});
const { renderizarHome } = await import(pathToFileURL(path.join(SSR, "prerender-home.mjs")).href);
const casca = await renderizarHome();

/* Por último: a home ganha o preload e a casca, sem afetar as páginas acima. */
fs.writeFileSync(path.join(DIST, "index.html"), montarPaginaInicial(html, cards, casca));

/* Conferência (R19 do Esp QA do #92, item 4): o preload e a casca só na home; senão o build falha. */
const conferir = (arquivo, preloads, cascas) => {
  const texto = fs.readFileSync(arquivo, "utf8");
  const [p, c] = [contarPreloadsDaHome(texto), contarCascasDaHome(texto)];
  if (p !== preloads || c !== cascas) {
    throw new Error(
      `prerender: ${p} preload(s) e ${c} casca(s) da home em ${path.relative(DIST, arquivo)}; o esperado é ${preloads} e ${cascas}`,
    );
  }
};
conferir(path.join(DIST, "index.html"), 1, casca ? 1 : 0);
conferir(path.join(DIST, "404.html"), 0, 0);
for (const evento of events) conferir(path.join(DIST, "event", evento.slug, "index.html"), 0, 0);

/* Conferência do content (sev 1 da R19 do Esp QA do item 41): cada página de evento tem exatamente 1 modulepreload do
   pedaço do próprio evento; senão a cascata do detalhe volta sem nenhum teste vermelho. */
for (const evento of events) {
  const arquivo = path.join(DIST, "event", evento.slug, "index.html");
  const proprios = contarPreloadsDoConteudo(fs.readFileSync(arquivo, "utf8"), evento.slug);
  if (proprios !== 1)
    throw new Error(
      `prerender: ${proprios} modulepreload(s) do content de ${evento.slug} em ${path.relative(DIST, arquivo)}; o esperado é 1`,
    );
}

console.log(
  `prerender: ${events.length} páginas em dist/event/<slug>/index.html e dist/404.html; home com ${casca ? `casca de ${(casca.length / 1024).toFixed(1)} kB` : "sem casca (API configurada)"}`,
);
