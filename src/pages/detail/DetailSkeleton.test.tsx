/* DetailSkeleton.test.tsx — o esqueleto do evento avisa o leitor de tela (item 43 da fila).
 *
 * Renderiza no servidor (react-dom/server, sem jsdom), como o Detail.test.tsx. Confere o aria-busy no bloco, a região
 * de status com texto e que ela fica FORA da parte escondida (aria-hidden), senão o leitor não a lê.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DetailSkeleton } from "./DetailSkeleton";

const html = renderToStaticMarkup(<DetailSkeleton />);

describe("DetailSkeleton", () => {
  it("o bloco fica com aria-busy", () => {
    expect(html).toMatch(/^<div[^>]*aria-busy="true"/);
  });

  it("tem 1 região de status com o texto do carregamento", () => {
    const status = html.match(/<[^>]+role="status"[^>]*>([^<]*)</g) ?? [];
    expect(status).toHaveLength(1);
    expect(status[0]).toMatch(/Carregando o evento/);
  });

  it("os retângulos ficam escondidos, e o status fica fora da parte escondida", () => {
    const inicio = html.indexOf('aria-hidden="true"');
    expect(inicio).toBeGreaterThan(-1);
    expect(html.indexOf('role="status"')).toBeLessThan(inicio);
    expect(html.match(/aria-hidden="true"/g)).toHaveLength(1);
  });
});

/* Fim de DetailSkeleton.test.tsx */
