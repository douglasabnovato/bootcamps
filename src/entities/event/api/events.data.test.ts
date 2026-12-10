/* events.data.test.ts — contrato da cópia de reserva gerada pela API: os cards (events.data.ts) e o content de cada
   evento (conteudo/<slug>.ts), divididos pelo ADR 15 do learntech-content. */
import { describe, it, expect } from "vitest";
import { events } from "./events.data";
import { eventosCompletos } from "./eventosCompletos";

/* Os arquivos de conteúdo e o código-fonte do site, pelo próprio Vite (o tsconfig do app não tem os tipos do Node). */
const ARQUIVOS_DE_CONTEUDO = Object.keys(import.meta.glob("./conteudo/*.ts"));
const FONTES = import.meta.glob<string>("/src/**/*.{ts,tsx}", { query: "?raw", import: "default", eager: true });

describe("cópia de reserva dos eventos", () => {
  it("tem ids e slugs únicos", () => {
    expect(new Set(events.map((e) => e.id)).size).toBe(events.length);
    expect(new Set(events.map((e) => e.slug)).size).toBe(events.length);
  });

  it("os cards não trazem o content: ele fica fora do JavaScript da home (ADR 15)", () => {
    for (const e of events) expect(Object.keys(e), e.slug).not.toContain("content");
  });

  it("cada card tem o seu conteudo/<slug>.ts, e não sobra arquivo de evento que saiu", () => {
    const slugs = ARQUIVOS_DE_CONTEUDO.map((n) => n.replace(/^\.\/conteudo\//, "").replace(/\.ts$/, "")).sort();
    expect(slugs).toEqual(events.map((e) => e.slug).sort());
  });

  it("nenhum arquivo do site importa o eventosCompletos, que junta o content de todos de uma vez", () => {
    expect(Object.keys(FONTES).length).toBeGreaterThan(20);
    const quem = Object.entries(FONTES)
      .filter(([f, texto]) => !/\.test\.tsx?$/.test(f) && !f.endsWith("/eventosCompletos.ts") && texto.includes("eventosCompletos"))
      .map(([f]) => f);
    expect(quem).toEqual([]);
  });

  it("todo evento tem o mínimo que a página de detalhe usa", () => {
    for (const e of eventosCompletos) {
      expect(e.title, e.slug).toBeTruthy();
      expect(Array.isArray(e.content.curriculum), e.slug).toBe(true);
      expect(["concluido", "desejado"], e.slug).toContain(e.status);
    }
  });

  it("edições com número não se repetem dentro do mesmo formato", () => {
    for (const e of eventosCompletos) {
      const chaves = (e.content.editions ?? []).filter((ed) => ed.numero).map((ed) => `${ed.formato ?? ""}#${ed.numero}`);
      expect(new Set(chaves).size, e.slug).toBe(chaves.length);
    }
  });
});

/* Fim de events.data.test.ts */
