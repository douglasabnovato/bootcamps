import { useEffect, useState } from "react";
import { Skeleton } from "../../shared/ui/skeleton/Skeleton";
import { agendarAviso } from "./avisoDeCarregamento";

/* Esqueleto da página do evento, enquanto o evento (e o content dele, sob demanda) não chega.
   Para o leitor de tela (item 43 da fila, R19 da Esp UX/UI do item 41): os retângulos ficam escondidos (aria-hidden,
   porque não têm o que ler) e uma região de status avisa "Carregando o evento…".
   - O status nasce VAZIO e o texto entra ~300 ms depois de montar (avisoDeCarregamento.ts): o leitor anuncia a mudança
     de uma região que já conhece, não uma que nasce com texto.
   - Sem aria-busy em volta do status: a ARIA deixa o leitor segurar as mudanças de uma região ocupada, e este bloco
     sai da página sem nunca deixar de estar ocupado.
   As 2 coisas vêm da R19 da Esp QA e da Esp UX/UI do #103 e da ordem do Líder. O anúncio real se confirma no NVDA. */
export const DetailSkeleton = () => {
  const [aviso, setAviso] = useState("");
  useEffect(() => agendarAviso(setAviso), []);

  return (
    <div className="min-h-screen bg-zinc-950 font-sans pb-32">
      <p role="status" className="sr-only">
        {aviso}
      </p>

      <div aria-hidden="true">
        {/* Esqueleto do Header/Banner */}
        <Skeleton className="w-full h-[50vh] md:h-[65vh] rounded-none" />

        <div className="max-w-5xl mx-auto px-6 -mt-32 relative z-10 space-y-12">
          {/* Esqueleto dos Títulos */}
          <header className="space-y-6">
            <div className="flex gap-4">
              <Skeleton className="h-6 w-24 rounded-full" />
              <Skeleton className="h-6 w-32 rounded-full" />
            </div>
            <Skeleton className="h-20 w-3/4" />
            <Skeleton className="h-10 w-full" />
          </header>

          {/* Esqueleto do Media Center */}
          <section className="space-y-8">
            <Skeleton className="h-8 w-48" />
            <Skeleton className="w-full aspect-video rounded-3xl" />
          </section>

          {/* Esqueleto do Currículo */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[1, 2, 3, 4].map((i) => (
              <Skeleton key={i} className="h-20 w-full rounded-3xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
};
