# Performance e JS até o primeiro render: issue #73 (11/12/2026)

Branch `feature/tasks-11-12-2026`, a partir da `main` 3cfe178. O relatório responde aos 3 critérios da #73 com a régua estrita das decisões D-LT-73 e D-LT-73b de 11/12/2026:

- **"JS inicial"** é tudo o que carrega até o primeiro render da rota: o script do HTML e os pedaços que o preload por rota do `vite.config.ts` pede.
- **A unidade** é a do próprio `npm run orcamento`: KB = 1.024 bytes, então o limite de 100 KB são 102.400 bytes.
- **As rotas** são as duas do critério 1: a home e a página de evento.

## Critério 1: Lighthouse mobile em `/` e `/event/codexperience`

Foram 3 rodadas por rota, com o perfil móvel padrão do Lighthouse (4G lento simulado e CPU 4x mais lenta) e o Chromium headless shell 1254.

| Rota | Onde | Performance | Acessibilidade | LCP | CLS |
|---|---|---|---|---|---|
| `/` | produção (`main` 3cfe178), 11/12 00h44 | 96, 98, 99 | 100 | 1,7 a 2,4 s | 0 |
| `/event/codexperience` | produção (`main` 3cfe178), 11/12 00h44 | 99, 99, 99 | 100 | 2,0 s | 0 |
| `/` | `vite preview`, `main` | 97, 97, 95 | 100 | 2,6 a 3,0 s | 0 |
| `/` | `vite preview`, esta branch | 96, 99, 99 | 100 | 2,3 a 2,7 s | 0 |
| `/event/codexperience` | `vite preview`, `main` | 94, 94, 94 | 100 | 3,0 s | 0 |
| `/event/codexperience` | `vite preview`, esta branch | 94, 94, 95 | 100 | 2,9 a 3,1 s | 0 |

- O critério 1 já passava na produção: nenhuma auditoria de acessibilidade ficou em zero.
- As linhas do `vite preview` comparam a `main` com esta branch no mesmo servidor local, e os cortes abaixo não pioram nada. Esse servidor não usa o Brotli da Vercel; por isso os números são menores que os da produção.

## Critério 2: JS até o primeiro render ≤ 100 KB gzip, com `LazyMotion`

O `LazyMotion` já estava em `app/App.tsx`, com o `domMax` num pedaço sob demanda (relatório 07). O que faltava era a régua: o orçamento antigo somava só o script do HTML, e na produção dava 96,1 KB. Até o primeiro render, porém, a home baixava também a página e o `utils`.

| Rota | Produção (`main` 3cfe178) | Esta branch |
|---|---|---|
| `/` | 112,5 KB ✖ | **98,9 KB** ✔ |
| `/event/<slug>` | 116,6 KB ✖ | **99,7 KB** ✔ |

Os números são do `npm run orcamento`, com o gzip padrão do Node. Com `gzip -9`, a home passa de 114,2 kB (111,6 KB) para 101,0 kB (98,6 KB).

### O que mudou

| Mudança | Ganho | Arquivos |
|---|---|---|
| O `cn` sem `tailwind-merge`. Nenhum uso tinha classe em conflito, e o `Skeleton` só põe `rounded-md` quando não recebe canto de fora | `utils` de 12,9 para 4,9 KB | `shared/ui/lib/utils.ts`, `shared/ui/skeleton/Skeleton.tsx` |
| O logo sai do JS da entrada com `?no-inline` e vira arquivo em cache | 3,9 KB que iam em base64 | `shared/ui/layout/MainLayout.tsx`, `shared/ui/footer/Footer.tsx`, `declarations.d.ts` |
| O Speed Insights entra por `import()` depois do render (`injectSpeedInsights`, fora da árvore do React) | 1,3 KB | `app/main.tsx` |
| No detalhe, o vídeo, a galeria, os botões da chamada final, o "Veja também" (agora `Relacionados.tsx`, com o mapa do ecossistema) e o 404 vêm em pedaços à parte. Nenhum deles aparece no primeiro render. Os downloads começam junto com o `Detail`, e não quando cada bloco renderiza. Enquanto cada bloco chega, um substituto do mesmo tamanho guarda o lugar: a caixa do vídeo, a grade de quadrados da galeria e uma cópia invisível de cada botão. O 404 espera com o esqueleto da página | `Detail` de 6,5 para 3,9 KB | `pages/detail/Detail.tsx`, `pages/detail/Relacionados.tsx` |
| Sem o polyfill de `modulepreload`, que só servia ao Safari antes do 17. Sem ele, a página carrega do mesmo jeito, só sem o pré-carregamento | 0,5 KB | `vite.config.ts` |
| O `npm run orcamento` soma também os pedaços do preload por rota e barra as duas rotas. Cada rota é achada pelo seu teste, não pela ordem, e falta ou duplicata de rota faz o orçamento falhar | a CI passa a medir o que o critério pede | `scripts/orcamento-bundle.mjs` |

### O que não deu certo
- **O Speed Insights por `lazy` com `Suspense`** quebrava a hidratação da home: erro #418 do React, porque o `Suspense` não existe no HTML do prerender. Por isso ele foi para fora da árvore.
- **O `Footer` lazy** não reduz nada: o `m` do Framer Motion e os ícones só mudam de pedaço, porque a home também os usa.
- **Os pedaços lazy baixados só no render** (primeira versão deste PR) chegavam em etapas no 3G. Quem rolava cedo via a página pular, e o fallback vazio do 404 fazia o rodapé subir e descer. As R19 da QA e da UX mediram CLS de 0,71 e de 1,07, e as correções estão na tabela acima.
- **O peso que sobra** na entrada (90,6 KB) é do `react-dom`, do `motion-dom` e do `react-router`. A margem é pequena: 1,1 KB na home e 0,3 KB no evento. Um próximo corte maior teria de tirar o Framer Motion do card da home.
- **Fora do orçamento:** os recursos de animação (`features`, 26 KB) e o pedaço com o conteúdo do evento (cerca de 2,5 KB). Eles não entram porque o primeiro render do detalhe é o esqueleto: os dois chegam depois.

### Verificação

**Dois roteiros de rolagem, e o número depende de qual se usa.** A tabela abaixo é da rolagem **gradual**: 30 passos de 300 px a cada 100 ms, começando no `h1` (no 404, sem rolagem), 2 rodadas.

No roteiro da Esp UX/UI, a pessoa **salta até o 3º título** assim que o texto aparece (3G, 375 px). Na versão integrada (685d05f, sem lugar reservado para a galeria), esse roteiro dá CLS **0,71** no `codexperience`: a galeria entra acima de "Edições". No `minas-summit` dá **0,13**, e 0,12 disso vem da seção `mt-16` perto do fim, a do "Veja também". O 0 da tabela vale só para a rolagem gradual. O 3G usa 400 ms de latência, 400 kbit/s e CPU 4x. O `/event/nao-existe` recebe o `404.html`, como na Vercel.

| Rede | Largura | `/event/nao-existe` | `codexperience` | `minas-summit` |
|---|---|---|---|---|
| 3G | 375 px | 0,007 | 0 a 0,001 | 0 |
| 3G | 1440 px | 0,004 | 0 | 0 |
| rápida | 375 px | 0 | 0 | 0 |
| rápida | 1440 px | 0,002 | 0 | 0 |

**Lugar reservado.** Para provar o tamanho do lugar reservado, o pedaço de cada bloco foi atrasado 3 s e a posição do que vem abaixo dele foi medida antes e depois de o bloco chegar:

| Bloco (evento) | Largura | Com o lugar reservado | Sem ele (versão anterior) |
|---|---|---|---|
| Galeria (`codexperience`), "Edições" em y | 375 px | 3282 → 3282 | 1830 → 3282 |
| Galeria (`codexperience`), "Edições" em y | 1440 px | 2899 → 2899 | 1843 → 2899 |
| Botões (`minas-summit`), altura da chamada final | 375 px | 470 → 470 | 454 → 470 com a altura fixa de 68 e 60 px |
| Botões (`minas-summit`), altura da chamada final | 1440 px | 406 → 406 | 414 → 406 com a altura fixa |

- **"Veja também" (bootcamps#108):** a primeira versão não reservava o lugar dele, e as "Fontes" desciam 402 px (375) e 292 px (1440). Agora uma cópia invisível e aproximada da lista guarda o lugar. Ela usa o título bruto de cada item e um `<a target="_blank">` sem `href` nos externos, que copia a quebra causada pelo ↗. Com o pedaço atrasado 3 s, as "Fontes" ficam no mesmo y nos 27 eventos, a 375 e a 1440 px (54 de 54). A cópia não traz o mapa do ecossistema, e o evento fica em 99,8 KB.
- A rolagem por salto até o 3º título, logo que o texto aparece (o teste da UX), deu CLS 0 aqui nas duas versões: a ancoragem de rolagem do Chrome segura a tela nesse caso. Por isso a prova do lugar reservado é a tabela acima.
- Com o fallback vazio do 404 (a versão anterior), o mesmo script dá 1,14 a 375 px e 0,54 a 1440 px. Ou seja, ele pega o problema.
- A home, os dois eventos e o slug inexistente abrem sem erro de console. A galeria abre o `<dialog>`, e o certificado abre o visualizador.
- 127 testes passam. O ESLint e o Prettier estão limpos.

## Critério 3: relatório anexado em `docs/claudeia/`

Este arquivo.

<sub>por douglas ciborgue</sub>
