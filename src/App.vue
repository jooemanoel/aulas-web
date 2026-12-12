<script setup>
// Componente raiz, no modelo do app da Bíblia: barra superior (curso, disciplina, aula e conta),
// a aula no meio e a barra inferior (texto, tema, busca, anterior e próxima). As escolhas abrem janelas.
// O app abre direto na última aula do curso. O mini player aparece, acima da barra inferior,
// quando o player da aula sai da vista ou quando o áudio que toca é de outra aula.
// O conteúdo vem do aulas-conteudo (GitHub Pages e releases); o progresso, do localStorage e,
// com login, da aulas-api.
import { computed, onMounted, onUnmounted, ref, watch } from "vue";
import BarraInferior from "./components/BarraInferior.vue";
import BarraSuperior from "./components/BarraSuperior.vue";
import BuscaTexto from "./components/BuscaTexto.vue";
import Janela from "./components/Janela.vue";
import ListaAulas from "./components/ListaAulas.vue";
import ListaCursos from "./components/ListaCursos.vue";
import ListaDisciplinas from "./components/ListaDisciplinas.vue";
import MiniPlayer from "./components/MiniPlayer.vue";
import PainelConta from "./components/PainelConta.vue";
import TelaAula from "./components/TelaAula.vue";
import TelaLogin from "./components/TelaLogin.vue";
import { aviso, avisar } from "./composables/useAviso.js";
import { encerrarSessao, usuario } from "./composables/useConta.js";
import { atualizarAula, atualizarGeral, progresso, sincronizacao, sincronizar } from "./composables/useProgresso.js";
import { aplicarVelocidade, aulaAtual } from "./composables/useReprodutor.js";
import { aulaInicial, cursoDaAula, macrotemas as agrupar, rotuloCurto, siglaCurso } from "./nucleo/navegacao.js";
import { gravarLocal, lerLocal } from "./services/armazenamento.js";
import { atualizarCatalogo, atualizarConcursos, catalogoLocal, concursosLocal } from "./services/conteudo.js";

const cursos = ref(concursosLocal());
const catalogo = ref(null);
const atualizando = ref(false);
const entrando = ref(false);
const aberta = ref(null); // id da aula na tela; null = a inicial do curso
const playerNaTela = ref(false); // a tela da aula avisa se o player dela está visível

/** Janela aberta: "curso", "disciplina", "aula", "busca", "conta" ou null. */
const janela = ref(null);
const disciplinaVista = ref(null); // seção mostrada na janela de aulas
const destino = ref(null); // trecho escolhido na busca: { aula, bloco }

// ---------- Curso, disciplina e aula atuais ----------

// Curso atual: o escolhido (sincronizado com a conta) ou, se só existe um, ele.
const cursoId = computed(() => progresso.value.concurso ?? (cursos.value.length === 1 ? cursos.value[0].id : null));
const curso = computed(
  () => cursos.value.find((c) => c.id === cursoId.value) ?? (cursoId.value ? { id: cursoId.value, nome: cursoId.value } : null)
);

// Última aula de cada curso, neste navegador (a conta guarda só a última de todos).
const ultimas = ref(lerLocal("ultimas", {}));
watch(
  () => progresso.value.ultima,
  (id) => {
    if (!id) return;
    ultimas.value = { ...ultimas.value, [cursoDaAula(id)]: id };
    gravarLocal("ultimas", ultimas.value);
  },
  { immediate: true, flush: "sync" }
);

const aulas = computed(() => catalogo.value?.aulas ?? []);
const aula = computed(
  () => aulas.value.find((a) => a.id === aberta.value) ?? aulaInicial(catalogo.value, progresso.value, ultimas.value)
);
const indice = computed(() => aulas.value.indexOf(aula.value));
const anterior = computed(() => aulas.value[indice.value - 1] ?? null);
const proxima = computed(() => (indice.value >= 0 ? (aulas.value[indice.value + 1] ?? null) : null));

const macrotemas = computed(() => (catalogo.value ? agrupar(catalogo.value) : []));
const disciplinas = computed(() => macrotemas.value.flatMap((m) => m.disciplinas));
const disciplina = computed(() => disciplinas.value.find((d) => d.secao === aula.value?.secao) ?? null);
const disciplinaDaJanela = computed(() => disciplinas.value.find((d) => d.secao === disciplinaVista.value) ?? disciplina.value);

// Ao abrir, a aula inicial acompanha a sincronização (a última pode ter sido em outro aparelho).
// Depois dela, fica fixa: uma sincronização no meio da leitura não troca a aula da tela.
const sincronizou = ref(false);
watch(
  () => sincronizacao.value.estado,
  (_, antes) => {
    if (antes === "sincronizando") sincronizou.value = true;
  }
);
watch(
  () => usuario.value?.id,
  () => (sincronizou.value = false)
);
watch(
  () => (aberta.value === null && (!usuario.value || sincronizou.value) ? (aula.value?.id ?? null) : null),
  (id) => {
    if (!id) return;
    aberta.value = id;
    history.replaceState({ aula: id }, "");
  },
  { immediate: true }
);

const emLeitura = computed(() => !entrando.value && !!cursoId.value);
const mostrarMiniPlayer = computed(
  () => !!aulaAtual.value && emLeitura.value && !(aulaAtual.value.id === aula.value?.id && playerNaTela.value)
);

watch(
  () => [aula.value?.id, entrando.value],
  () => {
    window.scrollTo(0, 0);
    document.title = aula.value && emLeitura.value ? `${rotuloCurto(aula.value)} ${aula.value.titulo} · Aulas` : "Aulas";
  },
  { flush: "post", immediate: true }
);
watch(usuario, (u) => {
  if (u) entrando.value = false;
});

// ---------- Conteúdo ----------

async function carregarCatalogo(id, { manual = false } = {}) {
  try {
    const novo = await atualizarCatalogo(id);
    if (cursoId.value !== id) return; // trocou de curso no meio
    const novas = catalogo.value ? novo.aulas.length - catalogo.value.aulas.length : 0;
    catalogo.value = novo;
    if (novas > 0) avisar(novas === 1 ? "1 aula nova na lista." : `${novas} aulas novas na lista.`);
    else if (manual) avisar("A lista já está atualizada.");
  } catch (erro) {
    if (cursoId.value === id && (manual || !catalogo.value)) avisar(`Sem conexão? ${erro.message}`, "erro");
  }
}

// Troca de curso: mostra o catálogo salvo e busca o mais novo.
watch(
  cursoId,
  (id) => {
    catalogo.value = id ? catalogoLocal(id) : null;
    if (id) carregarCatalogo(id);
  },
  { immediate: true, flush: "sync" }
);

async function atualizarManual() {
  atualizando.value = true;
  const lista = atualizarConcursos()
    .then((c) => (cursos.value = c))
    .catch(() => {});
  if (cursoId.value) await carregarCatalogo(cursoId.value, { manual: true });
  await lista;
  atualizando.value = false;
}

// ---------- Navegação ----------

function abrirJanela(qual) {
  disciplinaVista.value = null;
  janela.value = qual;
}
const fecharJanela = () => (janela.value = null);

const tituloJanela = computed(
  () =>
    ({ curso: "Curso", disciplina: "Disciplina", aula: disciplinaDaJanela.value?.rotulo ?? "Aula", busca: `Buscar em ${siglaCurso(curso.value)}`, conta: "Conta" })[janela.value] ?? ""
);

function escolherCurso(id) {
  fecharJanela();
  if (id === cursoId.value) return;
  history.pushState({}, "");
  aberta.value = null; // abre na última aula do curso escolhido
  atualizarGeral({ concurso: id });
}

// Depois da disciplina, já mostra as aulas dela (exceto se só houver uma).
function escolherDisciplina(d) {
  if (d.aulas.length === 1) return abrirAula(d.aulas[0]);
  disciplinaVista.value = d.secao;
  janela.value = "aula";
}

// Cada aula aberta entra no histórico do navegador.
function abrirAula(a) {
  fecharJanela();
  destino.value = null;
  if (a.id === aberta.value) return;
  aberta.value = a.id;
  atualizarGeral({ ultima: a.id, concurso: a.concurso });
  history.pushState({ aula: a.id }, "");
}

// Resultado da busca: abre a aula no trecho (ou no começo, se o escolhido foi o título).
function abrirResultado(a, bloco) {
  const mesma = a.id === aula.value?.id;
  abrirAula(a);
  if (bloco != null) destino.value = { aula: a.id, bloco };
  else if (mesma) window.scrollTo(0, 0);
}

// Teclado: "/" abre a busca, fora dos campos de texto.
function aoTeclar(e) {
  if (e.key !== "/" || e.ctrlKey || e.metaKey || e.altKey || janela.value || !aulas.value.length || !emLeitura.value) return;
  if (e.target.closest?.("input:not([type=range]), textarea")) return;
  e.preventDefault();
  abrirJanela("busca");
}

// No mini player: a aula que toca é a da tela → volta ao player dela; senão, abre a aula.
function abrirPeloMiniPlayer(a) {
  if (aula.value?.id === a.id) window.scrollTo({ top: 0, behavior: "smooth" });
  else abrirAula(a);
}

function aoNavegar(evento) {
  const id = evento.state?.aula ?? null;
  fecharJanela();
  entrando.value = false;
  destino.value = null;
  aberta.value = id;
  if (id) atualizarGeral({ concurso: cursoDaAula(id) });
}

function entrar() {
  fecharJanela();
  entrando.value = true;
}
function sair() {
  fecharJanela();
  encerrarSessao();
  avisar("Você saiu da conta.");
}

function marcarConcluida(a, concluida) {
  atualizarAula(a.id, concluida ? { concluida: true } : { concluida: false, posicao: 0, paragrafo: 0 });
}

// Velocidade vinda de outro aparelho pela sincronização.
watch(() => progresso.value.velocidade, aplicarVelocidade);

onMounted(() => {
  window.addEventListener("popstate", aoNavegar);
  window.addEventListener("keydown", aoTeclar);
  atualizarConcursos()
    .then((c) => (cursos.value = c))
    .catch(() => {
      if (!cursos.value.length) avisar("Sem conexão: não consegui buscar a lista de cursos.", "erro");
    });
});
onUnmounted(() => {
  window.removeEventListener("popstate", aoNavegar);
  window.removeEventListener("keydown", aoTeclar);
});
</script>

<template>
  <BarraSuperior
    :titulo="entrando ? 'Conta' : cursoId ? null : 'Aulas'"
    :curso="siglaCurso(curso)"
    :disciplina="disciplina?.titulo"
    :aula="aula ? rotuloCurto(aula) : ''"
    :usuario="usuario"
    :sincronizacao="sincronizacao"
    :mostrar-conta="!entrando"
    @abrir="abrirJanela"
  />

  <main class="pagina" :class="{ 'com-barra': emLeitura, 'com-mini-player': mostrarMiniPlayer }">
    <TelaLogin v-if="entrando" @voltar="entrando = false" />

    <section v-else-if="!cursoId" class="escolha-inicial">
      <h2>O que você quer estudar?</h2>
      <p class="detalhe">Dá para trocar a qualquer momento pela barra de cima. O progresso de cada curso é mantido.</p>
      <ListaCursos :cursos="cursos" :progresso="progresso" @escolher="escolherCurso" />
    </section>

    <TelaAula
      v-else-if="aula"
      :key="aula.id"
      :aula="aula"
      :disciplina="disciplina?.rotulo"
      :p="progresso.aulas[aula.id]"
      :proxima="proxima"
      :destino="destino?.aula === aula.id ? destino : null"
      @proxima="abrirAula(proxima)"
      @player-visivel="(v) => (playerNaTela = v)"
      @concluida="(c) => marcarConcluida(aula, c)"
    />

    <section v-else class="aviso">
      <p><strong>{{ curso?.nome }}</strong></p>
      <p v-if="catalogo">Este curso ainda não tem aulas.</p>
      <template v-else>
        <p>Buscando a lista de aulas… Sem internet, ela aparece quando a conexão voltar.</p>
        <button class="botao-pilula principal" :disabled="atualizando" @click="atualizarManual">Tentar de novo</button>
      </template>
    </section>
  </main>

  <MiniPlayer v-if="mostrarMiniPlayer" @abrir="abrirPeloMiniPlayer" />
  <BarraInferior v-if="emLeitura" :anterior="anterior" :proxima="proxima" @abrir="abrirAula" @buscar="abrirJanela('busca')" />

  <Janela :titulo="tituloJanela" :aberta="janela !== null" :alta="janela === 'busca'" @fechar="fecharJanela">
    <ListaCursos v-if="janela === 'curso'" :cursos="cursos" :atual="cursoId" :progresso="progresso" @escolher="escolherCurso" />
    <ListaDisciplinas
      v-else-if="janela === 'disciplina'"
      :macrotemas="macrotemas"
      :atual="aula?.secao"
      :progresso="progresso"
      @escolher="escolherDisciplina"
    />
    <ListaAulas
      v-else-if="janela === 'aula' && disciplinaDaJanela"
      :aulas="disciplinaDaJanela.aulas"
      :atual="aula?.id"
      :progresso="progresso"
      @escolher="abrirAula"
    />
    <BuscaTexto v-else-if="janela === 'busca'" :aulas="aulas" @escolher="abrirResultado" />
    <PainelConta
      v-else-if="janela === 'conta'"
      :usuario="usuario"
      :sincronizacao="sincronizacao"
      :atualizando="atualizando"
      @entrar="entrar"
      @sair="sair"
      @sincronizar="sincronizar"
      @atualizar="atualizarManual"
    />
  </Janela>

  <Transition name="aviso-rodape">
    <p v-if="aviso" class="aviso-rodape" :class="[aviso.tipo, { 'sobre-barra': emLeitura }]" role="status" aria-live="polite">{{ aviso.texto }}</p>
  </Transition>
</template>
