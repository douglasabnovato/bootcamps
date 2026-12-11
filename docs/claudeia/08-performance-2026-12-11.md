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
| `/event/<slug>` | 116,6 KB ✖ | **99,6 KB** ✔ |

Os números são do `npm run orcamento`, com o gzip padrão do Node. Com `gzip -9`, a home passa de 114,2 kB (111,6 KB) para 101,0 kB (98,6 KB).

### O que mudou

| Mudança | Ganho | Arquivos |
|---|---|---|
| O `cn` sem `tailwind-merge`. Nenhum uso tinha classe em conflito, e o `Skeleton` só põe `rounded-md` quando não recebe canto de fora | `utils` de 12,9 para 4,9 KB | `shared/ui/lib/utils.ts`, `shared/ui/skeleton/Skeleton.tsx` |
| O logo sai do JS da entrada com `?no-inline` e vira arquivo em cache | 3,9 KB que iam em base64 | `shared/ui/layout/MainLayout.tsx`, `shared/ui/footer/Footer.tsx`, `declarations.d.ts` |
| O Speed Insights entra por `import()` depois do render (`injectSpeedInsights`, fora da árvore do React) | 1,3 KB | `app/main.tsx` |
| No detalhe, o vídeo, a galeria, os botões da chamada final, o "Veja também" (agora `Relacionados.tsx`, com o mapa do ecossistema) e o 404 vêm em pedaços à parte. Nenhum deles aparece no primeiro render, e o lugar do vídeo fica reservado | `Detail` de 6,5 para 3,9 KB | `pages/detail/Detail.tsx`, `pages/detail/Relacionados.tsx` |
| Sem o polyfill de `modulepreload`, que só servia ao Safari antes do 17. Sem ele, a página carrega do mesmo jeito, só sem o pré-carregamento | 0,5 KB | `vite.config.ts` |
| O `npm run orcamento` soma também os pedaços do preload por rota e barra as duas rotas | a CI passa a medir o que o critério pede | `scripts/orcamento-bundle.mjs` |

### O que não deu certo
- **O Speed Insights por `lazy` com `Suspense`** quebrava a hidratação da home: erro #418 do React, porque o `Suspense` não existe no HTML do prerender. Por isso ele foi para fora da árvore.
- **O `Footer` lazy** não reduz nada: o `m` do Framer Motion e os ícones só mudam de pedaço, porque a home também os usa.
- **O peso que sobra** na entrada (90,6 KB) é do `react-dom`, do `motion-dom` e do `react-router`. A margem é pequena: 1,1 KB na home e 0,4 KB no evento. Um próximo corte maior teria de tirar o Framer Motion do card da home.

### Verificação
- No `vite preview` desta branch, a home, `/event/codexperience` (com vídeo e 16 fotos), `/event/minas-summit` (com certificado e relacionados) e um slug inexistente abrem sem erro de console. A galeria abre o `<dialog>`, o certificado abre o visualizador, e o CLS é 0 no desktop e a 375 px.
- 127 testes passam. O ESLint e o Prettier estão limpos.

## Critério 3: relatório anexado em `docs/claudeia/`

Este arquivo.

<sub>por douglas ciborgue</sub>
