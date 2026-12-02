// Conteúdo das aulas, lido do GitHub Pages do repositório aulas-conteudo (ver nucleo/conteudo.js).
// A última lista de concursos e o último catálogo de cada concurso ficam no localStorage,
// para o app abrir sem internet. Roteiros e resumos ficam no cache do service worker.
import { catalogoValido, prepararCatalogo, urlArquivo, urlCatalogo, urlConcursos } from "../nucleo/conteudo.js";
import { gravarLocal, lerLocal } from "./armazenamento.js";

// "no-cache": o navegador sempre confere com o servidor (o Pages guarda por 10 minutos).
async function buscar(url, tipo = "json") {
  const resposta = await fetch(url, { cache: "no-cache" });
  if (!resposta.ok) throw new Error(`HTTP ${resposta.status}`);
  return tipo === "json" ? resposta.json() : resposta.text();
}

export const concursosLocal = () => lerLocal("concursos")?.concursos ?? [];

export async function atualizarConcursos() {
  const dados = await buscar(urlConcursos());
  if (!Array.isArray(dados?.concursos)) throw new Error("A lista de concursos recebida é inválida.");
  gravarLocal("concursos", dados);
  return dados.concursos;
}

export function catalogoLocal(concurso) {
  const salvo = lerLocal(`catalogo:${concurso}`);
  return catalogoValido(salvo) ? prepararCatalogo(salvo) : null;
}

export async function atualizarCatalogo(concurso) {
  let catalogo;
  try {
    catalogo = await buscar(urlCatalogo(concurso));
  } catch (erro) {
    throw new Error(`Não consegui buscar a lista de aulas (${erro?.message || erro}).`);
  }
  if (!catalogoValido(catalogo) || catalogo.concurso !== concurso) throw new Error("A lista de aulas recebida é inválida.");
  gravarLocal(`catalogo:${concurso}`, catalogo);
  return prepararCatalogo(catalogo);
}

const NOME_TIPO = { roteiro: "texto", resumo: "resumo", texto: "texto" };

/** Roteiro, resumo ou aula em texto formatado (aula.md); o endereço já leva o hash da versão publicada. */
export async function textoDaAula(aula, tipo = "roteiro") {
  try {
    return await buscar(urlArquivo(aula, tipo), "texto");
  } catch (erro) {
    throw new Error(`Não consegui baixar o ${NOME_TIPO[tipo]} da aula (${erro?.message || erro}).`);
  }
}
