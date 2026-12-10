// src/entities/event/model/useEvents.ts: este hook gerencia o estado de carregamento (isLoading), o que é essencial para uma boa UX
import { useState, useEffect } from "react";
import type { BootcampEventCard } from "./types";
import { eventApi } from "../api/eventApi";
import { events as eventosLocais } from "../api/events.data";
import { API_URL } from "../../../shared/api/learntechContent";

/**
 * Hook customizado para gerenciar a lógica de busca de eventos.
 * Centraliza o estado de loading e os dados da BU ByteClass.
 *
 * Sem a API configurada, o eventApi.getAll só devolve a cópia local: o hook já começa com ela, sem "carregando".
 * Assim a 1ª renderização é a grade, igual ao HTML do prerender que o React hidrata na home (bootcamps#73).
 */
export const useEvents = () => {
  const semApi = !API_URL;
  const [events, setEvents] = useState<BootcampEventCard[]>(semApi ? eventosLocais : []);
  const [isLoading, setIsLoading] = useState<boolean>(!semApi);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (semApi) return;
    const fetchEvents = async () => {
      try {
        setIsLoading(true);
        const data = await eventApi.getAll();
        setEvents(data);
      } catch (err) {
        setError("Falha ao carregar os bootcamps da learnTECH.");
        console.error(err);
      } finally {
        setIsLoading(false);
      }
    };

    fetchEvents();
  }, [semApi]);

  // Retornamos os dados e os estados para o componente UI
  return {
    events,
    isLoading,
    error,
  };
};
