import { getCollection } from 'astro:content';
import { minutosLeitura } from './texto';

// Posts publicados (sem os rascunhos), do mais novo para o mais antigo.
export async function postsPublicados() {
  const todos = await getCollection('blog', ({ data }) => !data.rascunho);
  return todos
    .map((p) => ({ ...p, minutos: minutosLeitura(p.body) }))
    .sort((a, b) => b.data.data.getTime() - a.data.data.getTime());
}

// Ordem dos filtros por tema na página do blog.
export const TEMAS = ['Gestão', 'Estratégia', 'Comercial', 'Tecnologia', 'Pessoas'];
