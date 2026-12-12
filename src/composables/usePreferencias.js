// Preferências visuais deste navegador (não vão para a conta): tema e tamanho do texto da aula.
// O tema segue o do sistema até a pessoa tocar no botão; aí a escolha fica salva.
import { ref, watch } from "vue";
import { gravarLocal, lerLocal } from "../services/armazenamento.js";

const COR_BARRA = { claro: "#2f5bd3", escuro: "#1d2129" };

export const FONTE_MIN = 12;
export const FONTE_MAX = 32;
const FONTE_PADRAO = 16;
const PASSO = 2;

// O tema inicial já foi aplicado por um script no index.html (antes da primeira pintura).
export const tema = ref(document.documentElement.dataset.tema === "escuro" ? "escuro" : "claro");

const salva = Number(lerLocal("tamanhoFonte"));
export const tamanhoFonte = ref(salva >= FONTE_MIN && salva <= FONTE_MAX ? salva : FONTE_PADRAO);

watch(
  tema,
  (t) => {
    document.documentElement.dataset.tema = t;
    document.querySelector('meta[name="theme-color"]')?.setAttribute("content", COR_BARRA[t]);
  },
  { immediate: true }
);

watch(tamanhoFonte, (px) => document.documentElement.style.setProperty("--tamanho-texto", `${px}px`), { immediate: true });

function mudarFonte(px) {
  tamanhoFonte.value = Math.min(FONTE_MAX, Math.max(FONTE_MIN, px));
  gravarLocal("tamanhoFonte", tamanhoFonte.value);
}
export const aumentarFonte = () => mudarFonte(tamanhoFonte.value + PASSO);
export const diminuirFonte = () => mudarFonte(tamanhoFonte.value - PASSO);

export function alternarTema() {
  tema.value = tema.value === "escuro" ? "claro" : "escuro";
  gravarLocal("tema", tema.value);
}

// Sem escolha salva, acompanha o sistema também com a página aberta.
matchMedia("(prefers-color-scheme: dark)").addEventListener("change", (e) => {
  if (!lerLocal("tema")) tema.value = e.matches ? "escuro" : "claro";
});
