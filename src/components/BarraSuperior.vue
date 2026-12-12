<script setup>
// Barra superior, no modelo do app da Bíblia: curso, disciplina e aula (cada um abre a sua
// janela) e, à direita, a conta. Sem curso escolhido ou no login, mostra só um título.
// O estado da sincronização é um ponto colorido no ícone da conta; os detalhes ficam na janela.
import { computed } from "vue";
import Icone from "./Icone.vue";

const props = defineProps({
  titulo: { type: String, default: null }, // no lugar dos seletores
  curso: { type: String, default: "" },
  disciplina: { type: String, default: "" },
  aula: { type: String, default: "" },
  usuario: { type: Object, default: null },
  sincronizacao: { type: Object, required: true },
  mostrarConta: { type: Boolean, default: true },
});
defineEmits(["abrir"]);

const ESTADOS = { pendente: "sem conexão", erro: "erro ao sincronizar", sincronizando: "sincronizando" };
const estado = computed(() => (props.usuario ? ESTADOS[props.sincronizacao.estado] : null));
const rotuloConta = computed(() =>
  props.usuario ? `Conta de ${props.usuario.nome}${estado.value ? ` (${estado.value})` : ""}` : "Conta"
);
</script>

<template>
  <header class="barra barra-superior">
    <h1 v-if="titulo" class="titulo-barra reticencias">{{ titulo }}</h1>
    <template v-else>
      <button class="botao-barra" :aria-label="`Escolher curso. Atual: ${curso}`" @click="$emit('abrir', 'curso')">
        <span class="reticencias">{{ curso }}</span><Icone nome="expandir" />
      </button>
      <button
        v-if="disciplina"
        class="botao-barra botao-disciplina"
        :aria-label="`Escolher disciplina. Atual: ${disciplina}`"
        :title="disciplina"
        @click="$emit('abrir', 'disciplina')"
      >
        <span class="reticencias">{{ disciplina }}</span><Icone nome="expandir" />
      </button>
      <span v-else class="botao-disciplina"></span>
      <button v-if="aula" class="botao-barra botao-aula" :aria-label="`Escolher aula. Atual: ${aula}`" @click="$emit('abrir', 'aula')">
        {{ aula }}<Icone nome="expandir" />
      </button>
    </template>

    <button v-if="mostrarConta" class="botao-icone botao-conta" :aria-label="rotuloConta" :title="rotuloConta" @click="$emit('abrir', 'conta')">
      <span v-if="usuario" class="inicial" aria-hidden="true">{{ usuario.nome.charAt(0).toUpperCase() }}</span>
      <Icone v-else nome="conta" />
      <span v-if="estado" class="ponto" :class="sincronizacao.estado" aria-hidden="true"></span>
    </button>
  </header>
</template>
