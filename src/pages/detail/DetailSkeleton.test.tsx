/* DetailSkeleton.test.tsx — o esqueleto do evento avisa o leitor de tela (item 43 da fila).
 *
 * Sem jsdom (learn-tech#128 espera o ok do autor). A renderização no servidor (react-dom/server) dá o primeiro quadro, e
 * nele o status tem de estar VAZIO, fora de qualquer ancestral escondido ou ocupado, e visível para o leitor (sr-only,
 * nunca hidden ou display:none). O texto que entra depois é o agendarAviso, testado com timers falsos; a ligação dele no
 * componente (useEffect) é conferida no fonte. R19 da Esp QA e da Esp UX/UI do #103 e ordem do Líder.
 */
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { DetailSkeleton } from "./DetailSkeleton";
import { AVISO_DE_CARREGAMENTO, ATRASO_DO_AVISO_MS, agendarAviso } from "./avisoDeCarregamento";
import fonte from "./DetailSkeleton.tsx?raw";

const html = renderToStaticMarkup(<DetailSkeleton />);

/* As tags abertas antes da posição e ainda não fechadas: os ancestrais do que está ali. */
function ancestrais(pos: number): string[] {
  const abertas: string[] = [];
  for (const [tag, fecha] of Array.from(html.slice(0, pos).matchAll(/<(\/?)[a-z]+[^>]*>/g), (m) => [m[0], m[1]] as const))
    if (fecha) abertas.pop();
    else if (!tag.endsWith("/>")) abertas.push(tag);
  return abertas;
}

const statusTags = html.match(/<[^>]+role="status"[^>]*>[^<]*<\/[a-z]+>/g) ?? [];
const posStatus = html.indexOf('role="status"');

describe("DetailSkeleton, no primeiro quadro", () => {
  it("tem 1 região de status, e ela nasce vazia", () => {
    expect(statusTags).toHaveLength(1);
    expect(statusTags[0]).toMatch(/^<[^>]+><\/[a-z]+>$/);
  });

  it("o status é visível para o leitor: sr-only, sem hidden nem display:none", () => {
    const abre = statusTags[0]?.match(/^<[^>]+>/)?.[0] ?? "";
    expect(abre).toMatch(/class="[^"]*\bsr-only\b/);
    expect(abre).not.toMatch(/\shidden\b|class="[^"]*\bhidden\b|display:\s*none|aria-hidden="true"/);
    /* O role="status" já é aria-live="polite"; um aria-live="off" calaria o aviso (V7 da R19 da Esp QA do #103). */
    expect(abre).not.toMatch(/aria-live="off"/);
  });

  it("nenhum ancestral do status está escondido ou ocupado", () => {
    const anc = ancestrais(posStatus);
    expect(anc.length).toBeGreaterThan(0);
    expect(anc.filter((t) => /aria-hidden="true"|aria-busy="true"|\shidden\b|display:\s*none/.test(t))).toEqual([]);
  });

  it("os retângulos ficam escondidos do leitor", () => {
    const skeletons = Array.from(html.matchAll(/animate-pulse/g), (m) => m.index ?? 0);
    expect(skeletons.length).toBeGreaterThanOrEqual(11);
    for (const pos of skeletons) expect(ancestrais(pos).some((t) => t.includes('aria-hidden="true"'))).toBe(true);
  });
});

describe("agendarAviso", () => {
  it("o atraso fica entre 200 e 500 ms: o esqueleto dura 0,1 a 0,5 s desde o item 41", () => {
    /* Abaixo de ~200 ms, o aviso vira ruído numa carga rápida; acima de 500 ms, ele quase nunca chega
       (V5 da R19 da Esp QA do #103: com 3000 ms, o teste que só lia a constante passava). */
    expect(ATRASO_DO_AVISO_MS).toBeGreaterThanOrEqual(200);
    expect(ATRASO_DO_AVISO_MS).toBeLessThanOrEqual(500);
  });

  it("põe o texto depois do atraso, e não antes", () => {
    vi.useFakeTimers();
    const definir = vi.fn();
    agendarAviso(definir);
    vi.advanceTimersByTime(ATRASO_DO_AVISO_MS - 1);
    expect(definir).not.toHaveBeenCalled();
    vi.advanceTimersByTime(1);
    expect(definir).toHaveBeenCalledWith(AVISO_DE_CARREGAMENTO);
    vi.useRealTimers();
  });

  it("a limpeza cancela o aviso, para o esqueleto que sai antes do atraso", () => {
    vi.useFakeTimers();
    const definir = vi.fn();
    const limpar = agendarAviso(definir);
    limpar();
    vi.advanceTimersByTime(ATRASO_DO_AVISO_MS * 2);
    expect(definir).not.toHaveBeenCalled();
    vi.useRealTimers();
  });

  it("o texto é o do carregamento do evento", () => {
    expect(AVISO_DE_CARREGAMENTO).toMatch(/Carregando o evento/);
  });

  it("o componente liga o agendarAviso no useEffect, com a limpeza, e mostra o aviso no status", () => {
    expect(fonte).toMatch(/useEffect\(\(\) => agendarAviso\(setAviso\), \[\]\)/);
    expect(fonte).toMatch(/role="status"[^>]*>\s*\{aviso\}\s*</);
  });
});

/* Fim de DetailSkeleton.test.tsx */
