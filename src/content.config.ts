import { defineCollection } from 'astro:content';
import { glob } from 'astro/loaders';
import { z } from 'astro/zod';

// Posts do blog: um arquivo Markdown por texto em content/blog/, editados pelo painel /admin.
const blog = defineCollection({
  loader: glob({ pattern: '**/*.md', base: './content/blog' }),
  schema: z.object({
    titulo: z.string(),
    data: z.coerce.date(),
    tema: z.string(),
    resumo: z.string().optional().default(''),
    imagem: z.string().optional().nullable(),
    destaque: z.boolean().optional().default(false),
    rascunho: z.boolean().optional().default(false),
  }),
});

export const collections = { blog };
