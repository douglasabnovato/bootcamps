// Orçamento do JS inicial (issue #73): soma, em gzip, tudo o que carrega até o primeiro render de cada rota e falha
// acima do limite. Conta o <script type="module">, os <link rel="modulepreload"> e os pedaços que o script do head
// pré-carrega por rota (o preload-por-rota do vite.config.ts): a leitura estrita do critério (Decisões D-LT-73 e D-LT-73b, 11/12).
// Uso: npm run build && npm run orcamento
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { gzipSync } from "node:zlib";

const LIMITE_KB = Number(process.env.ORCAMENTO_JS_KB ?? 100);
const dist = process.argv[2] ?? "dist";

const html = readFileSync(join(dist, "index.html"), "utf8");
const comuns = [
  ...html.matchAll(/<script[^>]+type="module"[^>]+src="([^"]+)"/g),
  ...html.matchAll(/<link[^>]+rel="modulepreload"[^>]+href="([^"]+)"/g),
].map((m) => m[1]);

if (comuns.length === 0) {
  console.error("✖ nenhum script encontrado no index.html: rode o build antes");
  process.exit(1);
}

/* Cada rota do preload-por-rota vira um `if(<teste>){m([...])}` no script do head. O nome sai do teste, e não da
   ordem, e as duas rotas do critério 1 têm de estar lá: sem uma delas, o orçamento falha em vez de conferir só a outra
   (R19 da QA do #107). */
const ROTAS = [
  { nome: "home (/)", casa: (teste) => teste.includes('p==="/"') },
  { nome: "evento (/event/<slug>)", casa: (teste) => teste.includes("event") },
];
const achadas = [...html.matchAll(/if\((.*?)\)\{m\((\[[^\]]*\])\)\}/g)].map((m) => ({ teste: m[1], extras: JSON.parse(m[2]) }));
const porRota = ROTAS.map(({ nome, casa }) => {
  const daRota = achadas.filter((a) => casa(a.teste));
  if (daRota.length !== 1) {
    console.error(`✖ ${nome}: ${daRota.length} entradas no preload por rota do index.html (esperada 1); o orçamento não confere a rota`);
    process.exit(1);
  }
  return { nome, extras: daRota[0].extras };
});

const gzipKb = (src) => gzipSync(readFileSync(join(dist, src.replace(/^\//, "")))).length / 1024;

let falhou = false;
for (const { nome, extras } of porRota) {
  let total = 0;
  console.log(nome);
  for (const src of new Set([...comuns, ...extras])) {
    const kb = gzipKb(src);
    total += kb;
    console.log(`  ${kb.toFixed(1).padStart(6)} KB gzip  ${src}`);
  }
  const resumo = `JS até o primeiro render, ${nome}: ${total.toFixed(1)} KB gzip (limite ${LIMITE_KB} KB)`;
  // O critério da #73 vale para as duas rotas do critério 1, a home e a página de evento (D-LT-73b, 11/12).
  if (total > LIMITE_KB) {
    console.error(`✖ ${resumo}`);
    falhou = true;
  } else console.log(`✔ ${resumo}`);
}
if (falhou) process.exit(1);
