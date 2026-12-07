/* prerender-home.tsx — o HTML da home sem filtro, gerado no build (bootcamps#73).
 *
 * Sem ele, a capa do 1º card só aparece depois do JavaScript montar a grade (o "element render delay" do Lighthouse).
 * scripts/prerender.mjs compila este arquivo com o Vite (build SSR, as mesmas URLs de assets do build do navegador)
 * e põe o HTML num <template> no dist/index.html. Na home sem filtro, um script curto o põe no #root antes da 1ª
 * pintura, e o main.tsx hidrata por cima (hydrateRoot) em vez de montar do zero.
 *
 * Os eventos saem da cópia local (events.data.ts), a mesma que o useEvents usa quando a API não está configurada.
 * Com a API configurada, o prerender não gera a casca: os dados só chegam no navegador.
 */
import { StrictMode } from "react";
import { prerender } from "react-dom/static";
import { AppConteudo } from "./App";
import { API_URL } from "../shared/api/learntechContent";

/** HTML do #root na home sem filtro; vazio quando a API está configurada (sem dados no build). */
export async function renderizarHome(): Promise<string> {
  if (API_URL) return "";
  const arvore = (
    <StrictMode>
      <AppConteudo localizacao="/" />
    </StrictMode>
  );
  /* prerender espera a página Home (lazy). Sem limite de pedaço (progressiveChunkSize), o React não separa a grade
     grande do Suspense num <template> completado por <script>: o HTML sai inteiro, só com as marcas <!--$--> que o
     hydrateRoot reconhece. */
  const { prelude } = await prerender(arvore, { progressiveChunkSize: Number.POSITIVE_INFINITY });
  return new Response(prelude).text();
}
