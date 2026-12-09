/* avisoDeCarregamento.ts — o texto que o esqueleto do evento manda ao leitor de tela, e quando.
 *
 * O leitor anuncia a MUDANÇA de uma região de status que ele já conhece; uma região que nasce com texto, em geral, não é
 * anunciada (R19 da Esp QA e da Esp UX/UI do #103, e ordem do Líder). Por isso o status monta vazio e o texto entra
 * depois. O atraso de ~300 ms é o da Esp UX/UI: o esqueleto dura 0,1 a 0,5 s desde o item 41, e um aviso de um
 * carregamento que já acabou seria ruído. Ao desmontar, o agendamento é cancelado.
 */
export const AVISO_DE_CARREGAMENTO = "Carregando o evento…";
export const ATRASO_DO_AVISO_MS = 300;

/* Agenda o texto do aviso e devolve a limpeza, no formato do useEffect. O agendar e o cancelar entram como parâmetros
   para o teste usar timers falsos sem DOM. */
export function agendarAviso(
  definir: (texto: string) => void,
  atraso: number = ATRASO_DO_AVISO_MS,
  agendar: (fn: () => void, ms: number) => ReturnType<typeof setTimeout> = setTimeout,
  cancelar: (id: ReturnType<typeof setTimeout>) => void = clearTimeout,
): () => void {
  const id = agendar(() => definir(AVISO_DE_CARREGAMENTO), atraso);
  return () => cancelar(id);
}

/* Fim de avisoDeCarregamento.ts */
