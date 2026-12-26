import { type ClassValue, clsx } from "clsx";

/* Só junta classes, sem o tailwind-merge (bootcamps#73): ele pesava cerca de 16 kB gzip no caminho da home, e nenhum
   uso do cn tem classes em conflito. Quem aceita className de fora resolve o conflito no próprio componente (Skeleton). */
export function cn(...inputs: ClassValue[]) {
  return clsx(inputs);
}
