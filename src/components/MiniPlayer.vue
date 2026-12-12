<script setup>
// Player fino acima da barra inferior, para continuar ouvindo enquanto navega ou lê o texto da aula.
import { alternar, aulaAtual, duracao, tempo, tocando } from "../composables/useReprodutor.js";
import { formatarTempo, rotuloItem } from "../nucleo/formatos.js";

defineEmits(["abrir"]);
</script>

<template>
  <div v-if="aulaAtual" class="mini-player">
    <button class="corpo" @click="$emit('abrir', aulaAtual)">
      <span class="titulo-aula reticencias" style="display: block">{{ rotuloItem(aulaAtual) }} · {{ aulaAtual.titulo }}</span>
      <span class="detalhe">{{ formatarTempo(tempo) }} / {{ formatarTempo(duracao) }}</span>
    </button>
    <button class="tocar" :aria-label="tocando ? 'Pausar' : 'Tocar'" @click="alternar()">{{ tocando ? "❚❚" : "▶" }}</button>
  </div>
</template>
