<script setup>
// Busca textual nas aulas do curso aberto: resultados por aula, com os trechos encontrados.
import { computed, watch } from "vue";
import { useBusca } from "../composables/useBusca.js";
import { trecho } from "../nucleo/busca.js";
import { rotuloItem } from "../nucleo/formatos.js";

const props = defineProps({ aulas: { type: Array, required: true } });
/** (aula, id do bloco) — sem bloco quando o escolhido é o título da aula. */
const emit = defineEmits(["escolher"]);

const { termo, valida, resultado, preparo, faltaram, expandidas, preparar, aplicar, aoDigitar, expandir } = useBusca();

const TRECHOS_POR_AULA = 3;

watch(() => props.aulas, preparar, { immediate: true });

const plural = (n, um, varios) => `${n.toLocaleString("pt-BR")} ${n === 1 ? um : varios}`;
const resumo = computed(() => {
  const { total, aulas } = resultado.value;
  const ondeAulas = plural(aulas.length, "aula", "aulas");
  return total ? `${plural(total, "trecho", "trechos")} em ${ondeAulas}` : `${ondeAulas}, pelo título`;
});

// Os trechos são cortados e marcados só quando aparecem.
const grupos = computed(() =>
  resultado.value.aulas.map(({ aula, blocos }) => {
    const vistos = expandidas.value.has(aula.id) ? blocos : blocos.slice(0, TRECHOS_POR_AULA);
    return {
      aula,
      restantes: blocos.length - vistos.length,
      trechos: vistos.map((b) => ({ id: b.id, partes: trecho(b.texto, resultado.value.termos) })),
    };
  })
);
</script>

<template>
  <div class="busca">
    <form class="campo-busca" role="search" @submit.prevent="aplicar">
      <input
        v-model="termo"
        data-foco
        type="search"
        enterkeyhint="search"
        autocomplete="off"
        spellcheck="false"
        placeholder="Buscar nas aulas…"
        aria-label="Texto a buscar"
        @input="aoDigitar"
      />
    </form>

    <p class="estado-busca" role="status">
      <template v-if="preparo">Preparando a busca…</template>
      <template v-else-if="!valida">
        Digite uma palavra, uma expressão ou uma lei, como “art. 37” ou “8.112”. Acentos e maiúsculas são ignorados.
      </template>
      <template v-else-if="!resultado.aulas.length">Nada encontrado nas aulas deste curso.</template>
      <template v-else>
        {{ resumo }}<template v-if="resultado.separadas">. A expressão inteira não aparece: estes têm todas as palavras</template>
      </template>
    </p>
    <progress v-if="preparo" class="preparo-busca" :value="preparo.carregadas" :max="preparo.total" aria-label="Aulas carregadas"></progress>

    <p v-if="!preparo && faltaram" class="estado-busca">
      Sem conexão? {{ plural(faltaram, "aula não foi baixada e ficou", "aulas não foram baixadas e ficaram") }} fora da busca.
      <button class="botao-texto" @click="preparar(aulas)">Tentar de novo</button>
    </p>

    <section v-for="g in grupos" :key="g.aula.id" class="grupo-busca">
      <button class="aula-busca" @click="emit('escolher', g.aula, null)">{{ rotuloItem(g.aula) }} · {{ g.aula.titulo }}</button>
      <ul class="resultados">
        <li v-for="t in g.trechos" :key="t.id">
          <button @click="emit('escolher', g.aula, t.id)">
            <template v-for="(p, i) in t.partes" :key="i"
              ><mark v-if="p[1]">{{ p[0] }}</mark
              ><template v-else>{{ p[0] }}</template></template
            >
          </button>
        </li>
      </ul>
      <button v-if="g.restantes" class="botao-texto" @click="expandir(g.aula.id)">
        Mostrar mais {{ plural(g.restantes, "trecho", "trechos") }} desta aula
      </button>
    </section>
  </div>
</template>
