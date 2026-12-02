<script setup>
// Aulas do concurso agrupadas por módulo e seção do edital, com o progresso de cada uma.
import { computed } from "vue";
import { agruparPorSecao, formatarTempo, fracaoOuvida, rotuloItem } from "../nucleo/formatos.js";
import { soTexto } from "../nucleo/conteudo.js";

const props = defineProps({
  catalogo: { type: Object, required: true },
  concurso: { type: Object, default: null },
  podeTrocar: { type: Boolean, default: false },
  progresso: { type: Object, required: true },
  atualizando: { type: Boolean, default: false },
});
defineEmits(["abrir", "trocar", "atualizar"]);

const secoes = computed(() =>
  agruparPorSecao(props.catalogo).map((g, i, todos) => ({ ...g, novoModulo: i === 0 || todos[i - 1].modulo !== g.modulo }))
);
const ultima = computed(() => props.catalogo.aulas.find((a) => a.id === props.progresso.ultima) ?? null);
const concluidas = computed(() => props.catalogo.aulas.filter((a) => props.progresso.aulas[a.id]?.concluida).length);

function descrever(aula) {
  const p = props.progresso.aulas[aula.id];
  if (p?.concluida) return "Concluída";
  if (!aula.mp3) return soTexto(aula) ? "Aula em texto" : "Só texto";
  if (p?.posicao > 0 && p.total) return `${formatarTempo(p.posicao)} de ${formatarTempo(p.total)}`;
  return "Não iniciada";
}
</script>

<template>
  <section>
    <div class="concurso-atual">
      <div>
        <strong>{{ concurso?.nome ?? catalogo.concurso }}</strong>
        <div class="detalhe">{{ catalogo.aulas.length }} aulas · {{ concluidas }} concluída(s)</div>
      </div>
      <div class="acoes">
        <button class="botao-link" :disabled="atualizando" @click="$emit('atualizar')">
          {{ atualizando ? "Atualizando…" : "Atualizar lista" }}
        </button>
        <button v-if="podeTrocar" class="botao-link" @click="$emit('trocar')">Trocar concurso</button>
      </div>
    </div>

    <button v-if="ultima" class="continuar" @click="$emit('abrir', ultima)">
      <span class="rotulo">CONTINUAR</span>
      <span class="titulo-aula" style="display: block">{{ rotuloItem(ultima) }} · {{ ultima.titulo }}</span>
      <span class="detalhe">{{ descrever(ultima) }}</span>
    </button>

    <template v-for="s in secoes" :key="s.secao">
      <h2 v-if="s.novoModulo" class="modulo">{{ s.tituloModulo }}</h2>
      <h3 class="secao">{{ s.secao }} · {{ s.titulo }}</h3>
      <ul class="aulas">
        <li v-for="aula in s.aulas" :key="aula.id">
          <button class="item-aula" @click="$emit('abrir', aula)">
            <span class="marca" aria-hidden="true">{{ progresso.aulas[aula.id]?.concluida ? "✓" : "" }}</span>
            <span class="corpo">
              <span class="titulo-aula">{{ rotuloItem(aula) }} · {{ aula.titulo }}</span>
              <span class="detalhe" style="display: block">{{ descrever(aula) }}</span>
              <span class="barra-progresso" aria-hidden="true">
                <span :style="{ width: `${Math.round(fracaoOuvida(progresso.aulas[aula.id]) * 100)}%` }"></span>
              </span>
            </span>
          </button>
        </li>
      </ul>
    </template>
  </section>
</template>
