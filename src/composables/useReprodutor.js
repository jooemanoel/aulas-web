// Player das aulas: um único elemento de áudio para o app inteiro, para o som continuar ao
// voltar para a lista (com o mini player). Toca o MP3 direto da release do GitHub: o <audio>
// não precisa de CORS e a release aceita pedidos por trecho, então dá para avançar e voltar.
//
// A release redireciona para um endereço assinado que vence em cerca de 1 hora. Depois de
// uma pausa longa, o próximo trecho pode falhar: no erro, o player recarrega o endereço
// original e volta para onde estava.
//
// A posição vai para o progresso a cada SALVAR_A_CADA segundos tocando, ao pausar e ao fim.
// O app abre já na última aula, com o áudio carregado: enquanto ninguém toca nem mexe na
// barra ("mexeu"), nada é gravado. Senão, só abrir o site gravaria a posição deste navegador
// por cima da que veio de outro aparelho.
import { computed, ref, watch } from "vue";
import { atualizarAula, atualizarGeral, progresso } from "./useProgresso.js";

const SALVAR_A_CADA = 5;

const audio = typeof Audio !== "undefined" ? new Audio() : null;
if (audio) audio.preload = "metadata";

export const aulaAtual = ref(null);
export const tocando = ref(false);
export const tempo = ref(0);
export const duracao = ref(0);
export const carregando = ref(false);
export const erroAudio = ref(null);
export const velocidade = computed(() => progresso.value.velocidade || 1);

let buscaPendente = null; // posição a aplicar quando os metadados chegarem
let ultimaGravacao = 0;
let tentativasRecarga = 0;
let mexeu = false; // tocou ou mudou a posição desde que a aula foi aberta

function salvarPosicao() {
  const aula = aulaAtual.value;
  if (!aula || !mexeu || buscaPendente != null || !audio.duration) return;
  atualizarAula(aula.id, { modo: "audio", posicao: audio.currentTime, total: audio.duration });
  ultimaGravacao = audio.currentTime;
}

if (audio) {
  audio.addEventListener("loadedmetadata", () => {
    duracao.value = audio.duration || 0;
    audio.playbackRate = velocidade.value;
    if (buscaPendente != null) {
      if (buscaPendente > 1) audio.currentTime = Math.min(buscaPendente, Math.max(0, audio.duration - 1));
      buscaPendente = null;
    }
    carregando.value = false;
  });
  audio.addEventListener("timeupdate", () => {
    tempo.value = audio.currentTime;
    if (!audio.paused && Math.abs(audio.currentTime - ultimaGravacao) >= SALVAR_A_CADA) salvarPosicao();
  });
  audio.addEventListener("play", () => (tocando.value = true));
  audio.addEventListener("playing", () => {
    tentativasRecarga = 0;
    erroAudio.value = null;
  });
  audio.addEventListener("pause", () => {
    tocando.value = false;
    salvarPosicao();
  });
  audio.addEventListener("waiting", () => (carregando.value = true));
  audio.addEventListener("canplay", () => (carregando.value = false));
  audio.addEventListener("ended", () => {
    const aula = aulaAtual.value;
    if (aula) atualizarAula(aula.id, { modo: "audio", posicao: 0, total: audio.duration, concluida: true });
  });
  audio.addEventListener("error", () => {
    const aula = aulaAtual.value;
    if (!aula) return;
    // Endereço assinado vencido (ou rede instável): recarrega e volta para onde estava.
    if (tentativasRecarga < 2) {
      tentativasRecarga++;
      const continuar = tocando.value;
      buscaPendente = tempo.value;
      audio.src = aula.urlMp3;
      audio.load();
      if (continuar) audio.play().catch(() => {});
      return;
    }
    carregando.value = false;
    erroAudio.value = "Não consegui carregar o áudio. Verifique a internet e tente de novo.";
  });
  // Antes de fechar a aba, guarda a posição.
  window.addEventListener("pagehide", salvarPosicao);
}

/** Abre a aula no player (continua de onde parou). tocar: já começa a tocar. */
export function abrir(aula, { tocar = false } = {}) {
  if (!audio || !aula.urlMp3) return;
  if (aulaAtual.value?.id !== aula.id) {
    salvarPosicao();
    const p = progresso.value.aulas[aula.id];
    buscaPendente = p && !p.concluida ? p.posicao || 0 : 0;
    ultimaGravacao = buscaPendente;
    tempo.value = buscaPendente;
    duracao.value = p?.total || 0;
    tentativasRecarga = 0;
    mexeu = false;
    erroAudio.value = null;
    carregando.value = true;
    aulaAtual.value = aula;
    audio.src = aula.urlMp3;
    audio.load();
    configurarSessaoDeMidia(aula);
  }
  if (tocar) alternar(true);
}

export function alternar(forcarTocar = false) {
  if (!audio || !aulaAtual.value) return;
  if (!forcarTocar && !audio.paused) {
    audio.pause();
    return;
  }
  mexeu = true;
  atualizarGeral({ ultima: aulaAtual.value.id });
  if (audio.ended) audio.currentTime = 0;
  audio.play().catch((erro) => {
    if (erro?.name !== "AbortError") erroAudio.value = "O navegador não deixou tocar. Toque no botão de novo.";
  });
}

export function pular(segundos) {
  if (!audio?.duration) return;
  mexeu = true;
  audio.currentTime = Math.min(Math.max(0, audio.currentTime + segundos), Math.max(0, audio.duration - 1));
}

export function irPara(segundos) {
  if (!audio?.duration) return;
  mexeu = true;
  audio.currentTime = Math.min(Math.max(0, segundos), audio.duration);
  salvarPosicao();
}

export function mudarVelocidade(v) {
  atualizarGeral({ velocidade: v });
  if (audio) audio.playbackRate = v;
}

// Posição mais recente vinda de outro aparelho, com a aula aberta e ainda não tocada aqui.
watch(
  () => {
    const p = progresso.value.aulas[aulaAtual.value?.id];
    return p && !p.concluida ? p.posicao : null;
  },
  (posicao) => {
    if (!audio || mexeu || posicao == null) return;
    tempo.value = posicao;
    ultimaGravacao = posicao;
    if (audio.readyState >= 1 && buscaPendente == null) audio.currentTime = posicao;
    else buscaPendente = posicao;
  }
);

/** Aplica a velocidade vinda de outro aparelho pela sincronização. */
export function aplicarVelocidade() {
  if (audio && audio.playbackRate !== velocidade.value) audio.playbackRate = velocidade.value;
}

export function fechar() {
  if (!audio) return;
  salvarPosicao();
  audio.pause();
  audio.removeAttribute("src");
  audio.load();
  aulaAtual.value = null;
  tocando.value = false;
}

// Controles na tela de bloqueio e nas teclas de mídia (Media Session API).
function configurarSessaoDeMidia(aula) {
  if (!("mediaSession" in navigator)) return;
  navigator.mediaSession.metadata = new MediaMetadata({
    title: `${aula.item} ${aula.titulo}${aula.parte ? ` (parte ${aula.parte})` : ""}`,
    artist: "Aulas",
  });
  const acoes = {
    play: () => alternar(true),
    pause: () => audio.pause(),
    seekbackward: () => pular(-15),
    seekforward: () => pular(30),
  };
  for (const [acao, fn] of Object.entries(acoes)) {
    try {
      navigator.mediaSession.setActionHandler(acao, fn);
    } catch {
      // ação não suportada neste navegador
    }
  }
}
