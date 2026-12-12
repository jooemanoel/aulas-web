<script setup>
// Aulas de uma disciplina, com a situação e o progresso de cada uma.
import { formatarTempo, fracaoOuvida, rotuloItem } from "../nucleo/formatos.js";
import { soTexto } from "../nucleo/conteudo.js";

const props = defineProps({
  aulas: { type: Array, required: true },
  atual: { type: String, default: null },
  progresso: { type: Object, required: true },
});
defineEmits(["escolher"]);

function descrever(aula) {
  const p = props.progresso.aulas[aula.id];
  if (p?.concluida) return "Concluída";
  if (!aula.mp3) return soTexto(aula) ? "Aula em texto" : "Só texto";
  if (p?.posicao > 0 && p.total) return `${formatarTempo(p.posicao)} de ${formatarTempo(p.total)}`;
  return "Não iniciada";
}
</script>

<template>
  <ul class="opcoes">
    <li v-for="a in aulas" :key="a.id">
      <button :class="{ atual: a.id === atual }" :aria-current="a.id === atual || undefined" @click="$emit('escolher', a)">
        <span class="corpo">
          <strong>{{ rotuloItem(a) }} · {{ a.titulo }}</strong>
          <span class="detalhe">{{ descrever(a) }}</span>
          <span v-if="a.mp3" class="barra-progresso" aria-hidden="true">
            <span :style="{ width: `${Math.round(fracaoOuvida(progresso.aulas[a.id]) * 100)}%` }"></span>
          </span>
        </span>
        <span v-if="progresso.aulas[a.id]?.concluida" class="marca" aria-hidden="true">✓</span>
      </button>
    </li>
  </ul>
</template>
