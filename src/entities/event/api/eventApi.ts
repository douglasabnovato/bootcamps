// src/entities/event/api/eventApi.ts
import type { BootcampEvent, BootcampEventCard } from "../model/types";
import { events } from "./events.data";
import { eventoLocalCompleto } from "./conteudoLocal";
import { buscarRecurso, resolverMidia, API_URL } from "../../../shared/api/learntechContent";

/**
 * Camada de Abstração de Dados (Data Access Layer)
 * Busca os eventos na API learntech-content e, se ela falhar, usa os dados locais (events.data.ts).
 */
export const eventApi = {
  /**
   * Busca todos os eventos (API primeiro, dados locais como reserva).
   */
  getAll: async (): Promise<BootcampEventCard[]> => {
    try {
      const dados = await buscarRecurso<BootcampEvent[]>("bootcamps/eventos.json");
      // Resposta fora do formato esperado (ex.: objeto em vez de lista) cai nos dados locais.
      if (!Array.isArray(dados)) throw new Error("formato inválido em bootcamps/eventos.json");
      return resolverMidia(dados);
    } catch (erro) {
      if (API_URL) console.warn("[learntech-content] usando eventos locais:", (erro as Error).message);
      return events;
    }
  },

  /**
   * Busca um evento específico pelo seu slug (ID amigável).
   */
  getBySlug: async (slug: string): Promise<BootcampEvent | undefined> => {
    try {
      const dado = await buscarRecurso<BootcampEvent>(`bootcamps/eventos/${encodeURIComponent(slug)}.json`);
      // Sem slug, content ou curriculum, a página de detalhe quebraria: usa o evento local.
      if (!dado || typeof dado !== "object" || typeof dado.slug !== "string" || !dado.content || !Array.isArray(dado.content.curriculum)) {
        throw new Error(`formato inválido em bootcamps/eventos/${slug}.json`);
      }
      return resolverMidia(dado);
    } catch (erro) {
      if (API_URL) console.warn("[learntech-content] usando evento local:", (erro as Error).message);
      /* A cópia local traz só o card; o content do evento vem do seu próprio pedaço (ADR 15). */
      const card = events.find((item) => item.slug === slug);
      return card ? eventoLocalCompleto(card) : undefined;
    }
  },

  /**
   * Título de um evento pela cópia local, sem rede: rótulo dos relacionados quando a API não manda o título.
   */
  tituloLocal: (slug: string): string | undefined => events.find((item) => item.slug === slug)?.title,
};
