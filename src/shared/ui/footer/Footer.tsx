import { useSyncExternalStore } from "react";
import { Link } from "react-router-dom";
import { m } from "framer-motion";
// ?no-inline: o logo sai do JS da entrada (eram 3,9 kB em base64) e vira um arquivo em cache (bootcamps#73).
import LogoLTECH from "./../../../assets/logo-icon.webp?no-inline";
import { Github, Linkedin, Instagram } from "lucide-react";

/* "html" enquanto o React hidrata a casca do prerender, "cliente" depois (e desde o início fora dela). Serve de key do
   parágrafo do ano: depois da hidratação, ele é montado de novo com o ano de quem visita, e o ano do build não fica
   preso na virada do ano (R19 do Esp QA no #95, item 3). */
const nenhumaAssinatura = () => () => {};

export const Footer = () => {
  const fase = useSyncExternalStore(
    nenhumaAssinatura,
    () => "cliente",
    () => "html",
  );
  const currentYear = new Date().getFullYear();

  return (
    <footer className="w-full border-t border-zinc-900 bg-zinc-950 pt-16 pb-8">
      <div className="max-w-5xl mx-auto px-6">
        <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-10">
          <div className="space-y-4">
            <Link to="/" aria-label="LearnTECH, voltar ao início" className="group flex min-h-11 items-center gap-3">
              <img
                src={LogoLTECH}
                alt=""
                width={40}
                height={40}
                decoding="async"
                className="h-10 w-10 object-contain transition-transform group-hover:scale-105"
              />
              <span className="text-2xl font-black tracking-tighter transition-transform group-hover:scale-105">
                <span className="text-white">Learn</span>
                <span className="text-brand-primary">TECH</span>
              </span>
            </Link>
            <p className="text-zinc-400 text-sm max-w-xs leading-relaxed">
              Ecossistema de aceleração para desenvolvedores focado em tracks práticas e bootcamps intensivos.
            </p>
            <a
              href="https://learn-tech-pied.vercel.app/conheca"
              target="_blank"
              rel="noopener noreferrer"
              className="inline-flex min-h-11 items-center text-sm text-zinc-400 underline underline-offset-4 hover:text-white focus-visible:text-white transition-colors"
            >
              Conheça o learnTECH
              <span className="sr-only"> (abre em nova aba)</span>
            </a>
          </div>

          {/* Direita: Redes Sociais */}
          <div className="flex flex-col items-start md:items-end gap-4">
            <span className="text-zinc-400 font-mono text-xs uppercase tracking-widest">Redes</span>
            <div className="flex items-center gap-5">
              <SocialLink href="https://github.com/douglasabnovato" label="GitHub" icon={<Github size={20} />} />

              <SocialLink href="https://www.linkedin.com/in/douglasabnovato/" label="LinkedIn" icon={<Linkedin size={20} />} />

              <SocialLink href="https://instagram.com/douglasabnovato" label="Instagram" icon={<Instagram size={20} />} />
            </div>
          </div>
        </div>

        {/* Créditos Finais */}
        <div className="mt-16 pt-8 border-t border-zinc-900/50 flex flex-col md:flex-row justify-between items-center gap-4">
          {/* suppressHydrationWarning: na hidratação, o ano do build pode diferir do ano de quem visita (#73); a key troca o texto logo depois. */}
          <p key={fase} className="text-zinc-400 text-xs font-mono" suppressHydrationWarning>
            © {currentYear} learnTECH — Douglas A. B. Novato
          </p>
          <div className="text-zinc-400 text-xs uppercase tracking-tighter">
            Feito com <span className="text-brand-primary">React + TypeScript + Vite</span>
          </div>
        </div>
      </div>
    </footer>
  );
};

type SocialLinkProps = {
  href: string;
  label: string;
  icon: React.ReactNode;
};

const SocialLink = ({ href, label, icon }: SocialLinkProps) => (
  <m.a
    whileHover={{ y: -3 }}
    whileTap={{ scale: 0.95 }}
    href={href}
    target="_blank"
    rel="noopener noreferrer"
    aria-label={`${label} (abre em nova aba)`}
    className="seta-no-canto relative w-11 h-11 flex items-center justify-center rounded-xl bg-zinc-900 border border-zinc-800 text-zinc-400 hover:border-brand-primary hover:text-brand-primary transition-colors focus-visible:ring-2 focus-visible:ring-brand-primary outline-none"
  >
    {icon}
  </m.a>
);
