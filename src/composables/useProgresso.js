// Progresso de cada aula, última aula, concurso escolhido e velocidade, no mesmo formato do
// aulas-mobile: { aulas: { "<concurso>/<id>": {...} }, ultima, concurso, velocidade, geralEm }.
// Fica no localStorage ("aulas:progresso") e, com login, é sincronizado pela aulas-api
// (mesma mescla do mobile, em nucleo/sincronia.js): cada aula fica com a versão mais recente.
//
// Envio: ao abrir, ao entrar na conta, ao voltar para a aba, ao voltar a internet e, com
// mudanças pendentes, no máximo a cada ESPERA_MS. "aulas:sincronia" = { usuario, enviadoEm }.
import { ref, watch } from "vue";
import { aplicarRecebido, paraEnvio, temPendencias } from "../nucleo/sincronia.js";
import { ErroApi, sincronizarProgresso } from "../services/api.js";
import { gravarLocal, lerLocal } from "../services/armazenamento.js";
import { encerrarSessao, token, usuario } from "./useConta.js";
import { avisar } from "./useAviso.js";

const ESPERA_MS = 60_000;

export const progresso = ref({ aulas: {}, ultima: null, concurso: null, velocidade: 1, ...lerLocal("progresso", {}) });
watch(progresso, (p) => gravarLocal("progresso", p), { deep: true });

/** Mescla campos no progresso de uma aula. */
export function atualizarAula(id, campos) {
  const p = progresso.value;
  p.aulas = { ...p.aulas, [id]: { ...p.aulas[id], ...campos, atualizadoEm: Date.now() } };
  agendar();
}

/** Mescla campos gerais (ultima, concurso, velocidade). */
export function atualizarGeral(campos) {
  const p = progresso.value;
  if (Object.entries(campos).every(([c, v]) => p[c] === v)) return;
  progresso.value = { ...p, ...campos, geralEm: Date.now() };
  agendar();
}

// ---------- Sincronização ----------

/** "ocioso" | "sincronizando" | "pendente" (sem internet) | "erro" */
export const sincronizacao = ref({ estado: "ocioso", mensagem: null });

function enviadoEm(id) {
  const s = lerLocal("sincronia");
  return s?.usuario === id ? s.enviadoEm || 0 : 0;
}

let rodando = false;
let temporizador = null;

export async function sincronizar() {
  const u = usuario.value;
  const t = token.value;
  if (!u || !t || rodando) return;
  rodando = true;
  clearTimeout(temporizador);
  temporizador = null;
  sincronizacao.value = { estado: "sincronizando", mensagem: null };
  try {
    const inicio = Date.now(); // o que mudar durante o envio fica para o próximo
    const recebido = await sincronizarProgresso(paraEnvio(progresso.value, enviadoEm(u.id)), t);
    if (usuario.value?.id !== u.id) return; // saiu ou trocou de conta no meio
    const novo = aplicarRecebido(progresso.value, recebido);
    if (novo !== progresso.value) progresso.value = novo;
    gravarLocal("sincronia", { usuario: u.id, enviadoEm: inicio });
    sincronizacao.value = { estado: "ocioso", mensagem: null };
  } catch (erro) {
    if (erro instanceof ErroApi && erro.status === 401) {
      encerrarSessao();
      sincronizacao.value = { estado: "ocioso", mensagem: null };
      avisar(`${erro.message}. O progresso continua neste navegador.`, "erro");
    } else if (erro instanceof ErroApi && erro.status === 0) {
      sincronizacao.value = { estado: "pendente", mensagem: null };
    } else {
      const mensagem = erro?.message || String(erro);
      sincronizacao.value = { estado: "erro", mensagem };
      avisar(`Não foi possível sincronizar: ${mensagem}`, "erro");
    }
  } finally {
    rodando = false;
  }
}

/** Mudou algo: agenda um envio (um por vez, no máximo a cada ESPERA_MS). */
function agendar() {
  const u = usuario.value;
  if (!u || temporizador || !temPendencias(progresso.value, enviadoEm(u.id))) return;
  temporizador = setTimeout(() => {
    temporizador = null;
    sincronizar();
  }, ESPERA_MS);
}

// Ao entrar na conta (e ao abrir, se já estiver logado).
watch(
  () => usuario.value?.id,
  (id) => {
    if (id) setTimeout(sincronizar, 0);
    else sincronizacao.value = { estado: "ocioso", mensagem: null };
  },
  { immediate: true }
);

if (typeof window !== "undefined") {
  window.addEventListener("online", sincronizar);
  // Ao sair da aba envia o que falta; ao voltar, traz o que mudou em outro aparelho.
  document.addEventListener("visibilitychange", sincronizar);
}
