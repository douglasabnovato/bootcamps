/* Relacionados.tsx — "Veja também no ecossistema", no pé da página do evento.
 *
 * Saiu do Detail para um pedaço à parte (bootcamps#73, D-LT-73b): a seção e o mapa do ecossistema (ecossistema.ts) não
 * aparecem no primeiro render, e o JavaScript até ele fica abaixo de 100 KiB.
 */
import { Link } from "react-router-dom";
import { eventApi } from "../../entities/event/api/eventApi";
import type { BootcampEvent } from "../../entities/event/model/types";
import { resolverRelacionados } from "../../shared/config/ecossistema";

const CLASSE =
  "block p-4 rounded-xl border border-zinc-800 bg-zinc-900/40 hover:bg-zinc-900/70 transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary";

export const Relacionados = ({ itens }: { itens: BootcampEvent["content"]["relacionados"] }) => {
  const relacionados = resolverRelacionados(itens, (tipo, id) => (tipo === "eventos" ? eventApi.tituloLocal(id) : undefined));
  if (relacionados.length === 0) return null;

  return (
    <section aria-labelledby="relacionados-title" className="mt-16 space-y-4">
      <h2 id="relacionados-title" className="text-lg font-semibold text-zinc-300">
        Veja também no ecossistema
      </h2>
      <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
        {relacionados.map((r) => {
          const conteudo = (
            <>
              <span className="block text-xs font-bold uppercase tracking-wider text-zinc-400">{r.projeto}</span>
              <span className="text-zinc-200">{r.titulo}</span>
            </>
          );
          return (
            <li key={`${r.tipo}-${r.id}`}>
              {r.caminhoInterno ? (
                <Link to={r.caminhoInterno} className={CLASSE}>
                  {conteudo}
                </Link>
              ) : (
                <a href={r.url} target="_blank" rel="noopener noreferrer" className={CLASSE}>
                  {conteudo}
                  <span className="sr-only"> (abre em nova aba)</span>
                </a>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
};

/* Fim de Relacionados.tsx */
