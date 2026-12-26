/* Detail.tsx — página do evento: capa, mídia, edições, ementa e chamada final. */

import { lazy, Suspense } from "react";
import { useParams, useNavigate, useLocation } from "react-router-dom";
import { m } from "framer-motion";

import { useEventBySlug } from "../../entities/event/model/useEventBySlug";
import { ROTULO_CATEGORIA } from "../../entities/event/model/types";
import { Badge } from "../../entities/event/ui/badge/Badge";
import { useDocumentTitle } from "./../../shared/ui/lib/hooks/useDocumentTitle";

import { DetailSkeleton } from "./DetailSkeleton";

// Só aparece quando o evento não existe: fica fora do caminho da página (bootcamps#73).
const NotFound = lazy(() => import("../notFound/NotFound").then((modulo) => ({ default: modulo.NotFound })));
/* O vídeo e a galeria (no Media Center, abaixo da capa), os botões da chamada final e o "Veja também" não entram no
   primeiro render: chegam em pedaços à parte (bootcamps#73, D-LT-73b). Os downloads começam junto com este módulo, e
   não quando cada bloco renderiza: assim os pedaços chegam junto com o evento, e a página não cresce em etapas
   enquanto alguém rola (R19 da Esp UX/UI do #107, nota 1). O lugar do vídeo fica reservado. */
const pedacos = {
  video: import("../../shared/ui/videoPlayer/VideoPlayer"),
  galeria: import("../../shared/ui/eventGallery/EventGallery"),
  cta: import("../../shared/ui/ctaButton/CTAButton"),
  pdf: import("../../shared/ui/pdf/PDFViewerButton"),
  relacionados: import("./Relacionados"),
};
const VideoPlayer = lazy(() => pedacos.video.then((modulo) => ({ default: modulo.VideoPlayer })));
const EventGallery = lazy(() => pedacos.galeria.then((modulo) => ({ default: modulo.EventGallery })));
const CTAButton = lazy(() => pedacos.cta.then((modulo) => ({ default: modulo.CTAButton })));
const PDFViewerButton = lazy(() => pedacos.pdf.then((modulo) => ({ default: modulo.PDFViewerButton })));
const Relacionados = lazy(() => pedacos.relacionados.then((modulo) => ({ default: modulo.Relacionados })));

export const Detail = () => {
  const { slug } = useParams<{ slug: string }>();
  const navigate = useNavigate();
  const location = useLocation();
  const { event, loading } = useEventBySlug(slug);
  useDocumentTitle(event ? event.title : loading ? "Carregando" : "Página não encontrada");

  if (loading) return <DetailSkeleton />;
  /* O esqueleto segura a altura enquanto o 404 chega: com fallback vazio, o rodapé subia e descia (CLS 1,07, R19 da
     QA e da UX do #107). */
  if (!event)
    return (
      <Suspense fallback={<DetailSkeleton />}>
        <NotFound />
      </Suspense>
    );

  const concluido = event.status === "concluido";

  /* Entrada direta (link compartilhado, aba nova): key "default" e nada no histórico do app; vai para a Home.
     Vindo da Home, volta uma posição e recupera os filtros que estão na URL dela. */

  const voltar = () => (location.key === "default" ? navigate("/") : navigate(-1));

  return (
    <>
      {/* Metadados nativos do React 19 (sobem para o <head>); o <title> fica com useDocumentTitle. */}
      <meta name="description" content={event.description} />
      <meta property="og:type" content="website" />
      <meta property="og:title" content={`${event.title} — Bootcamps learnTECH`} />
      <meta property="og:description" content={event.description} />
      <meta property="og:image" content={event.coverImage} />
      <meta property="og:url" content={window.location.href} />
      <meta name="twitter:card" content="summary_large_image" />
      <meta name="twitter:title" content={event.title} />
      <meta name="twitter:image" content={event.coverImage} />

      <article className="max-w-5xl mx-auto pb-24">
        <header>
          <m.div
            layoutId={`card-${event.id}`}
            className="relative w-full aspect-[16/10] md:aspect-[16/7] overflow-hidden rounded-3xl border border-zinc-800/60"
          >
            {/* Prioridade baixa: a capa fica atrás do degradê e não é o LCP (o LCP é o parágrafo abaixo). Com prioridade
                alta, os até 190 kB da capa disputavam banda com o JavaScript e a fonte: evento de 4,1 para 3,0 s
                no preview (Decisão LIDER D19, 20/11/2026). */}
            <m.img
              layoutId={`image-${event.id}`}
              src={event.coverImage}
              alt={event.altText}
              width={1280}
              height={720}
              decoding="async"
              fetchPriority="low"
              className="absolute inset-0 w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-zinc-950 via-zinc-950/60 to-zinc-950/10" />

            <button
              onClick={voltar}
              type="button"
              aria-label="Voltar para a listagem de eventos"
              className="absolute top-5 left-5 min-h-11 px-4 py-2.5 bg-black/50 backdrop-blur-xl rounded-full text-sm text-white border border-white/10 hover:bg-brand-primary hover:text-zinc-950 hover:border-brand-primary transition-all group focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-brand-primary focus-visible:ring-offset-4 focus-visible:ring-offset-zinc-950"
            >
              <span className="group-hover:-translate-x-1 inline-block transition-transform">←</span> Voltar
            </button>

            <div className="absolute inset-x-0 bottom-0 p-6 md:p-10">
              <div className="flex flex-wrap items-center gap-3 mb-4">
                <Badge>{ROTULO_CATEGORIA[event.category]}</Badge>
                <span
                  className={`px-4 py-1.5 rounded-full text-xs font-black uppercase tracking-[0.15em] border ${
                    concluido
                      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
                      : "bg-amber-500/15 text-amber-300 border-amber-500/30"
                  }`}
                >
                  {concluido ? "✓ Concluído" : "★ Meta de estudo"}
                </span>
                <span className="text-zinc-400 font-mono text-xs border-l border-zinc-700 pl-3">{event.institution}</span>
              </div>

              <h1 className="text-4xl md:text-6xl font-black text-white tracking-tighter leading-[0.95] drop-shadow-2xl">{event.title}</h1>
            </div>
          </m.div>

          {/* Sem animação de entrada: este parágrafo costuma ser o LCP, e opacity 0 o atrasava até o chunk do Framer Motion chegar (#73). */}
          <p className="mt-10 text-lg md:text-xl text-zinc-400 leading-relaxed font-light">
            {event.content.longDescription || event.description}
          </p>
        </header>

        {(event.content.videoUrl || (event.content.gallery && event.content.gallery.length > 0)) && (
          <section aria-labelledby="media-title" className="mt-20 space-y-10">
            <div className="flex items-center gap-6">
              <h2 id="media-title" className="text-2xl md:text-3xl font-bold text-zinc-100 tracking-tight">
                Media Center
              </h2>
              <div className="h-px flex-grow bg-zinc-800/60" />
            </div>

            {event.content.videoUrl && (
              <Suspense fallback={<div className="w-full aspect-video rounded-2xl border-2 border-zinc-800 bg-zinc-900" />}>
                <VideoPlayer url={event.content.videoUrl} title={`Vídeo: ${event.title}`} isCompleted={concluido} />
              </Suspense>
            )}

            {event.content.gallery && event.content.gallery.length > 0 && (
              <div>
                <h3 className="text-xs font-bold text-zinc-400 uppercase tracking-[0.3em] mb-6">Highlights da jornada</h3>
                {/* Enquanto a galeria chega, a mesma grade de quadrados guarda o lugar: quem rola cedo não vê a página
                    pular (R19 da UX do #107, nota 1). */}
                <Suspense
                  fallback={
                    <ul aria-hidden="true" className="grid grid-cols-2 md:grid-cols-4 gap-4 mt-8">
                      {event.content.gallery.map((item) => (
                        <li key={item.id} className="aspect-square rounded-xl bg-zinc-900 border border-zinc-800" />
                      ))}
                    </ul>
                  }
                >
                  <EventGallery media={event.content.gallery} />
                </Suspense>
              </div>
            )}
          </section>
        )}

        {event.content.editions && event.content.editions.length > 0 && (
          <section aria-labelledby="editions-title" className="mt-20 space-y-10">
            <div className="flex items-center gap-6">
              <h2 id="editions-title" className="text-2xl md:text-3xl font-bold text-zinc-100 tracking-tight">
                Edições
              </h2>
              <div className="h-px flex-grow bg-zinc-800/60" />
            </div>

            <ol className="relative border-l border-zinc-800 pl-8 space-y-10">
              {event.content.editions.map((edicao) => {
                const realizada = edicao.status === "realizado";
                const quando = edicao.data
                  ? new Date(`${edicao.data}T12:00:00`).toLocaleDateString("pt-BR", { day: "2-digit", month: "short", year: "numeric" })
                  : edicao.year;
                const rotulo = [edicao.numero ? `${edicao.numero}ª edição` : null, edicao.formato].filter(Boolean).join(" · ");
                return (
                  <li key={`${edicao.formato ?? ""}-${edicao.numero ?? ""}-${edicao.data ?? edicao.year}`} className="relative">
                    <span
                      className={`absolute -left-[41px] top-1.5 w-4 h-4 rounded-full border-2 ${
                        realizada ? "bg-emerald-500/20 border-emerald-500" : "bg-amber-500/20 border-amber-500"
                      }`}
                      aria-hidden="true"
                    />
                    <div className="flex flex-wrap items-center gap-3 mb-2">
                      <span className="font-mono text-xl font-black text-white">{quando}</span>
                      {rotulo && <span className="text-sm font-semibold text-zinc-300">{rotulo}</span>}
                      <span
                        className={`px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider border ${
                          realizada
                            ? "bg-emerald-500/10 text-emerald-400 border-emerald-500/20"
                            : "bg-amber-500/10 text-amber-400 border-amber-500/20"
                        }`}
                      >
                        {realizada ? "Realizada" : "Anunciada"}
                      </span>
                      {edicao.participacao === "presente" && (
                        <span className="px-2.5 py-0.5 rounded-md text-xs font-bold uppercase tracking-wider border bg-sky-500/10 text-sky-400 border-sky-500/20">
                          Eu estive lá
                        </span>
                      )}
                    </div>
                    {edicao.tema && <h3 className="text-lg font-semibold text-zinc-100 mb-1">{edicao.tema}</h3>}
                    {(edicao.local || edicao.horario) && (
                      <p className="text-sm text-zinc-400 mb-2">
                        {[edicao.local && `${edicao.local.nome}, ${edicao.local.cidade}`, edicao.horario].filter(Boolean).join(" · ")}
                      </p>
                    )}
                    <p className="text-zinc-400 leading-relaxed">{edicao.highlight}</p>
                    {edicao.programacao && edicao.programacao.length > 0 && (
                      <ul className="mt-4 space-y-2">
                        {edicao.programacao.map((atividade) => (
                          <li key={atividade.titulo} className="text-sm text-zinc-400">
                            <span className="font-bold uppercase text-xs tracking-wider text-zinc-400 mr-2">{atividade.tipo}</span>
                            <span className="text-zinc-300">{atividade.titulo}</span>
                            {atividade.descricao && <span className="block text-zinc-400 mt-0.5">{atividade.descricao}</span>}
                          </li>
                        ))}
                      </ul>
                    )}
                    {edicao.link && (
                      <a
                        href={edicao.link}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-block mt-3 text-sm text-brand-primary hover:underline"
                      >
                        Página da edição
                        <span className="sr-only"> (abre em nova aba)</span>
                      </a>
                    )}
                  </li>
                );
              })}
            </ol>
          </section>
        )}

        {event.content.paragraphs && event.content.paragraphs.length > 0 && (
          <section aria-labelledby="sobre-title" className="mt-20 space-y-6">
            <div className="flex items-center gap-6">
              <h2 id="sobre-title" className="text-2xl md:text-3xl font-bold text-zinc-100 tracking-tight">
                Sobre
              </h2>
              <div className="h-px flex-grow bg-zinc-800/60" />
            </div>
            <div className="space-y-5 max-w-3xl">
              {event.content.paragraphs.map((paragrafo) => (
                <p key={paragrafo.slice(0, 40)} className="text-zinc-400 leading-relaxed">
                  {paragrafo}
                </p>
              ))}
            </div>
          </section>
        )}

        {event.content.curriculum.length > 0 && (
          <section aria-labelledby="curriculum-title" className="mt-20 space-y-10">
            <div className="flex items-center gap-6">
              <h2 id="curriculum-title" className="text-2xl md:text-3xl font-bold text-zinc-100 tracking-tight">
                {concluido ? "Ementa dominada" : "Plano de estudos"}
              </h2>
              <div className="h-px flex-grow bg-zinc-800/60" />
            </div>

            <ol className="grid grid-cols-1 md:grid-cols-2 gap-5">
              {event.content.curriculum.map((item, index) => (
                <li
                  key={item}
                  className="flex items-start gap-4 p-5 bg-zinc-900/40 border border-zinc-800/50 rounded-2xl hover:bg-zinc-900/60 transition-colors"
                >
                  <span className="text-brand-primary font-mono text-base font-black shrink-0 pt-0.5">
                    {(index + 1).toString().padStart(2, "0")}
                  </span>
                  <span className="text-zinc-200 leading-relaxed">{item}</span>
                </li>
              ))}
            </ol>
          </section>
        )}

        <section aria-labelledby="cta-title" className="mt-24">
          <div className="bg-zinc-900/30 rounded-3xl p-10 md:p-16 text-center space-y-8 border border-zinc-800/60">
            <div className="space-y-3">
              <h2 id="cta-title" className="text-3xl md:text-4xl font-black text-white tracking-tight">
                {concluido ? "Explorar esse ecossistema" : "Pronto para conhecer?"}
              </h2>
              <p className="text-zinc-400 text-lg max-w-2xl mx-auto font-light">
                Acesse a plataforma oficial da <span className="text-zinc-300 font-bold">{event.institution}</span> para conferir os
                conteúdos e programas de formação.
              </p>
            </div>

            <div className="max-w-md mx-auto space-y-4">
              {/* Sem link oficial (ex.: edição sem página própria), o botão não aparece em vez de recarregar a página. */}
              {event.content.officialLink && (
                <Suspense
                  fallback={
                    /* Uma cópia invisível do botão guarda a altura exata, com a mesma quebra de linha em cada largura. */
                    <div aria-hidden="true" className="invisible block text-center w-full py-5 font-black uppercase tracking-[0.2em]">
                      {concluido ? "Acessar a programação" : "Conhecer a programação"}
                    </div>
                  }
                >
                  <CTAButton url={event.content.officialLink} isCompleted={concluido} />
                </Suspense>
              )}

              {event.content.certificate && (
                <Suspense
                  fallback={
                    <div
                      aria-hidden="true"
                      className="invisible flex items-center justify-center w-full py-4 font-black uppercase tracking-[0.2em]"
                    >
                      Ver certificado
                    </div>
                  }
                >
                  <PDFViewerButton pdfUrl={event.content.certificate} label="Ver certificado" titulo={`Certificado — ${event.title}`} />
                </Suspense>
              )}

              {event.content.links && event.content.links.length > 0 && (
                <div className="flex flex-wrap gap-3 justify-center pt-2">
                  {event.content.links.map((link) => (
                    <a
                      key={link.url}
                      href={link.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="min-h-11 px-5 py-3 rounded-full border border-zinc-700 text-zinc-300 text-sm font-medium hover:bg-zinc-800 transition-colors"
                    >
                      {link.label}
                      <span className="sr-only"> (abre em nova aba)</span>
                    </a>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {(event.content.relacionados?.length ?? 0) > 0 && (
          <Suspense
            fallback={
              /* Uma cópia invisível e aproximada da lista guarda o lugar enquanto o pedaço chega: o título bruto (ou o id
                 sem hífens) no lugar do resolvido, sem trazer o mapa do ecossistema de volta (bootcamps#108). */
              <section aria-hidden="true" className="invisible mt-16 space-y-4">
                <h2 className="text-lg font-semibold">Veja também no ecossistema</h2>
                <ul className="grid grid-cols-1 md:grid-cols-2 gap-3">
                  {event.content.relacionados?.map((r) => (
                    <li key={`${r.tipo}-${r.id}`}>
                      {/* O link externo leva o ↗ de nova aba (a[target=_blank]::after), que mexe na quebra da última linha:
                          um <a> sem href, que não recebe foco, copia isso. */}
                      <a target={r.tipo === "eventos" ? undefined : "_blank"} className="block p-4 rounded-xl border">
                        <span className="block text-xs font-bold uppercase tracking-wider">{r.projeto ?? r.tipo}</span>
                        <span>{r.titulo ?? r.id.replace(/-/g, " ")}</span>
                      </a>
                    </li>
                  ))}
                </ul>
              </section>
            }
          >
            <Relacionados itens={event.content.relacionados} />
          </Suspense>
        )}

        {event.content.sources && event.content.sources.length > 0 && (
          <section aria-labelledby="fontes-title" className="mt-16 space-y-4">
            <h2 id="fontes-title" className="text-lg font-semibold text-zinc-300">
              Fontes
            </h2>
            <ul className="space-y-2 text-sm">
              {event.content.sources.map((fonte) => (
                <li key={fonte.url}>
                  <a
                    href={fonte.url}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-zinc-400 underline underline-offset-4 hover:text-zinc-200"
                  >
                    {fonte.label}
                    <span className="sr-only"> (abre em nova aba)</span>
                  </a>
                </li>
              ))}
            </ul>
          </section>
        )}
      </article>
    </>
  );
};

/* Fim de Detail.tsx */
