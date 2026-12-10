/* eventosCompletos.ts — os eventos da cópia local com o content junto, de uma vez (eager). SÓ PARA OS TESTES.
 *
 * O site nunca importa este arquivo: o import.meta.glob eager poria o content dos 27 eventos num pedaço só, que é o
 * que o ADR 15 do learntech-content tirou da home. O site usa o conteudoLocal.ts, sob demanda. O teste do
 * events.data.test.ts confere que nenhum arquivo do site importa este.
 */
import type { BootcampEvent } from "../model/types";
import { events } from "./events.data";

const CONTEUDOS = import.meta.glob<{ default: BootcampEvent["content"] }>("./conteudo/*.ts", { eager: true });

export const eventosCompletos: BootcampEvent[] = events.map((card) => {
  const modulo = CONTEUDOS[`./conteudo/${card.slug}.ts`];
  if (!modulo) throw new Error(`falta o content de ${card.slug} em conteudo/${card.slug}.ts`);
  return { ...card, content: modulo.default };
});

/* Fim de eventosCompletos.ts */
