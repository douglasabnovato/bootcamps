/* DetailSkeleton.test.tsx — o esqueleto do evento avisa o leitor de tela (item 43 da fila).
 *
 * Renderiza no servidor (react-dom/server, sem jsdom), como o Detail.test.tsx. Confere a região de status com texto,
 * que ela fica FORA da parte escondida (aria-hidden), senão o leitor não a lê, e que nenhum ancestral dela está com
 * aria-busy="true", senão o leitor pode segurar o anúncio (nota 1 da R19 da Esp UX/UI do #103).
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { DetailSkeleton } from "./DetailSkeleton";

const html = renderToStaticMarkup(<DetailSkeleton />);

describe("DetailSkeleton", () => {
  it("nenhum ancestral do status está com aria-busy", () => {
    /* Os ancestrais são as tags abertas antes do status e ainda não fechadas. */
    const antes = html.slice(0, html.indexOf('role="status"'));
    const abertas: string[] = [];
    for (const [tag, fecha] of Array.from(antes.matchAll(/<(\/?)[a-z]+[^>]*>/g), (m) => [m[0], m[1]] as const))
      if (fecha) abertas.pop();
      else if (!tag.endsWith("/>")) abertas.push(tag);
    expect(abertas.length).toBeGreaterThan(0);
    expect(abertas.filter((t) => t.includes('aria-busy="true"'))).toEqual([]);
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
