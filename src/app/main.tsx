import React from "react";
import ReactDOM from "react-dom/client";
import { SpeedInsights } from "@vercel/speed-insights/react";
import App from "./App";
// Raleway servida pelo próprio site (fontsource): sem o CSS do Google bloqueando a renderização e sem enviar o IP de quem visita a terceiros (#73).
import "@fontsource-variable/raleway";
import "./styles/main.css";
import { carregarIdentificacao } from "../shared/api/learntechContent";

carregarIdentificacao();

const raiz = document.getElementById("root")!;
const arvore = (
  <React.StrictMode>
    <App />
    <SpeedInsights />
  </React.StrictMode>
);

/* Na home sem filtro, o #root já chega com a grade do prerender (bootcamps#73): o React hidrata por cima, sem trocar
   a capa que já está na tela. Nas outras páginas, ele monta do zero. */
if (raiz.hasChildNodes()) ReactDOM.hydrateRoot(raiz, arvore);
else ReactDOM.createRoot(raiz).render(arvore);
