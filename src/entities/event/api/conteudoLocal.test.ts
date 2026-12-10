/* conteudoLocal.test.ts — o content sob demanda e a pré-carga do card (ADR 15; sev 1 da R19 do Esp QA do item 41). */
import { describe, it, expect, vi } from "vitest";
import { carregarConteudoLocal, preCarregarConteudoLocal } from "./conteudoLocal";
import { events } from "./events.data";
import cardFonte from "../ui/EventCard.tsx?raw";

describe("carregarConteudoLocal", () => {
  it("traz o content de um evento da cópia e undefined para um slug sem arquivo", async () => {
    const conteudo = await carregarConteudoLocal(events[0].slug);
    expect(Array.isArray(conteudo?.curriculum)).toBe(true);
    expect(await carregarConteudoLocal("nao-existe")).toBeUndefined();
  });
});

describe("preCarregarConteudoLocal", () => {
  it("sem API, pede o content do slug", () => {
    const carregar = vi.fn(async () => undefined);
    preCarregarConteudoLocal("gdg-jf", "", carregar);
    expect(carregar).toHaveBeenCalledWith("gdg-jf");
  });

  it("com a API configurada, não pede nada: o detalhe vai buscar o JSON da API", () => {
    const carregar = vi.fn(async () => undefined);
    preCarregarConteudoLocal("gdg-jf", "https://api.exemplo.test", carregar);
    expect(carregar).not.toHaveBeenCalled();
  });

  it("uma falha do pedaço não vira erro sem tratamento: a promessa da pré-carga tem um .catch", async () => {
    /* O not.toThrow só vê o erro síncrono (o P5 da R19 do #101 sobrevivia). Aqui a promessa devolvida pelo carregador
       é observada: sem o .catch, a rejeição fica sem quem a trate, e o teste falha. */
    const falha = Promise.reject(new Error("rede"));
    const tratada = vi.spyOn(falha, "catch");
    const carregar = vi.fn(() => falha);
    expect(() => preCarregarConteudoLocal("gdg-jf", "", carregar)).not.toThrow();
    expect(tratada).toHaveBeenCalledTimes(1);
    await falha.catch(() => {});
  });
});

describe("EventCard", () => {
  it("pré-carrega o content no mouse em cima, no foco e no toque", () => {
    for (const evento of ["onPointerEnter", "onFocus", "onTouchStart"])
      expect(cardFonte, evento).toMatch(new RegExp(`${evento}=\\{preCarregar\\}`));
    expect(cardFonte).toMatch(/const preCarregar = \(\) => preCarregarConteudoLocal\(event\.slug\)/);
  });
});

/* Fim de conteudoLocal.test.ts */
