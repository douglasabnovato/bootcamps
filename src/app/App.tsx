// src/app/App.tsx
import { BrowserRouter, StaticRouter } from "react-router-dom";
import { LazyMotion, MotionConfig } from "framer-motion";
import { ScrollToTop } from "./../shared/ui/lib/ScrollToTop";
import { MainLayout } from "../shared/ui/layout/MainLayout";
import { AppRouter } from "./router/AppRouter";

// Os recursos de animação saem do bundle inicial e chegam num chunk à parte (issue #73).
const carregarRecursosDeAnimacao = () => import("../shared/lib/motion/features").then((modulo) => modulo.default);

/* O app com o roteador de cada lado: no navegador, o BrowserRouter; no prerender da home (src/app/prerender-home.tsx),
   o StaticRouter na `localizacao` dada. A árvore é a mesma, então o HTML gerado no build é o que o React hidrata (#73). */
export function AppConteudo({ localizacao }: { localizacao?: string }) {
  const paginas = (
    <>
      <ScrollToTop />
      <MainLayout>
        <AppRouter />
      </MainLayout>
    </>
  );
  return (
    <>
      {/* reducedMotion="user": quem pede menos movimento no sistema não recebe as animações de transformação. */}
      {/* strict: um `motion.*` esquecido quebra no desenvolvimento em vez de puxar o Framer Motion inteiro de volta. */}
      <LazyMotion features={carregarRecursosDeAnimacao} strict>
        <MotionConfig reducedMotion="user">
          {localizacao === undefined ? (
            <BrowserRouter>{paginas}</BrowserRouter>
          ) : (
            <StaticRouter location={localizacao}>{paginas}</StaticRouter>
          )}
        </MotionConfig>
      </LazyMotion>
    </>
  );
}

export default function App() {
  return <AppConteudo />;
}
