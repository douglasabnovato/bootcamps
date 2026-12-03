/* prerender.mjs — grava dist/event/<slug>/index.html para cada evento e dist/404.html (issue #71), e o preload da capa do 1º card no dist/index.html (#73).
   A lógica está em src/shared/seo/prerender.ts (testada); o Node 22 roda o .ts direto, sem compilar.
   Os eventos vêm de src/entities/event/api/events.data.ts, a cópia gerada da API (npm run copias).
   Uso: node scripts/prerender.mjs  (roda sozinho no npm run build) */
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { events } from "../src/entities/event/api/events.data.ts";
import { contarPreloadsDaHome, montarPagina404, montarPaginaDoEvento, montarPaginaInicial, semPreloadDaHome } from "../src/shared/seo/prerender.ts";

const DIST = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "dist");
/* Sem o preload da home: numa 2ª rodada, o dist/index.html já o tem (R19 do Esp QA do #92). */
const html = semPreloadDaHome(fs.readFileSync(path.join(DIST, "index.html"), "utf8"));

for (const evento of events) {
  const pasta = path.join(DIST, "event", evento.slug);
  fs.mkdirSync(pasta, { recursive: true });
  fs.writeFileSync(path.join(pasta, "index.html"), montarPaginaDoEvento(html, evento));
}
fs.writeFileSync(path.join(DIST, "404.html"), montarPagina404(html));
/* Por último: a home ganha o preload da capa do 1º card (bootcamps#73), sem afetar as páginas acima. */
fs.writeFileSync(path.join(DIST, "index.html"), montarPaginaInicial(html, events));

/* Conferência (R19 do Esp QA do #92, item 4): 1 preload na home e 0 nas páginas de evento e na 404; senão o build falha. */
const conferir = (arquivo, esperado) => {
  const n = contarPreloadsDaHome(fs.readFileSync(arquivo, "utf8"));
  if (n !== esperado) throw new Error(`prerender: ${n} preload(s) da home em ${path.relative(DIST, arquivo)}; o esperado é ${esperado}`);
};
conferir(path.join(DIST, "index.html"), 1);
conferir(path.join(DIST, "404.html"), 0);
for (const evento of events) conferir(path.join(DIST, "event", evento.slug, "index.html"), 0);

console.log(`prerender: ${events.length} páginas em dist/event/<slug>/index.html e dist/404.html`);
