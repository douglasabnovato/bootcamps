import { describe, expect, it } from "vitest";
import html from "../../../index.html?raw";
import { eventosCompletos as events } from "../../entities/event/api/eventosCompletos";
import type { BootcampEvent } from "../../entities/event/model/types";
import {
  capaDoPrimeiroCard,
  contarCascasDaHome,
  contarPreloadsDaHome,
  jsonLdDoEvento,
  montarPagina404,
  montarPaginaDoEvento,
  montarPaginaInicial,
  primeiroCard,
  resumir,
  semExtrasDaHome,
} from "./prerender";

const porSlug = (slug: string) => events.find((e) => e.slug === slug) as BootcampEvent;
const nos = (e: BootcampEvent) => jsonLdDoEvento(e)["@graph"] as Record<string, unknown>[];

describe("resumir", () => {
  it("mantém texto curto e corta o longo na palavra, com reticências", () => {
    expect(resumir("Texto curto.")).toBe("Texto curto.");
    const longo = resumir("palavra ".repeat(40), 30);
    expect(longo.length).toBeLessThanOrEqual(30);
    expect(longo.endsWith("…")).toBe(true);
  });
});

describe("jsonLdDoEvento", () => {
  it("formação sem edições vira Course com a instituição", () => {
    const [no] = nos(porSlug("42-sp"));
    expect(no["@type"]).toBe("Course");
    expect(no.provider).toMatchObject({ "@type": "Organization", name: "42 São Paulo" });
  });

  it("evento com edições vira um Event por edição, com data completa quando existe", () => {
    const capivara = nos(porSlug("capivara-tech-juiz-de-fora"));
    expect(capivara.every((n) => n["@type"] === "Event")).toBe(true);
    expect(capivara.map((n) => n.startDate)).toEqual(["2026-06-27", "2026-10-31"]);
    expect(capivara[0].location).toMatchObject({ "@type": "Place", address: "Juiz de Fora (MG)" });
  });

  it("edição sem data usa o ano", () => {
    expect(nos(porSlug("codexperience")).map((n) => n.startDate)).toEqual(["2023", "2024", "2025"]);
  });
});

describe("montarPaginaDoEvento", () => {
  it.each(events.map((e) => [e.slug, e] as const))("%s: título, metatags, canonical e JSON-LD próprios", (slug, evento) => {
    const pagina = montarPaginaDoEvento(html, evento);
    const url = `https://bootcamps-dun.vercel.app/event/${slug}`;
    expect(pagina).toContain(`<link rel="canonical" href="${url}"`);
    expect(pagina).toContain(`<meta property="og:url" content="${url}"`);
    expect(pagina).not.toContain("<title>Eventos | learnTECH</title>");
    const json = pagina.match(/<script type="application\/ld\+json">(.+?)<\/script>/)?.[1];
    expect(() => JSON.parse(json ?? "")).not.toThrow();
    expect(pagina.match(/<script type="application\/ld\+json">/g)).toHaveLength(1);
  });

  it("põe no head o modulepreload dos pedaços só desta página, como o content do evento (R19 da Esp UX/UI do item 41)", () => {
    const evento = porSlug("42-sp");
    const pagina = montarPaginaDoEvento(html, evento, ["/assets/42-sp-AbCd1234.js"]);
    const head = pagina.slice(0, pagina.indexOf("</head>"));
    expect(head).toContain('<link rel="modulepreload" href="/assets/42-sp-AbCd1234.js" />');
    expect(montarPaginaDoEvento(html, evento)).not.toContain("42-sp-");
  });

  it("escapa aspas e < nos textos", () => {
    const evento = { ...porSlug("42-sp"), title: 'A "B" <c>', description: "x </script> y" };
    const pagina = montarPaginaDoEvento(html, evento);
    expect(pagina).toContain("<title>A &quot;B&quot; &lt;c&gt; | learnTECH</title>");
    expect(pagina).not.toContain("x </script> y");
  });
});

describe("montarPagina404", () => {
  it("pede noindex e tira o canonical", () => {
    const pagina = montarPagina404(html);
    expect(pagina).toContain('<meta name="robots" content="noindex" />');
    expect(pagina).not.toContain('rel="canonical"');
    expect(pagina).not.toContain("modulepreload");
  });

  it("leva o modulepreload do NotFound quando recebe o pedaço (bootcamps#108)", () => {
    const pagina = montarPagina404(html, ["/assets/NotFound-AbCd1234.js"]);
    expect(pagina.match(/<link rel="modulepreload" href="\/assets\/NotFound-AbCd1234\.js" \/>/g)).toHaveLength(1);
    expect(pagina.indexOf("NotFound-AbCd1234")).toBeLessThan(pagina.indexOf("</head>"));
  });
});

describe("montarPaginaInicial (#73)", () => {
  const evento = (slug: string, status: BootcampEvent["status"], coverImage: string) =>
    ({ ...events[0], id: slug, slug, status, coverImage }) as BootcampEvent;

  it("o 1º card é o 1º concluído; sem concluído, a 1ª meta; com a lista vazia, nenhum", () => {
    const lista = [
      evento("a", "desejado", "https://x/a.webp"),
      evento("b", "concluido", "https://x/b.webp"),
      evento("c", "concluido", "https://x/c.webp"),
    ];
    expect(primeiroCard(lista)?.slug).toBe("b");
    expect(capaDoPrimeiroCard(lista)).toBe("https://x/b.webp");
    expect(capaDoPrimeiroCard([evento("a", "desejado", "https://x/a.webp")])).toBe("https://x/a.webp");
    expect(capaDoPrimeiroCard([])).toBeUndefined();
  });

  it("põe 1 script no head que cria o preload da capa, com prioridade alta, só sem filtro na URL", () => {
    const capa = capaDoPrimeiroCard(events) as string;
    expect(capa.startsWith("https://")).toBe(true);
    const saida = montarPaginaInicial(html, events);
    expect(contarPreloadsDaHome(saida)).toBe(1);
    const [script = ""] = saida.match(/<script data-lcp-preload>[\s\S]*?<\/script>/) ?? [];
    expect(script).toContain(JSON.stringify(capa));
    expect(script).toContain('l.fetchPriority="high"');
    expect(script).toContain("if(!location.search)");
    expect(saida.indexOf(script)).toBeLessThan(saida.indexOf("</head>"));
  });

  it("o script cria o preload no / e não cria com ?status= ou ?q=", () => {
    const [, corpo = ""] = montarPaginaInicial(html, events).match(/<script data-lcp-preload>([\s\S]*?)<\/script>/) ?? [];
    const rodar = (search: string) => {
      const criados: Record<string, string>[] = [];
      const documento = {
        createElement: () => ({}) as Record<string, string>,
        head: { appendChild: (l: Record<string, string>) => criados.push(l) },
      };
      new Function("location", "document", corpo)({ search }, documento);
      return criados;
    };
    const [l] = rodar("");
    expect(l).toMatchObject({ rel: "preload", as: "image", fetchPriority: "high", href: capaDoPrimeiroCard(events) });
    expect(rodar("?status=desejado")).toHaveLength(0);
    expect(rodar("?q=zzz")).toHaveLength(0);
  });

  it("é idempotente: montar 2 vezes dá 1 preload, e tirar o preload devolve o html original", () => {
    const uma = montarPaginaInicial(html, events);
    expect(montarPaginaInicial(uma, events)).toBe(uma);
    expect(semExtrasDaHome(uma)).toBe(html);
  });

  it("as páginas de evento e a 404 montadas de um index.html já com o preload ficam sem ele", () => {
    const comPreload = montarPaginaInicial(html, events);
    expect(contarPreloadsDaHome(montarPaginaDoEvento(semExtrasDaHome(comPreload), events[0]))).toBe(0);
    expect(contarPreloadsDaHome(montarPagina404(semExtrasDaHome(comPreload)))).toBe(0);
  });

  it("sem nenhum evento, devolve o html sem preload", () => {
    expect(montarPaginaInicial(html, [])).toBe(html);
  });
});

describe("casca da home (#73)", () => {
  const casca = '<div class="grade"><img src="https://x/capa.webp" fetchpriority="high"/></div><!--$--><p>ok</p><!--/$-->';

  /* Roda o script da casca num documento falso: devolve o que foi para o #root. */
  const rodar = (pagina: string, pathname: string, search: string) => {
    const [, corpo = ""] = pagina.match(/<script data-casca-home>([\s\S]*?)<\/script>/) ?? [];
    const conteudo = { marca: "conteudo-do-template" };
    const root: { filhos: unknown[]; replaceChildren: (c: unknown) => void } = { filhos: [], replaceChildren: (c) => root.filhos.push(c) };
    const documento = {
      getElementById: (id: string) => (id === "root" ? root : null),
      currentScript: { previousElementSibling: { content: conteudo } },
    };
    new Function("location", "document", corpo)({ pathname, search }, documento);
    return root.filhos;
  };

  it("põe a casca num <template> logo depois do #root, com 1 script que a move", () => {
    const pagina = montarPaginaInicial(html, events, casca);
    expect(contarCascasDaHome(pagina)).toBe(1);
    expect(pagina.replace(/\r\n/g, "\n")).toContain(
      `<div id="root"></div>\n    <template data-casca-home>${casca}</template><script data-casca-home>`,
    );
    expect(contarPreloadsDaHome(pagina)).toBe(1);
  });

  it("o script move a casca para o #root só na home sem filtro", () => {
    const pagina = montarPaginaInicial(html, events, casca);
    expect(rodar(pagina, "/", "")).toEqual([{ marca: "conteudo-do-template" }]);
    expect(rodar(pagina, "/", "?status=desejado")).toEqual([]);
    expect(rodar(pagina, "/", "?q=zzz")).toEqual([]);
    expect(rodar(pagina, "/event/42-sp", "")).toEqual([]);
  });

  it("é idempotente, e tirar os extras devolve o html original", () => {
    const uma = montarPaginaInicial(html, events, casca);
    expect(montarPaginaInicial(uma, events, casca)).toBe(uma);
    expect(contarCascasDaHome(montarPaginaInicial(uma, events, casca))).toBe(1);
    expect(semExtrasDaHome(uma)).toBe(html);
  });

  it("as páginas de evento e a 404 montadas de um index.html já com a casca ficam sem ela", () => {
    const comCasca = montarPaginaInicial(html, events, casca);
    expect(contarCascasDaHome(montarPaginaDoEvento(semExtrasDaHome(comCasca), events[0]))).toBe(0);
    expect(contarCascasDaHome(montarPagina404(semExtrasDaHome(comCasca)))).toBe(0);
  });

  it("sem casca, só o preload; casca que fecha <script> ou <template> falha alto", () => {
    expect(contarCascasDaHome(montarPaginaInicial(html, events))).toBe(0);
    expect(() => montarPaginaInicial(html, events, "<div></div><script>x()</script>")).toThrow(/não pode fechar/);
    expect(() => montarPaginaInicial(html, events, "<template></template>")).toThrow(/não pode fechar/);
  });
});
