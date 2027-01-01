/* letra-grande.test.mjs — com a letra do navegador a 200%, a página cabe em 320 e 360 px.
 *
 * Aqui não há navegador: o teste lê a regra do main.css e refaz a conta do espaço que sobra para a palavra na caixa mais
 * apertada, a chamada final do evento (main px-4 + caixa p-10). A medida na tela fica no pedido de revisão.
 */
import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";

const ler = (arquivo) => readFileSync(new URL(`../src/${arquivo}`, import.meta.url), "utf8");
const css = ler("app/styles/main.css");
const detalhe = ler("pages/detail/Detail.tsx");

const regra = /@media \(max-width: ([\d.]+)em\) \{([\s\S]*?)\n\}/.exec(css);
const limite = Number(regra?.[1]);
const corpo = regra?.[2] ?? "";

const vale = (largura, letra) => largura / letra <= limite;
/** O passo de espaço do Tailwind, em px: 0,25rem, ou o da regra quando ela vale. */
const passo = (largura, letra) => (vale(largura, letra) ? Number(/--spacing: ([\d.]+)px;/.exec(corpo)?.[1]) : letra * 0.25);

/** O tamanho de um título, em px, pela conta do min(rem, max(px, vw)) da regra. */
function titulo(nome, rem, largura, letra) {
  if (!vale(largura, letra)) return rem * letra;
  const [, r, px, vw] = new RegExp(`--text-${nome}: min\\(([\\d.]+)rem, max\\((\\d+)px, ([\\d.]+)vw\\)\\);`).exec(corpo).map(Number);
  expect(r).toBe(rem);
  return Math.min(r * letra, Math.max(px, (vw * largura) / 100));
}

describe("letra a 200% em tela estreita", () => {
  it("a regra vale com a letra grande e fica de fora com a letra normal", () => {
    for (const largura of [320, 360]) {
      expect(vale(largura, 32)).toBe(true);
      expect(vale(largura, 16)).toBe(false);
    }
    expect(vale(1280, 32)).toBe(false);
  });

  it("a caixa mais apertada da página deixa mais da metade da tela para o texto", () => {
    expect(detalhe).toContain("rounded-3xl p-10 md:p-16");
    for (const largura of [320, 360]) expect(largura - 2 * (4 + 10) * passo(largura, 32)).toBeGreaterThan(largura / 2);
  });

  it("os títulos crescem com a letra, sem ficar menores que na letra normal", () => {
    for (const [nome, rem] of [
      ["xl", 1.25],
      ["2xl", 1.5],
      ["3xl", 1.875],
      ["4xl", 2.25],
    ])
      for (const largura of [320, 360]) {
        const grande = titulo(nome, rem, largura, 32);
        expect(grande).toBeGreaterThan(titulo(nome, rem, largura, 16));
        expect(grande).toBeLessThan(largura * 0.13);
      }
  });

  it("o espaço de toque não encolhe, e a palavra longa quebra", () => {
    expect(11 * passo(320, 32)).toBeGreaterThanOrEqual(44);
    expect(corpo).toContain("overflow-wrap: anywhere;");
  });
});

/* Fim de letra-grande.test.mjs */
