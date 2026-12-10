/* EventCard.tsx — card do evento na listagem, com o status visível na própria grade. */

import { m } from "framer-motion";
import { Link } from "react-router-dom";
import { ROTULO_CATEGORIA, type BootcampEventCard } from "../model/types";
import { Badge } from "./badge/Badge";
import { preCarregarConteudoLocal } from "../api/conteudoLocal";

interface EventCardProps {
  event: BootcampEventCard;
  /** Card visível sem rolar (o primeiro da grade): a capa é o LCP, então carrega já e com prioridade alta. */
  prioritario?: boolean;
}

export const EventCard = ({ event, prioritario = false }: EventCardProps) => {
  const concluido = event.status === "concluido";
  const preCarregar = () => preCarregarConteudoLocal(event.slug);

  return (
    <Link
      to={`/event/${event.slug}`}
      onPointerEnter={preCarregar}
      onFocus={preCarregar}
      onTouchStart={preCarregar}
      className="group relative block h-full rounded-3xl focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-4 focus-visible:ring-offset-zinc-950"
    >
      <m.div
        layoutId={`card-${event.id}`}
        className="relative flex flex-col h-full bg-zinc-900/40 border border-zinc-800/50 rounded-3xl overflow-hidden group-hover:border-zinc-700 transition-colors"
      >
        <div className="relative aspect-video overflow-hidden bg-zinc-800">
          <m.img
            layoutId={`image-${event.id}`}
            src={event.coverImage}
            alt={event.altText}
            loading={prioritario ? "eager" : "lazy"}
            fetchPriority={prioritario ? "high" : "auto"}
            decoding="async"
            width={640}
            height={360}
            className="w-full h-full object-cover transition-all duration-700 ease-in-out group-hover:scale-110 pointer-fine:opacity-60 pointer-fine:grayscale pointer-fine:group-hover:opacity-100 pointer-fine:group-hover:grayscale-0 pointer-fine:group-focus-visible:opacity-100 pointer-fine:group-focus-visible:grayscale-0"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-transparent to-transparent opacity-60" />

          <span
            className={`absolute top-3 right-3 px-2.5 py-1 rounded-full text-xs font-black uppercase tracking-wider border backdrop-blur-md ${
              concluido ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30" : "bg-amber-500/15 text-amber-300 border-amber-500/30"
            }`}
          >
            {concluido ? "Concluído" : "Meta"}
          </span>
        </div>

        <div className="p-6 flex flex-col flex-grow">
          <div className="flex justify-between items-center gap-3 mb-4">
            <Badge variant="outline">{ROTULO_CATEGORIA[event.category]}</Badge>
            <span className="text-xs font-mono text-zinc-400 uppercase truncate">{event.institution}</span>
          </div>
          <h3 className="text-xl font-bold text-zinc-100 group-hover:text-brand-primary transition-colors">{event.title}</h3>
          <p className="text-sm text-zinc-400 mt-3 line-clamp-2 leading-relaxed">{event.description}</p>
        </div>
      </m.div>
    </Link>
  );
};

/* Fim de EventCard.tsx */
