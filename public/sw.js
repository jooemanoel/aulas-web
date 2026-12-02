// Service worker: permite instalar o app e abri-lo mesmo sem internet.
//
// Estratégias de cache:
//   - Arquivos do próprio app (JS, CSS, ícones): CACHE PRIMEIRO. O Vite põe um hash no
//     nome (index-Bx12.js), então um arquivo com o mesmo nome nunca muda.
//   - Páginas (navegação), conteúdo das aulas e API: REDE PRIMEIRO, com o cache como reserva.
//     O conteúdo (jooemanoel.github.io/aulas-conteudo/) fica na MESMA origem que este app,
//     mas muda a cada publicação: por isso não pode cair no "cache primeiro".
//   - Áudios (release do GitHub): não passam por aqui. A resposta não tem CORS e seria
//     opaca; o <audio> toca direto da rede.
//
// Ao mudar este arquivo de forma relevante, troque a VERSAO: o cache antigo é apagado.

const VERSAO = "aulas-v1";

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
    caches.keys().then((nomes) => Promise.all(nomes.filter((nome) => nome !== VERSAO).map((nome) => caches.delete(nome))))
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
