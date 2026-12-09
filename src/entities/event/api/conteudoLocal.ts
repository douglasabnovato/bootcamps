/* conteudoLocal.ts — o content de um evento da cópia local, carregado sob demanda (ADR 15 do learntech-content).
 *
 * A cópia local é dividida: events.data.ts traz só os campos de card, que a home usa na 1ª renderização, e cada
 * conteudo/<slug>.ts traz o content de um evento. O import.meta.glob sem eager vira um pedaço de JavaScript por
 * evento, que só o detalhe baixa. Antes, os 27 eventos inteiros (42,4 kB gzip) entravam no JavaScript da home.
 */
import type { BootcampEvent, BootcampEventCard } from "../model/types";
import { API_URL } from "../../../shared/api/learntechContent";

const CONTEUDOS = import.meta.glob<{ default: BootcampEvent["content"] }>("./conteudo/*.ts");

/** O content de um evento da cópia local, ou undefined se o slug não tem arquivo. */
export async function carregarConteudoLocal(slug: string): Promise<BootcampEvent["content"] | undefined> {
  const carregar = CONTEUDOS[`./conteudo/${slug}.ts`];
  return carregar ? (await carregar()).default : undefined;
}

/** O evento inteiro a partir do card da cópia local; undefined se falta o content. */
export async function eventoLocalCompleto(card: BootcampEventCard): Promise<BootcampEvent | undefined> {
  const content = await carregarConteudoLocal(card.slug);
  return content ? { ...card, content } : undefined;
}

/** Começa a baixar o content antes do clique (no card: mouse em cima, foco ou toque), para o detalhe não esperar o
    pedaço em série depois do Detail (R19 da Esp UX/UI do item 41). Com a API configurada, o detalhe busca o JSON dela,
    e não há o que adiantar. */
export function preCarregarConteudoLocal(slug: string, api: string = API_URL, carregar = carregarConteudoLocal): void {
  if (api) return;
  carregar(slug).catch(() => {});
}

/* Fim de conteudoLocal.ts */
