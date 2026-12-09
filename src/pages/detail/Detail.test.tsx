/* Detail.test.tsx — as pílulas de links do evento têm alvo de toque de 44 px (bootcamps#90, C8).
 *
 * Renderiza a página de cada evento com links no servidor (react-dom/server, sem jsdom), como o Home.test.tsx, e lê as
 * classes de cada pílula. O min-h-11 (44 px) só vale porque a pílula é item de um contêiner flex: um <a> inline ignora
 * o min-height. Por isso o teste confere a classe e o pai.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eventosCompletos as events } from "../../entities/event/api/eventosCompletos";
import type { BootcampEvent } from "../../entities/event/model/types";
import { Detail } from "./Detail";

/* No servidor o useEffect não roda: o hook entrega o evento da vez já carregado. */
let atual: BootcampEvent | undefined;
vi.mock("../../entities/event/model/useEventBySlug", () => ({
  useEventBySlug: () => ({ event: atual, loading: false }),
}));

/* O Detail lê window.location.href para o og:url. */
beforeAll(() => vi.stubGlobal("window", { location: { href: "https://bootcamps.example/event/x" } }));
afterAll(() => vi.unstubAllGlobals());

const comLinks = events.filter((e) => (e.content.links?.length ?? 0) > 0);

const desescapar = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'");

function renderizar(evento: BootcampEvent) {
  atual = evento;
  return renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/event/${evento.slug}`]}>
      <Routes>
        <Route path="/event/:slug" element={<Detail />} />
      </Routes>
    </MemoryRouter>,
  );
}

type No = { tag: string; classes: string[]; href: string; filhos: No[] };
/* Só os elementos vazios do HTML: o React fecha o <path></path> e os outros do SVG (R19 do Esp QA do #97, item 1). */
const VAZIOS = ["area", "base", "br", "col", "embed", "hr", "img", "input", "link", "meta", "source", "track", "wbr"];

/** A árvore do HTML renderizado (o renderToStaticMarkup sempre fecha as tags e usa aspas duplas). */
function arvore(html: string) {
  const raiz: No = { tag: "#raiz", classes: [], href: "", filhos: [] };
  const abertos = [raiz];
  for (const [, fecha, tag, atributos] of html.matchAll(/<(\/?)([a-zA-Z][\w-]*)\b([^>]*)>/g)) {
    if (fecha) {
      if (abertos.length > 1) abertos.pop();
      continue;
    }
    const no: No = {
      tag,
      classes: (/\sclass="([^"]*)"/.exec(atributos)?.[1] ?? "").split(/\s+/).filter(Boolean),
      href: desescapar(/\shref="([^"]*)"/.exec(atributos)?.[1] ?? ""),
      filhos: [],
    };
    abertos.at(-1)!.filhos.push(no);
    if (!VAZIOS.includes(tag) && !atributos.trim().endsWith("/")) abertos.push(no);
  }
  return raiz;
}

/** O contêiner das pílulas: o elemento cujos filhos diretos são os <a> dos links do evento, na ordem dos dados. As fontes
    (cada <li> com 1 link, que às vezes é a mesma URL de uma pílula) não entram: a isenção da WCAG 2.5.8 vale para elas. */
function conteinerDasPilulas(html: string, evento: BootcampEvent) {
  const urls = evento.content.links?.map((l) => l.url) ?? [];
  const achados: No[] = [];
  const visitar = (no: No) => {
    const anchors = no.filhos.filter((f) => f.tag === "a");
    if (
      no.tag !== "li" &&
      anchors.length &&
      anchors.length === no.filhos.length &&
      anchors.map((a) => a.href).join("\n") === urls.join("\n")
    ) {
      achados.push(no);
    }
    no.filhos.forEach(visitar);
  };
  visitar(arvore(html));
  return achados;
}

/** A menor altura mínima em px entre as classes min-h-*, com ou sem prefixo (sm:, md:...). Sem nenhuma, 0. */
function alturaMinima(classes: string[]) {
  const valores = classes
    .filter((c) => /(^|:)min-h-/.test(c))
    .map((c) => {
      const v = c.replace(/^.*min-h-/, "");
      if (/^\d+(\.\d+)?$/.test(v)) return Number(v) * 4;
      const px = /^\[(\d+(?:\.\d+)?)px\]$/.exec(v);
      if (px) return Number(px[1]);
      const rem = /^\[(\d+(?:\.\d+)?)rem\]$/.exec(v);
      return rem ? Number(rem[1]) * 16 : 0;
    });
  return valores.length ? Math.min(...valores) : 0;
}

describe("Detail: as pílulas de links têm alvo de toque de 44 px (#90)", () => {
  it("há eventos com links para conferir", () => {
    /* Guarda de N: o teste não pode passar por falta de pílula. */
    expect(comLinks.length).toBeGreaterThanOrEqual(5);
  });

  it.each(comLinks.map((e) => [e.slug, e] as const))("%s: cada link vira uma pílula de 44 px num contêiner flex", (_, evento) => {
    const conteineres = conteinerDasPilulas(renderizar(evento), evento);
    expect(conteineres, "um contêiner com todas as pílulas, e só elas").toHaveLength(1);
    const [conteiner] = conteineres;
    /* Item de flex: o <a> vira bloco e o min-height vale. Um <a> inline o ignora. */
    expect(conteiner.classes.filter((c) => /(^|:)(flex|inline-flex|block|inline|grid|hidden|contents)$/.test(c))).toEqual(["flex"]);
    for (const p of conteiner.filhos) {
      expect(alturaMinima(p.classes), `${p.href}: min-h`).toBeGreaterThanOrEqual(44);
      expect(
        p.classes.filter((c) => /(^|:)(hidden|contents)$/.test(c)),
        `${p.href}: display`,
      ).toEqual([]);
    }
  });
});
