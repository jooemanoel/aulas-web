<script setup>
// Uma aula: player do MP3, velocidade, texto da aula, resumo e "concluída".
// O texto é a aula em texto formatado (aula.md), se houver; senão, o roteiro do áudio.
// No fim, o botão da próxima aula da lista.
import { computed, nextTick, onMounted, onUnmounted, ref, watch } from "vue";
import { soTexto } from "../nucleo/conteudo.js";
import { formatarTempo, paragrafos, rotuloItem } from "../nucleo/formatos.js";
import { textoDaAula } from "../services/conteudo.js";
import {
  abrir,
  alternar,
  aulaAtual,
  carregando,
  duracao,
  erroAudio,
  irPara,
  mudarVelocidade,
  pular,
  tempo,
  tocando,
  velocidade,
} from "../composables/useReprodutor.js";
import Resumo from "./Resumo.vue";

const props = defineProps({
  aula: { type: Object, required: true },
  disciplina: { type: String, default: "" }, // nome completo: na barra ele pode aparecer cortado
  p: { type: Object, default: null },
  proxima: { type: Object, default: null },
  destino: { type: Object, default: null }, // { bloco }: trecho escolhido na busca
});
const emit = defineEmits(["concluida", "proxima", "player-visivel"]);

const VELOCIDADES = [0.8, 1, 1.25, 1.5, 1.75, 2];
const formatado = !!props.aula.urlTexto;
const soLeitura = soTexto(props.aula);
const ativa = computed(() => aulaAtual.value?.id === props.aula.id);
// Sem MP3 só há texto: abre direto nele.
const aba = ref(props.aula.mp3 ? null : "texto"); // null | "texto" | "resumo"
let rolado = null; // último destino já mostrado
const textos = ref({ texto: null, resumo: null });
const erros = ref({ texto: null, resumo: null });

// Abre no player sem interromper outra aula que esteja tocando.
onMounted(() => {
  if (props.aula.mp3 && !(tocando.value && !ativa.value)) abrir(props.aula);
});

watch(aba, async (qual) => {
  if (!qual || textos.value[qual] != null) return;
  try {
    textos.value[qual] = await textoDaAula(props.aula, qual === "resumo" ? "resumo" : formatado ? "texto" : "roteiro");
  } catch (erro) {
    erros.value[qual] = erro.message;
  }
}, { immediate: true });

// Trecho escolhido na busca: abre o texto, rola até o bloco e o destaca. Cada escolha é um objeto
// novo: escolher o mesmo trecho outra vez também rola.
const raiz = ref(null);
watch(
  () => [props.destino, props.destino && textos.value.texto],
  async ([destino, texto]) => {
    raiz.value?.querySelector(".destacado")?.classList.remove("destacado");
    if (!destino) return;
    aba.value = "texto";
    if (texto == null || rolado === destino) return; // volta aqui quando o texto chegar
    rolado = destino;
    await nextTick();
    const el = raiz.value?.querySelector(`[data-bloco="${destino.bloco}"]`);
    if (!el) return;
    el.classList.add("destacado");
    el.scrollIntoView({ block: "start" });
  },
  { immediate: true, flush: "post" }
);

// Linhas em maiúsculas são os títulos dos blocos do roteiro.
const blocos = computed(() =>
  (textos.value.texto ? paragrafos(textos.value.texto) : []).map((t) => ({ t, titulo: /\p{Lu}/u.test(t) && t === t.toUpperCase() }))
);

const mostrarTempo = computed(() => (ativa.value ? tempo.value : props.p?.posicao || 0));
const mostrarDuracao = computed(() => (ativa.value && duracao.value ? duracao.value : props.p?.total || 0));

// Avisa o App se o player desta aula está visível. Quando não está (rolou o texto ou
// outra aula está tocando), o App mostra o mini player no rodapé.
const elPlayer = ref(null);
// A aula abre no topo, com o player na vista; o observador corrige ao rolar.
const playerNaVista = ref(true);
let observador = null;
onMounted(() => {
  if (!elPlayer.value) return;
  // As margens descontam a barra de cima e, embaixo, a barra inferior com o mini player.
  observador = new IntersectionObserver(([e]) => (playerNaVista.value = e.isIntersecting), { rootMargin: "-56px 0px -120px 0px" });
  observador.observe(elPlayer.value);
});
onUnmounted(() => observador?.disconnect());
watch(
  () => ativa.value && playerNaVista.value,
  (v) => emit("player-visivel", v),
  { immediate: true }
);

function tocar() {
  if (ativa.value) alternar();
  else abrir(props.aula, { tocar: true });
}

function alternarAba(qual) {
  aba.value = aba.value === qual ? null : qual;
}
</script>

<template>
  <section ref="raiz">
    <p class="detalhe disciplina-aula">{{ disciplina }}</p>
    <h2 class="titulo-aula-tela">{{ rotuloItem(aula) }} · {{ aula.titulo }}</h2>

    <div v-if="aula.mp3" ref="elPlayer" class="cartao-base player">
      <p v-if="!ativa && tocando" class="detalhe" style="margin-top: 0">
        Outra aula está tocando. Toque em ▶ para trocar para esta.
      </p>
      <input
        type="range"
        min="0"
        :max="mostrarDuracao || 1"
        step="1"
        :value="mostrarTempo"
        :disabled="!ativa || !duracao"
        aria-label="Posição do áudio"
        @change="irPara(Number($event.target.value))"
      />
      <div class="tempos">
        <span>{{ formatarTempo(mostrarTempo) }}</span>
        <span>{{ carregando && ativa ? "carregando…" : "" }}</span>
        <span>{{ formatarTempo(mostrarDuracao) }}</span>
      </div>
      <div class="controles">
        <button class="pular" :disabled="!ativa" aria-label="Voltar 15 segundos" @click="pular(-15)">−15s</button>
        <button class="tocar" :aria-label="ativa && tocando ? 'Pausar' : 'Tocar'" @click="tocar">
          {{ ativa && tocando ? "❚❚" : "▶" }}
        </button>
        <button class="pular" :disabled="!ativa" aria-label="Avançar 30 segundos" @click="pular(30)">+30s</button>
      </div>
      <div class="velocidades" role="group" aria-label="Velocidade">
        <button v-for="v in VELOCIDADES" :key="v" :class="{ ativo: velocidade === v }" @click="mudarVelocidade(v)">
          {{ String(v).replace(".", ",") }}x
        </button>
      </div>
      <p v-if="ativa && erroAudio" class="detalhe" role="alert">{{ erroAudio }}</p>
    </div>
    <p v-else-if="!soLeitura" class="aviso">Esta aula ainda não tem áudio: leia o texto abaixo.</p>

    <div class="abas">
      <button v-if="!soLeitura" :class="{ ativo: aba === 'texto' }" @click="alternarAba('texto')">
        {{ aba === "texto" ? "Ocultar texto" : "Mostrar texto" }}
      </button>
      <button v-if="aula.resumo" :class="{ ativo: aba === 'resumo' }" @click="alternarAba('resumo')">
        {{ aba === "resumo" ? "Ocultar resumo" : "Resumo" }}
      </button>
    </div>

    <template v-if="aba">
      <p v-if="erros[aba]" class="aviso erro">{{ erros[aba] }}</p>
      <p v-else-if="textos[aba] == null" class="detalhe">Carregando…</p>
      <div v-else-if="aba === 'texto' && formatado" class="cartao-base"><Resumo :markdown="textos.texto" /></div>
      <div v-else-if="aba === 'texto'" class="cartao-base texto-aula">
        <p v-for="(b, i) in blocos" :key="i" :data-bloco="i" :class="{ 'titulo-bloco': b.titulo }">{{ b.t }}</p>
      </div>
      <div v-else class="cartao-base"><Resumo :markdown="textos.resumo" /></div>
    </template>

    <div class="acoes-aula">
      <button v-if="!p?.concluida" class="botao-secundario" @click="emit('concluida', true)">Marcar como concluída</button>
      <button v-else class="botao-secundario" @click="emit('concluida', false)">Concluída ✓ · desfazer</button>
    </div>

    <button v-if="proxima" class="cartao-base proxima-aula" @click="emit('proxima')">
      <span class="rotulo">Próxima aula</span>
      <span class="titulo-proxima">{{ rotuloItem(proxima) }} · {{ proxima.titulo }}</span>
      <span class="seta" aria-hidden="true">›</span>
    </button>
  </section>
</template>
