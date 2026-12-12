// Service worker: permite instalar o app e abri-lo mesmo sem internet.
//
// Estratégias de cache:
//   - Arquivos do próprio app (JS, CSS, ícones): CACHE PRIMEIRO. O Vite põe um hash no
//     nome (index-Bx12.js), então um arquivo com o mesmo nome nunca muda.
//   - Textos das aulas (endereço com ?v=<hash>): CACHE PRIMEIRO, mas só guarda o que confere com
//     o hash. A busca lê todas as aulas do curso; assim só baixa uma vez e funciona sem internet.
//   - Páginas (navegação), demais conteúdos das aulas e API: REDE PRIMEIRO, com o cache como reserva.
//     O conteúdo (jooemanoel.github.io/aulas-conteudo/) fica na MESMA origem que este app,
//     mas muda a cada publicação: por isso não pode cair no "cache primeiro".
//   - Áudios (release do GitHub): não passam por aqui. A resposta não tem CORS e seria
//     opaca; o <audio> toca direto da rede.
//
// Ao mudar este arquivo de forma relevante, troque a VERSAO: o cache antigo é apagado.

const PREFIXO = "aulas-v";
const VERSAO = `${PREFIXO}2`;

const ARQUIVOS_INICIAIS = [
  "./",
  "./index.html",
  "./manifest.webmanifest",
  "./favicon.svg",
  "./icones/icone-192.png",
  "./icones/icone-512.png",
];

self.addEventListener("install", (evento) => {
  evento.waitUntil(caches.open(VERSAO).then((cache) => cache.addAll(ARQUIVOS_INICIAIS)));
  self.skipWaiting();
});

self.addEventListener("activate", (evento) => {
  evento.waitUntil(
    // Só os caches deste app: a origem é dividida com os outros (jooemanoel.github.io).
    caches.keys().then((nomes) => Promise.all(nomes.filter((nome) => nome.startsWith(PREFIXO) && nome !== VERSAO).map((nome) => caches.delete(nome))))
  );
  self.clients.claim();
});

self.addEventListener("fetch", (evento) => {
  const requisicao = evento.request;
  if (requisicao.method !== "GET") return;

  const url = new URL(requisicao.url);
  // Áudio: direto da rede, sem cache (pedidos por trecho e resposta opaca).
  if (url.hostname === "github.com" || url.hostname.endsWith("githubusercontent.com") || url.pathname.endsWith(".mp3")) return;

  // Só o que está dentro do escopo deste app (…/aulas-web/) é "do app".
  const doApp = url.origin === self.location.origin && url.pathname.startsWith(new URL(self.registration.scope).pathname);

  if (requisicao.mode === "navigate") {
    evento.respondWith(redePrimeiro(requisicao, "./index.html"));
  } else if (doApp) {
    evento.respondWith(cachePrimeiro(requisicao));
  } else if (url.pathname.startsWith("/aulas-conteudo/") && /^[0-9a-f]{12}$/.test(url.searchParams.get("v") ?? "")) {
    evento.respondWith(textoVersionado(evento, url.searchParams.get("v")));
  } else {
    evento.respondWith(redePrimeiro(requisicao)); // aulas-conteudo, aulas-api, contas-api
  }
});

async function redePrimeiro(requisicao, reserva) {
  const cache = await caches.open(VERSAO);
  try {
    const resposta = await fetch(requisicao);
    if (resposta.ok) cache.put(requisicao, resposta.clone());
    return resposta;
  } catch (erro) {
    // Sem rede: usa a cópia salva. O "?t=" anti-cache dos catálogos é ignorado na busca.
    const salva =
      (await cache.match(requisicao)) ||
      (await cache.match(requisicao, { ignoreSearch: true })) ||
      (reserva && (await cache.match(reserva)));
    if (salva) return salva;
    throw erro;
  }
}

async function cachePrimeiro(requisicao) {
  const cache = await caches.open(VERSAO);
  const salva = await cache.match(requisicao);
  if (salva) return salva;
  const resposta = await fetch(requisicao);
  if (resposta.ok) cache.put(requisicao, resposta.clone());
  return resposta;
}

// O hash do catálogo são os 12 primeiros dígitos do SHA-256 do arquivo. Logo depois de uma
// publicação o Pages ainda pode entregar o texto antigo no endereço novo: esse não é guardado.
async function textoVersionado(evento, hash) {
  const { request } = evento;
  const cache = await caches.open(VERSAO);
  const salva = await cache.match(request);
  if (salva) return salva;
  try {
    const resposta = await fetch(request);
    if (resposta.ok) evento.waitUntil(guardarTexto(cache, request, resposta.clone(), hash).catch(() => {}));
    return resposta;
  } catch (erro) {
    // Sem rede: serve a versão anterior do texto, se houver.
    const anterior = await cache.match(request, { ignoreSearch: true });
    if (anterior) return anterior;
    throw erro;
  }
}

async function guardarTexto(cache, requisicao, resposta, hash) {
  const resumo = await crypto.subtle.digest("SHA-256", await resposta.clone().arrayBuffer());
  const hex = [...new Uint8Array(resumo)].map((b) => b.toString(16).padStart(2, "0")).join("");
  if (!hex.startsWith(hash)) return;
  await cache.delete(requisicao, { ignoreSearch: true }); // a versão anterior
  await cache.put(requisicao, resposta);
}
