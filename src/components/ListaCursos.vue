<script setup>
// Cursos por categoria (Concursos, Conhecimentos, Escola...). Fica na janela "Curso" e, na
// primeira vez, na própria página. A escolha vai para o progresso (concurso) e é sincronizada.
import { computed } from "vue";
import { concluidasNoCurso, cursosPorCategoria } from "../nucleo/navegacao.js";

const props = defineProps({
  cursos: { type: Array, required: true },
  atual: { type: String, default: null },
  progresso: { type: Object, required: true },
});
defineEmits(["escolher"]);

const grupos = computed(() => cursosPorCategoria(props.cursos));

function detalhe(c) {
  const total = c.totalAulas ?? 0;
  const feitas = concluidasNoCurso(props.progresso, c.id);
  const aulas = total === 0 ? "nenhuma aula ainda" : total === 1 ? "1 aula" : `${total} aulas`;
  return [c.banca, aulas, feitas ? `${feitas} concluída${feitas > 1 ? "s" : ""}` : null].filter(Boolean).join(" · ");
}
</script>

<template>
  <p v-if="!cursos.length" class="detalhe">Buscando a lista de cursos…</p>
  <section v-for="g in grupos" :key="g.nome">
    <h3 v-if="grupos.length > 1" class="subtitulo">{{ g.nome }}</h3>
    <ul class="opcoes">
      <li v-for="c in g.cursos" :key="c.id">
        <button :class="{ atual: c.id === atual }" :aria-current="c.id === atual || undefined" @click="$emit('escolher', c.id)">
          <span class="corpo">
            <strong>{{ c.nome }}</strong>
            <span class="detalhe">{{ detalhe(c) }}</span>
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>
