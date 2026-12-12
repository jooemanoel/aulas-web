<script setup>
// Disciplinas do curso, com o macrotema como título (como os testamentos no app da Bíblia).
// Com um macrotema só (ex.: "1º ano"), o título não aparece.
defineProps({
  macrotemas: { type: Array, required: true },
  atual: { type: String, default: null },
  progresso: { type: Object, required: true },
});
defineEmits(["escolher"]);
</script>

<template>
  <section v-for="m in macrotemas" :key="m.modulo">
    <h3 v-if="macrotemas.length > 1" class="subtitulo">{{ m.titulo }}</h3>
    <ul class="opcoes">
      <li v-for="d in m.disciplinas" :key="d.secao">
        <button :class="{ atual: d.secao === atual }" :aria-current="d.secao === atual || undefined" @click="$emit('escolher', d)">
          <span class="corpo">{{ d.rotulo }}</span>
          <span class="contagem" title="Aulas concluídas">
            {{ d.aulas.filter((a) => progresso.aulas[a.id]?.concluida).length }}/{{ d.aulas.length }}
          </span>
        </button>
      </li>
    </ul>
  </section>
</template>
