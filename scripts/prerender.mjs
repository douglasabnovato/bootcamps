/* prerender.mjs — grava dist/event/<slug>/index.html para cada evento e dist/404.html (issue #71), e no dist/index.html
   o preload da capa do 1º card e a casca com o HTML da grade (#73).
   A lógica está em src/shared/seo/prerender.ts (testada); o Node 22 roda o .ts direto, sem compilar.
   Os eventos vêm de src/entities/event/api/events.data.ts, a cópia gerada da API (npm run copias).
   A casca vem de src/app/prerender-home.tsx, compilado aqui com o Vite (build SSR em node_modules/.prerender-ssr):
   as URLs de assets saem iguais às do build do navegador, então o React hidrata o mesmo HTML.
   Uso: node scripts/prerender.mjs  (roda sozinho no npm run build, depois do vite build) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import { build } from "vite";
import { events } from "../src/entities/event/api/events.data.ts";
import {
  contarCascasDaHome,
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

for (const evento of events) {
  const pasta = path.join(DIST, "event", evento.slug);
  fs.mkdirSync(pasta, { recursive: true });
  fs.writeFileSync(path.join(pasta, "index.html"), montarPaginaDoEvento(html, evento));
}
fs.writeFileSync(path.join(DIST, "404.html"), montarPagina404(html));

/* O HTML da grade da home (bootcamps#73). */
await build({
  root: RAIZ,
  logLevel: "warn",
  build: { ssr: "src/app/prerender-home.tsx", outDir: SSR, emptyOutDir: true, rollupOptions: { output: { entryFileNames: "prerender-home.mjs" } } },
});
const { renderizarHome } = await import(pathToFileURL(path.join(SSR, "prerender-home.mjs")).href);
const casca = await renderizarHome();

/* Por último: a home ganha o preload e a casca, sem afetar as páginas acima. */
fs.writeFileSync(path.join(DIST, "index.html"), montarPaginaInicial(html, events, casca));

/* Conferência (R19 do Esp QA do #92, item 4): o preload e a casca só na home; senão o build falha. */
const conferir = (arquivo, preloads, cascas) => {
  const texto = fs.readFileSync(arquivo, "utf8");
  const [p, c] = [contarPreloadsDaHome(texto), contarCascasDaHome(texto)];
  if (p !== preloads || c !== cascas) {
    throw new Error(`prerender: ${p} preload(s) e ${c} casca(s) da home em ${path.relative(DIST, arquivo)}; o esperado é ${preloads} e ${cascas}`);
  }
};
conferir(path.join(DIST, "index.html"), 1, casca ? 1 : 0);
conferir(path.join(DIST, "404.html"), 0, 0);
for (const evento of events) conferir(path.join(DIST, "event", evento.slug, "index.html"), 0, 0);

console.log(
  `prerender: ${events.length} páginas em dist/event/<slug>/index.html e dist/404.html; home com ${casca ? `casca de ${(casca.length / 1024).toFixed(1)} kB` : "sem casca (API configurada)"}`,
);
