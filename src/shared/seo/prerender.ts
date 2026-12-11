/* prerender.ts — HTML próprio por evento, gerado depois do `vite build` (issue #71).
 *
 * Buscadores e prévias de link (WhatsApp, LinkedIn) leem só o HTML inicial. Cada evento ganha
 * dist/event/<slug>/index.html: o index.html do build com título, descrição, Open Graph, canonical e
 * JSON-LD do próprio evento. O React carrega por cima, igual às outras rotas.
 *
 * Funções puras (testadas em prerender.test.ts); quem grava os arquivos é scripts/prerender.mjs.
 * Este módulo só usa `import type`, para o Node rodar o .ts direto (remoção de tipos).
 */
import type { BootcampEvent, BootcampEventCard, EventEdition } from "../../entities/event/model/types";

export const SITE_URL = "https://bootcamps-dun.vercel.app";

export const urlDoEvento = (slug: string) => `${SITE_URL}/event/${slug}`;

const escapar = (texto: string) => texto.replace(/&/g, "&amp;").replace(/"/g, "&quot;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

/* Descrição curta para metatags: buscadores cortam por volta de 160 caracteres. */
export function resumir(texto: string, limite = 160): string {
  const limpo = texto.replace(/\s+/g, " ").trim();
  if (limpo.length <= limite) return limpo;
  const corte = limpo.slice(0, limite - 1);
  return `${corte.slice(0, corte.lastIndexOf(" ")).replace(/[,;:.\s]+$/, "")}…`;
}

const ehDataIso = (valor?: string) => !!valor && /^\d{4}-\d{2}-\d{2}/.test(valor);

const eventoDaEdicao = (evento: BootcampEvent, edicao: EventEdition) => ({
  "@type": "Event",
  name: edicao.numero ? `${evento.title} ${edicao.year} (${edicao.numero}ª edição)` : `${evento.title} ${edicao.year}`,
  description: resumir(edicao.highlight || evento.description, 300),
  /* Sem data completa, o ano (ISO 8601 reduzido) mantém o tipo certo; só a data completa habilita o resultado rico do Google. */
  startDate: ehDataIso(edicao.data) ? edicao.data : edicao.year,
  eventStatus: "https://schema.org/EventScheduled",
  eventAttendanceMode: "https://schema.org/OfflineEventAttendanceMode",
  location: {
    "@type": "Place",
    name: edicao.local?.nome ?? evento.institution,
    address: edicao.local?.cidade ?? "Brasil",
  },
  image: [edicao.image || evento.coverImage],
  organizer: { "@type": "Organization", name: evento.institution, url: evento.content.officialLink || undefined },
  url: urlDoEvento(evento.slug),
});

/**
 * Dados estruturados: cada edição (evento com edições, como Minas Summit e CodeXperience) vira um `Event`;
 * formações sem edição (bootcamps, cursos) viram `Course`, com a instituição como provedora.
 */
export function jsonLdDoEvento(evento: BootcampEvent): Record<string, unknown> {
  const comData = (evento.content.editions ?? []).filter((e) => ehDataIso(e.data) || /^\d{4}$/.test(e.year));
  const curso = {
    "@type": "Course",
    name: evento.title,
    description: resumir(evento.description, 300),
    provider: { "@type": "Organization", name: evento.institution, sameAs: evento.content.officialLink || undefined },
    image: evento.coverImage,
    inLanguage: "pt-BR",
    url: urlDoEvento(evento.slug),
  };
  const nos = comData.length ? comData.map((e) => eventoDaEdicao(evento, e)) : [curso];
  return { "@context": "https://schema.org", "@graph": nos };
}

/* Troca o content de uma metatag (aceita a tag quebrada em várias linhas); falha alto se ela sumir do index.html. */
function trocarMeta(html: string, atributo: "name" | "property", nome: string, valor: string): string {
  const re = new RegExp(`(<meta\\s+${atributo}="${nome}"\\s+content=")[^"]*(")`);
  if (!re.test(html)) throw new Error(`prerender: <meta ${atributo}="${nome}"> não encontrada no index.html`);
  return html.replace(re, `$1${escapar(valor)}$2`);
}

function trocarCanonical(html: string, url: string): string {
  const re = /(<link\s+rel="canonical"\s+href=")[^"]*(")/;
  if (!re.test(html)) throw new Error('prerender: <link rel="canonical"> não encontrado no index.html');
  return html.replace(re, `$1${url}$2`);
}

/* JSON dentro de <script>: "<" vira < para nenhum texto fechar a tag. */
const jsonParaScript = (dados: unknown) => JSON.stringify(dados).replace(/</g, "\\u003c");

/* preloads: os pedaços de JavaScript que só esta página usa, como o content do evento (ADR 15): sem o modulepreload, o
   content só é pedido depois que o pedaço do Detail baixa e monta (a cascata da R19 da Esp UX/UI do item 41). */
export function montarPaginaDoEvento(html: string, evento: BootcampEvent, preloads: string[] = []): string {
  const url = urlDoEvento(evento.slug);
  const descricao = resumir(evento.description);
  let saida = html.replace(/<title>[^<]*<\/title>/, `<title>${escapar(evento.title)} | learnTECH</title>`);
  saida = trocarMeta(saida, "name", "description", descricao);
  saida = trocarMeta(saida, "property", "og:title", `${evento.title} — Bootcamps learnTECH`);
  saida = trocarMeta(saida, "property", "og:description", descricao);
  saida = trocarMeta(saida, "property", "og:url", url);
  saida = trocarMeta(saida, "property", "og:image", evento.coverImage);
  saida = trocarCanonical(saida, url);
  const extras = [
    `    <meta property="og:image:alt" content="${escapar(evento.altText)}" />`,
    `    <script type="application/ld+json">${jsonParaScript(jsonLdDoEvento(evento))}</script>`,
    ...preloads.map((href) => `    <link rel="modulepreload" href="${escapar(href)}" />`),
  ].join("\n");
  return saida.replace("</head>", `${extras}\n  </head>`);
}

/* 404.html: o próprio index.html (o React mostra o NotFound), com noindex e sem canonical. A Vercel serve com status 404.
   preloads: o pedaço do NotFound. O 404.html também responde a /event/<slug> sem página (o rewrite da Vercel não acha o
   index.html), e sem o modulepreload o NotFound só é pedido depois que o Detail baixa e monta (bootcamps#108). Fica só
   aqui, fora do index.html, então não entra no orçamento das rotas / e /event/. */
export function montarPagina404(html: string, preloads: string[] = []): string {
  if (!html.includes("</head>")) throw new Error("prerender: </head> não encontrado no index.html");
  const extras = [
    '    <meta name="robots" content="noindex" />',
    ...preloads.map((href) => `    <link rel="modulepreload" href="${escapar(href)}" />`),
  ].join("\n");
  return html
    .replace(/\s*<link\s+rel="canonical"[^>]*>/, "")
    .replace(/<title>[^<]*<\/title>/, "<title>Página não encontrada | learnTECH</title>")
    .replace("</head>", `${extras}\n  </head>`);
}

/* O 1º card da Home, o que tem a capa prioritária (o elemento do LCP no celular, bootcamps#73). A Home mostra primeiro o
   grupo "Concluídos" e, sem nenhum concluído, o "Metas de estudo", na ordem da lista. A Home e o prerender usam esta
   mesma função (R19 do Esp QA do #92, item 3), então a capa do preload é a do card marcado como prioritário. */
export function primeiroCard<T extends Pick<BootcampEvent, "status">>(eventos: T[]): T | undefined {
  return eventos.find((e) => e.status === "concluido") ?? eventos.find((e) => e.status === "desejado");
}

export function capaDoPrimeiroCard(eventos: BootcampEventCard[]): string | undefined {
  return primeiroCard(eventos)?.coverImage || undefined;
}

/* Marca do preload da home: um <script> curto no <head>, que só cria o preload quando a home abre sem filtro. Com
   ?status= ou ?q=, o 1º card é outro (ou não há card), e um preload fixo baixaria uma imagem sem uso (R19 do Esp QA do
   #92, item 1). Ele roda antes do bundle, então a imagem continua começando antes do JS montar a grade. */
const MARCA_PRELOAD = "data-lcp-preload";
const RE_PRELOAD = new RegExp(`\\s*<script ${MARCA_PRELOAD}>[\\s\\S]*?</script>`, "g");

/* Casca da home: o HTML da grade (src/app/prerender-home.tsx) num <template>, logo depois do #root, e um script que
   o põe no #root só na home sem filtro. Com ?status= ou ?q=, a grade certa é outra, então o #root fica vazio e o React
   monta do zero, como antes. O <template> é inerte: as imagens dele não baixam enquanto ele não vai para o #root. */
const MARCA_CASCA = "data-casca-home";
const ROOT_VAZIO = '<div id="root"></div>';
const RE_CASCA = new RegExp(`\\s*<template ${MARCA_CASCA}>[\\s\\S]*?</template><script ${MARCA_CASCA}>[\\s\\S]*?</script>`, "g");

/* Tira o preload e a casca da home, se houver. O prerender lê o dist/index.html, que numa 2ª rodada já os tem: sem
   isto, a home ficaria com 2 e as páginas de evento e a 404 ganhariam os da home (R19 do Esp QA do #92, item 2). */
export function semExtrasDaHome(html: string): string {
  return html.replace(RE_PRELOAD, "").replace(RE_CASCA, "");
}

/** Quantos preloads da home há no html (o prerender confere: 1 na home e 0 nas outras páginas). */
export function contarPreloadsDaHome(html: string): number {
  return (html.match(RE_PRELOAD) ?? []).length;
}

/** Quantos modulepreload do pedaço do content do evento (<slug>-<hash>.js) há no html. O prerender exige 1 em cada página
    de evento (sev 1 da R19 do Esp QA do item 41). */
export function contarPreloadsDoConteudo(html: string, slug: string): number {
  const re = new RegExp(`<link rel="modulepreload" href="/assets/${slug.replace(/[^a-z0-9-]/g, "")}-[A-Za-z0-9_-]{8}\\.js" />`, "g");
  return (html.match(re) ?? []).length;
}

/** Quantas cascas da home há no html (o prerender confere: 1 na home, se houver casca, e 0 nas outras páginas). */
export function contarCascasDaHome(html: string): number {
  return (html.match(RE_CASCA) ?? []).length;
}

/* index.html da home com o preload da capa do 1º card e, se vier, a casca com o HTML da grade.
   - O preload: sem ele, a imagem só é descoberta depois do JS (o Lighthouse marca "Request is discoverable in initial
     document: false"). A URL é absoluta, a mesma do <img>, então não baixa duas vezes.
   - A casca: sem ela, a capa só aparece depois do JS montar a grade (o "element render delay", cerca de 370 ms).
   Idempotente: rodar 2 vezes dá o mesmo html. */
export function montarPaginaInicial(html: string, eventos: BootcampEventCard[], casca = ""): string {
  let base = semExtrasDaHome(html);
  if (!base.includes("</head>")) throw new Error("prerender: </head> não encontrado no index.html");
  /* Mesma quebra de linha do arquivo (CRLF no Windows), para semExtrasDaHome devolver o html original. */
  const quebra = base.includes("\r\n") ? "\r\n" : "\n";
  if (casca) {
    if (!base.includes(ROOT_VAZIO)) throw new Error(`prerender: ${ROOT_VAZIO} não encontrado no index.html`);
    if (/<\/template>|<\/script>/i.test(casca)) throw new Error("prerender: a casca da home não pode fechar <template> nem <script>");
    const mover =
      `<script ${MARCA_CASCA}>if(location.pathname==="/"&&!location.search)` +
      `document.getElementById("root").replaceChildren(document.currentScript.previousElementSibling.content)</script>`;
    base = base.replace(ROOT_VAZIO, `${ROOT_VAZIO}${quebra}    <template ${MARCA_CASCA}>${casca}</template>${mover}`);
  }
  const capa = capaDoPrimeiroCard(eventos);
  if (!capa) return base;
  const url = jsonParaScript(capa);
  const script =
    `<script ${MARCA_PRELOAD}>if(!location.search){var l=document.createElement("link");` +
    `l.rel="preload";l.as="image";l.fetchPriority="high";l.href=${url};document.head.appendChild(l)}</script>`;
  return base.replace("</head>", `${script}${quebra}  </head>`);
}
