/* prerender-home.test.tsx — o HTML da home gerado no build é a grade inteira, pronta para o hydrateRoot (#73). */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { events } from "../entities/event/api/events.data";
import { useEvents } from "../entities/event/model/useEvents";
import { primeiroCard } from "../shared/seo/prerender";
import { renderizarHome } from "./prerender-home";

describe("renderizarHome (#73)", () => {
  it("devolve a grade inteira, sem Suspense pendente nem <script>", async () => {
    const casca = await renderizarHome();
    /* Guarda de N: 1 link por evento na grade, e a lista local não está vazia. */
    expect(events.length).toBeGreaterThan(1);
    expect(casca.match(/<a [^>]*href="\/event\//g)).toHaveLength(events.length);
    expect(casca).not.toContain("<!--$?-->");
    expect(casca).not.toMatch(/<script|<template/);
    expect(casca).toContain("<!--$-->");
    expect(casca).toContain("<h1");
  });

  /* O hydrateRoot só aproveita a casca se o navegador renderizar o mesmo HTML. Um texto que muda a cada renderização
     (Math.random, Date.now, um id gerado) quebra a hidratação (erro #418) e troca a capa. Duas renderizações iguais é a
     guarda possível sem DOM; o teste de hidratação com jsdom é a issue de follow-up (R19 do Esp QA no #95, item 1). */
  it("é determinística: 2 renderizações dão o mesmo HTML", async () => {
    const [uma, outra] = [await renderizarHome(), await renderizarHome()];
    expect(uma.length).toBeGreaterThan(1000);
    expect(outra).toBe(uma);
  });

  it("só a capa do primeiroCard sai com prioridade alta", async () => {
    const prioritarias = (await renderizarHome()).match(/<img\b[^>]*fetchpriority="high"[^>]*>/gi) ?? [];
    expect(prioritarias).toHaveLength(1);
    expect(prioritarias[0]).toContain(`src="${primeiroCard(events)?.coverImage}"`);
  });
});

describe("useEvents sem a API (#73)", () => {
  it("a 1ª renderização já traz a lista local, sem carregando: igual ao HTML do prerender", () => {
    const Sonda = () => {
      const { events: lista, isLoading } = useEvents();
      return <i data-carregando={String(isLoading)} data-n={lista.length} />;
    };
    expect(renderToStaticMarkup(<Sonda />)).toBe(`<i data-carregando="false" data-n="${events.length}"></i>`);
  });
});
