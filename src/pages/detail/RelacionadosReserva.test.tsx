/* RelacionadosReserva.test.tsx — a cópia do "Veja também" bate com a lista real em cada evento (bootcamps#108).
 *
 * Enquanto o pedaço do Relacionados não chega, o Detail mostra uma cópia invisível e aproximada da lista (o fallback do
 * Suspense), para a página não pular. A cópia não usa o resolverRelacionados (ele ficaria no caminho do primeiro render):
 * repete à mão o título, o projeto e a regra do ↗. Este teste compara as duas listas em cada evento da cópia local, para
 * que elas não se separem em silêncio quando os dados ou o mapa do ecossistema mudarem (R19 do Esp QA do #109, sev 1).
 *
 * O pedaço do Relacionados fica preso para sempre (vi.mock com uma promessa que não resolve): no servidor, o Suspense
 * então entrega o fallback, que é a cópia.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter, Route, Routes } from "react-router-dom";
import { afterAll, beforeAll, describe, expect, it, vi } from "vitest";
import { eventApi } from "../../entities/event/api/eventApi";
import { eventosCompletos as events } from "../../entities/event/api/eventosCompletos";
import type { BootcampEvent } from "../../entities/event/model/types";
import { resolverRelacionados } from "../../shared/config/ecossistema";
import { Detail } from "./Detail";

vi.mock("./Relacionados", () => new Promise(() => {}));

let atual: BootcampEvent | undefined;
vi.mock("../../entities/event/model/useEventBySlug", () => ({
  useEventBySlug: () => ({ event: atual, loading: false }),
}));

beforeAll(() => vi.stubGlobal("window", { location: { href: "https://bootcamps.example/event/x" } }));
afterAll(() => vi.unstubAllGlobals());

const desescapar = (s: string) =>
  s
    .replace(/&amp;/g, "&")
    .replace(/&quot;/g, '"')
    .replace(/&#x27;/g, "'")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">");

type Item = { externo: boolean; projeto: string; titulo: string };

/** Os itens da cópia: cada <li> da seção aria-hidden, com o <a> (externo quando tem target="_blank") e os 2 textos. */
function itensDaCopia(evento: BootcampEvent): Item[] | null {
  atual = evento;
  const html = renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/event/${evento.slug}`]}>
      <Routes>
        <Route path="/event/:slug" element={<Detail />} />
      </Routes>
    </MemoryRouter>,
  );
  // O `invisible` faz parte da cópia: sem ele, ela apareceria na tela, duplicada (R19 do Esp QA do #110, item 2).
  const secao = /<section aria-hidden="true" class="invisible[ "][^>]*>([\s\S]*?)<\/section>/.exec(html)?.[1];
  if (!secao) return null;
  return [...secao.matchAll(/<li>\s*<a([^>]*)><span[^>]*>([\s\S]*?)<\/span><span>([\s\S]*?)<\/span><\/a>\s*<\/li>/g)].map(
    ([, atributos, projeto, titulo]) => ({
      externo: /\starget="_blank"/.test(atributos),
      projeto: desescapar(projeto),
      titulo: desescapar(titulo),
    }),
  );
}

/** A lista real, como o Relacionados.tsx a monta. */
function itensReais(evento: BootcampEvent): Item[] {
  return resolverRelacionados(evento.content.relacionados, (tipo, id) => (tipo === "eventos" ? eventApi.tituloLocal(id) : undefined)).map(
    (r) => ({
      externo: !r.caminhoInterno,
      projeto: r.projeto,
      titulo: r.titulo,
    }),
  );
}

const comRelacionados = events.filter((e) => (e.content.relacionados?.length ?? 0) > 0);

describe("a cópia do 'Veja também' bate com a lista real", () => {
  it("há eventos com relacionados para comparar", () => {
    // Guarda de N: sem eventos, o it.each abaixo passaria sem conferir nada.
    expect(comRelacionados.length).toBeGreaterThanOrEqual(20);
  });

  it.each(comRelacionados.map((e) => [e.slug, e] as const))("%s", (_slug, evento) => {
    const copia = itensDaCopia(evento);
    expect(copia, "a cópia não apareceu: o pedaço do Relacionados não ficou preso?").not.toBeNull();
    expect(copia).toEqual(itensReais(evento));
  });
});
