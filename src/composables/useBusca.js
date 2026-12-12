// Estado da busca textual no curso aberto. O termo fica guardado enquanto o app está aberto:
// ao voltar à busca depois de abrir um resultado, a lista continua lá.
// As aulas do curso (cerca de 1 MB compactado nas 83 da CGU) são baixadas na primeira busca e
// indexadas em memória; o service worker guarda os textos, e as próximas visitas não baixam de novo.
import { computed, ref, shallowRef } from "vue";
import { buscar, consultaValida, indexar } from "../nucleo/busca.js";
import { textoDaAula } from "../services/conteudo.js";

const DOWNLOADS_JUNTOS = 8;

const termo = ref(""); // o que está no campo
const consulta = ref(""); // o que foi buscado (com um pequeno atraso)
const aulas = shallowRef([]);
const indice = shallowRef(new Map()); // id da aula → indexar(...); trocado inteiro quando fica pronto
/** Preparo da busca: { carregadas, total } ou null quando pronto. */
const preparo = ref(null);
const faltaram = ref(0); // aulas que não deu para baixar
const expandidas = ref(new Set()); // aulas com todos os trechos à mostra

const guardadas = new Map(); // endereço do texto (com o hash da versão) → indexar(...)
const enderecoTexto = (a) => a.urlTexto ?? a.urlRoteiro;
let rodada = 0;
let espera = null;

/** Baixa e indexa o que falta das aulas do curso. Chamado ao abrir a busca e quando a lista muda. */
async function preparar(lista) {
  const minha = ++rodada;
  aulas.value = lista;
  faltaram.value = 0;
  const comTexto = lista.filter(enderecoTexto);
  const fila = comTexto.filter((a) => !guardadas.has(enderecoTexto(a)));
  const total = comTexto.length;
  let falhas = 0;
  if (fila.length) {
    preparo.value = { carregadas: total - fila.length, total };
    const baixar = async () => {
      while (fila.length && minha === rodada) {
        const aula = fila.shift();
        try {
          const texto = await textoDaAula(aula, aula.urlTexto ? "texto" : "roteiro");
          guardadas.set(enderecoTexto(aula), indexar(texto, !!aula.urlTexto));
        } catch {
          falhas++;
        }
        if (minha === rodada) preparo.value = { carregadas: preparo.value.carregadas + 1, total };
      }
    };
    await Promise.all(Array.from({ length: DOWNLOADS_JUNTOS }, baixar));
    if (minha !== rodada) return; // trocou de curso no meio
  }
  indice.value = new Map(comTexto.map((a) => [a.id, guardadas.get(enderecoTexto(a)) ?? []]));
  faltaram.value = falhas;
  preparo.value = null;
}

function aplicar() {
  clearTimeout(espera);
  if (consulta.value === termo.value) return;
  consulta.value = termo.value;
  expandidas.value = new Set();
}

function aoDigitar() {
  clearTimeout(espera);
  espera = setTimeout(aplicar, 200);
}

const valida = computed(() => consultaValida(consulta.value));
const resultado = computed(() => buscar(preparo.value ? [] : aulas.value, indice.value, consulta.value));

const expandir = (id) => (expandidas.value = new Set(expandidas.value).add(id));

export const useBusca = () => ({ termo, valida, resultado, preparo, faltaram, expandidas, preparar, aplicar, aoDigitar, expandir });
