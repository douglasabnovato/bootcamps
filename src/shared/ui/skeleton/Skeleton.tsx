import { cn } from "./../lib/utils";

interface SkeletonProps {
  className?: string;
}

/* O canto padrão só entra quando o className não traz o seu: sem o tailwind-merge, rounded-md e rounded-full juntos
   dependeriam da ordem do CSS. */
export const Skeleton = ({ className }: SkeletonProps) => {
  const temCanto = /(^|\s)rounded(-|\s|$)/.test(className ?? "");
  return <div className={cn("animate-pulse bg-zinc-800/50", !temCanto && "rounded-md", className)} />;
};
