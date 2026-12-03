/* Home.test.tsx — o fio da capa prioritária da Home (bootcamps#93, R19 do Esp QA no #92).
 *
 * Renderiza a Home no servidor (react-dom/server, sem jsdom) com os eventos locais e confere que só o card de
 * primeiroCard(visiveis) carrega a capa com loading="eager" e fetchpriority="high": a mesma regra do preload do
 * prerender. Se a Home marcar outro card, o preload baixa uma capa que não é a do LCP, e este teste fica vermelho.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it, vi } from "vitest";
import { events } from "../../entities/event/api/events.data";
import { filtrarEventos, lerFiltro } from "../../features/event-filter";
import { primeiroCard } from "../../shared/seo/prerender";
import { Home } from "./Home";

/* No servidor o useEffect não roda: o hook entrega a lista local já carregada. */
vi.mock("../../entities/event/model/useEvents", () => ({
  useEvents: () => ({ events, isLoading: false, error: null }),
}));

const imagens = (busca: string) => {
  const html = renderToStaticMarkup(
    <MemoryRouter initialEntries={[`/${busca}`]}>
      <Home />
    </MemoryRouter>,
  );
  return (html.match(/<img\b[^>]*>/g) ?? []).map((tag) => ({
    src: tag.match(/\ssrc="([^"]*)"/)?.[1],
    loading: tag.match(/\sloading="([^"]*)"/)?.[1],
    prioridade: tag.match(/\sfetchpriority="([^"]*)"/i)?.[1],
  }));
};

const visiveis = (busca: string) => filtrarEventos(events, lerFiltro(new URLSearchParams(busca)));
const esperado = (busca: string) => primeiroCard(visiveis(busca));

describe("Home: a capa prioritária é a do primeiroCard (#93)", () => {
  it.each(["", "?status=desejado"])("%s: só o 1º card tem eager e prioridade alta, e é o primeiroCard", (busca) => {
    const lista = imagens(busca);
    const alvo = esperado(busca);
    expect(alvo).toBeDefined();
    /* Guarda de N: 1 imagem por card visível, e mais de 1, para "só 1 prioritária" dizer algo. */
    expect(lista).toHaveLength(visiveis(busca).length);
    expect(lista.length).toBeGreaterThan(1);
    const prioritarias = lista.filter((img) => img.prioridade === "high");
    expect(prioritarias).toEqual([{ src: alvo?.coverImage, loading: "eager", prioridade: "high" }]);
    expect(lista.filter((img) => img.loading === "eager")).toHaveLength(1);
    expect(lista[0].src).toBe(alvo?.coverImage);
  });

  it("com o filtro mudando o 1º card, a capa prioritária muda junto", () => {
    expect(esperado("?status=desejado")?.coverImage).not.toBe(esperado("")?.coverImage);
  });

  it("sem nenhum card, nenhuma capa prioritária", () => {
    expect(imagens("?q=zzz-nada")).toEqual([]);
  });
});
