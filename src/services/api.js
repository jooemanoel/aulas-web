// Conta única (contas-api) e progresso sincronizado (aulas-api).
// Defina VITE_CONTAS_URL e VITE_API_URL (.env) para usar outros servidores.
import { precisaRenovar, renovarToken, token as tokenAtual } from "../composables/useConta.js";

const CONTAS_URL = import.meta.env.VITE_CONTAS_URL || "https://contas-api-jooemanoel.vercel.app";
const API_URL = import.meta.env.VITE_API_URL || "https://aulas-api.vercel.app";

const TEMPO_LIMITE_MS = 15000;

export class ErroApi extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status; // 0 = sem conexão
  }
}

async function enviarJson(url, corpo, token) {
  const controle = new AbortController();
  const temporizador = setTimeout(() => controle.abort(), TEMPO_LIMITE_MS);
  let resposta;
  try {
    resposta = await fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(corpo),
      signal: controle.signal,
    });
  } catch {
    throw new ErroApi(0, "Sem conexão com o servidor. Verifique a internet.");
  } finally {
    clearTimeout(temporizador);
  }
  const dados = await resposta.json().catch(() => null);
  if (!resposta.ok) throw new ErroApi(resposta.status, dados?.erro || `Erro inesperado (HTTP ${resposta.status})`);
  return dados;
}

export const entrar = (nome, senha) => enviarJson(`${CONTAS_URL}/auth/login`, { nome, senha });
export const cadastrar = (nome, senha) => enviarJson(`${CONTAS_URL}/auth/cadastro`, { nome, senha });

// Quem usa o app com frequência não é mandado para o login: perto de vencer, o token é
// trocado por um novo na contas-api. Uma tentativa por hora no máximo; sem internet, fica
// para depois. Como a sessão do web é comum, a renovação vale também para os outros apps web.
let ultimaRenovacao = 0;
function renovarSePreciso(usado) {
  if (!precisaRenovar() || Date.now() - ultimaRenovacao < 60 * 60_000) return;
  ultimaRenovacao = Date.now();
  enviarJson(`${CONTAS_URL}/auth/renovar`, {}, usado)
    .then((r) => r?.token && tokenAtual.value === usado && renovarToken(r.token))
    .catch(() => {}); // um 401 aqui não encerra a sessão: quem decide é a próxima sincronização
}

/** POST /historico/:concurso { lote } -> { questoes, zeradoEm } */

/**
 * POST /progresso?v=2 { aulas, geral } -> { aulas, geral } (o do servidor, já mesclado).
 * Os ids das aulas levam o concurso ("cgu-2026/1.1.1").
 */
export async function sincronizarProgresso(corpo, token) {
  const dados = await enviarJson(`${API_URL}/progresso?v=2`, corpo, token);
  if (token === tokenAtual.value) renovarSePreciso(token);
  return dados;
}
