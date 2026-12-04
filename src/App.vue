<script setup>
// Componente raiz: escolha do concurso → lista de aulas ↔ aula, com mini player no rodapé.
// Na aula, o mini player aparece quando o player da própria aula sai da vista (ao rolar o
// texto) ou quando o áudio que toca é de outra aula.
// O conteúdo vem do aulas-conteudo (GitHub Pages e releases); o progresso, do localStorage e,
// com login, da aulas-api.
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import BarraSuperior from "./components/BarraSuperior.vue";
import EscolhaConcurso from "./components/EscolhaConcurso.vue";
import ListaAulas from "./components/ListaAulas.vue";
import MiniPlayer from "./components/MiniPlayer.vue";
import TelaAula from "./components/TelaAula.vue";
import { soTexto } from "./nucleo/conteudo.js";
import TelaLogin from "./components/TelaLogin.vue";
import { aviso, avisar } from "./composables/useAviso.js";
import { encerrarSessao, usuario } from "./composables/useConta.js";
import { atualizarAula, atualizarGeral, progresso, sincronizacao } from "./composables/useProgresso.js";
import { aplicarVelocidade, aulaAtual } from "./composables/useReprodutor.js";
import { rotuloItem } from "./nucleo/formatos.js";
import { atualizarCatalogo, atualizarConcursos, catalogoLocal, concursosLocal } from "./services/conteudo.js";

const concursos = ref(concursosLocal());
const entrando = ref(false);
const escolhendo = ref(false);
const aberta = ref(null); // id da aula na tela
const atualizando = ref(false);
const catalogo = ref(null);
// A tela da aula avisa se o player dela está visível.
const playerNaTela = ref(false);

// Concurso atual: o escolhido (sincronizado com a conta) ou, se só existe um, ele.
const concursoId = computed(
  () => progresso.value.concurso ?? (concursos.value.length === 1 ? concursos.value[0].id : null)
);
const concurso = computed(() => concursos.value.find((c) => c.id === concursoId.value) ?? null);
const telaConcursos = computed(() => !entrando.value && (escolhendo.value || !concursoId.value));
// A aula tocando pode ser de outro concurso (trocou com o áudio tocando): abre pelo player.
const aula = computed(() => {
  if (!aberta.value || entrando.value || telaConcursos.value) return null;
  return catalogo.value?.aulas.find((a) => a.id === aberta.value) ?? (aulaAtual.value?.id === aberta.value ? aulaAtual.value : null);
});

// Próxima aula na ordem da lista (a aula aberta pode ser de outro concurso: aí não há).
const proxima = computed(() => {
  const aulas = catalogo.value?.aulas ?? [];
  const i = aula.value ? aulas.findIndex((a) => a.id === aula.value.id) : -1;
  return i >= 0 ? (aulas[i + 1] ?? null) : null;
});
const mostrarMiniPlayer = computed(
  () => !!aulaAtual.value && !entrando.value && !telaConcursos.value && !(aula.value && playerNaTela.value)
);

const titulo = computed(() =>
  entrando.value ? "Conta" : telaConcursos.value ? "Concursos" : aula.value ? rotuloItem(aula.value) : "Aulas"
);

watch(entrando, () => window.scrollTo(0, 0));
watch(usuario, (u) => {
  if (u) entrando.value = false;
});

async function carregarCatalogo(id, { manual = false } = {}) {
  try {
    const novo = await atualizarCatalogo(id);
    if (concursoId.value !== id) return; // trocou de concurso no meio
    const novas = catalogo.value ? novo.aulas.length - catalogo.value.aulas.length : 0;
    catalogo.value = novo;
    if (novas > 0) avisar(`${novas} aula(s) nova(s) na lista.`);
    else if (manual) avisar("A lista já está atualizada.");
  } catch (erro) {
    if (manual || !catalogo.value) avisar(`Sem conexão? ${erro.message}`, "erro");
  }
}

// Troca de concurso: mostra o catálogo salvo e busca o mais novo.
watch(
  concursoId,
  (id) => {
    catalogo.value = id ? catalogoLocal(id) : null;
    if (id) carregarCatalogo(id);
  },
  { immediate: true }
);

async function atualizarManual() {
  atualizando.value = true;
  atualizarConcursos().then((c) => (concursos.value = c)).catch(() => {});
  await carregarCatalogo(concursoId.value, { manual: true });
  atualizando.value = false;
}

function escolherConcurso(id) {
  escolhendo.value = false;
  aberta.value = null;
  if (id !== concursoId.value) atualizarGeral({ concurso: id });
}

// Abrir uma aula entra no histórico do navegador: o "voltar" do navegador volta para a lista.
function abrirAula(a) {
  playerNaTela.value = false;
  aberta.value = a.id;
  // Aulas com áudio viram "a última" ao tocar; as em texto, ao abrir.
  if (soTexto(a)) atualizarGeral({ ultima: a.id });
  history.pushState({ aula: a.id }, "");
  window.scrollTo(0, 0);
}
// No mini player: a aula que toca é a da tela → volta ao player dela; senão, abre a aula.
function abrirPeloMiniPlayer(a) {
  if (aula.value?.id === a.id) window.scrollTo({ top: 0, behavior: "smooth" });
  else abrirAula(a);
}
function voltarParaLista() {
  if (history.state?.aula) history.back();
  else aberta.value = null;
}
function aoNavegar(evento) {
  aberta.value = evento.state?.aula ?? null;
}

function marcarConcluida(a, concluida) {
  atualizarAula(a.id, concluida ? { concluida: true } : { concluida: false, posicao: 0, paragrafo: 0 });
}

// Velocidade vinda de outro aparelho pela sincronização.
watch(() => progresso.value.velocidade, aplicarVelocidade);

onMounted(() => {
  window.addEventListener("popstate", aoNavegar);
  atualizarConcursos()
    .then((c) => (concursos.value = c))
    .catch(() => {
      if (!concursos.value.length) avisar("Sem conexão: não consegui buscar a lista de concursos.", "erro");
    });
});
onUnmounted(() => window.removeEventListener("popstate", aoNavegar));
</script>

<template>
  <BarraSuperior
    :titulo="titulo"
    :logado="!!usuario"
    :sincronizacao="sincronizacao"
    :entrando="entrando"
    @entrar="entrando = true"
    @sair="encerrarSessao"
  />

  <main class="pagina" :class="{ 'com-mini-player': !!aulaAtual }">
    <TelaLogin v-if="entrando" @voltar="entrando = false" />

    <template v-else-if="telaConcursos">
      <button v-if="concursoId" class="botao-link voltar" @click="escolhendo = false">← Voltar</button>
      <EscolhaConcurso :concursos="concursos" :atual="concursoId" @escolher="escolherConcurso" />
    </template>

    <TelaAula
      v-else-if="aula"
      :key="aula.id"
      :aula="aula"
      :grupos="catalogo?.grupos ?? {}"
      :p="progresso.aulas[aula.id]"
      :proxima="proxima"
      @voltar="voltarParaLista"
      @proxima="abrirAula(proxima)"
      @player-visivel="(v) => (playerNaTela = v)"
      @concluida="(c) => marcarConcluida(aula, c)"
    />

    <section v-else-if="!catalogo" class="aviso">
      <p><strong>{{ concurso?.nome ?? "Concurso" }}</strong></p>
      <p>Buscando a lista de aulas… Sem internet, ela aparece quando a conexão voltar.</p>
      <div class="acoes">
        <button class="botao-principal" :disabled="atualizando" @click="atualizarManual">Tentar de novo</button>
        <button v-if="concursos.length > 1" class="botao-secundario" @click="escolhendo = true">Trocar concurso</button>
      </div>
    </section>

    <ListaAulas
      v-else
      :catalogo="catalogo"
      :concurso="concurso"
      :pode-trocar="concursos.length > 1"
      :progresso="progresso"
      :atualizando="atualizando"
      @abrir="abrirAula"
      @trocar="escolhendo = true"
      @atualizar="atualizarManual"
    />
  </main>

  <MiniPlayer v-if="mostrarMiniPlayer" @abrir="abrirPeloMiniPlayer" />

  <Transition name="aviso-rodape">
    <p v-if="aviso" class="aviso-rodape" :class="aviso.tipo" role="status" aria-live="polite">{{ aviso.texto }}</p>
  </Transition>
</template>
