// Campos editáveis de cada página do site, usados para montar os formulários do painel.
// Tipos: string, text, number, image, boolean, select, date, markdown, object, list, strings, blocks.
// "destaque: true" mostra a dica de *asteriscos* e o botão que destaca a seleção em itálico cobre.

const seo = {
  name: 'seo',
  label: 'Busca e compartilhamento',
  type: 'object',
  description: 'Como a página aparece no Google e na prévia de links do WhatsApp e LinkedIn.',
  fields: [
    { name: 'titulo', label: 'Título da aba e do Google', type: 'string' },
    { name: 'descricao', label: 'Descrição', type: 'text' },
  ],
};

const PARAGRAFOS = 'Deixe uma linha em branco entre os parágrafos.';

export const PAGINAS = [
  {
    id: 'inicio',
    titulo: 'Início',
    caminho: 'content/paginas/inicio.json',
    url: '/',
    icone: 'home',
    secoes: [
      {
        name: 'abertura', label: 'Abertura', type: 'object',
        fields: [
          { name: 'titulo', label: 'Nome', type: 'string', destaque: true },
          { name: 'subtitulo', label: 'Subtítulo', type: 'string' },
        ],
      },
      {
        name: 'sobre', label: 'Sobre (resumo)', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          { name: 'titulo', label: 'Título', type: 'string', destaque: true },
          { name: 'texto', label: 'Texto', type: 'text', hint: PARAGRAFOS, linhas: 8 },
          { name: 'link_texto', label: 'Texto do link para a página Sobre', type: 'string' },
        ],
      },
      {
        name: 'numeros', label: 'Em números', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          {
            name: 'itens', label: 'Números', singular: 'número', type: 'list',
            resumo: (i) => `${i.valor ?? ''}${i.sufixo || ''} ${i.descricao || ''}`,
            fields: [
              { name: 'valor', label: 'Número', type: 'number', hint: 'Só o número. Ele conta a partir do zero quando aparece na tela.' },
              { name: 'sufixo', label: 'Depois do número', type: 'string', hint: 'Ex.: × ou +' },
              { name: 'descricao', label: 'Descrição', type: 'string' },
            ],
          },
        ],
      },
      {
        name: 'como_trabalho', label: 'Como trabalho', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          { name: 'titulo', label: 'Título', type: 'string', destaque: true },
          { name: 'link_texto', label: 'Texto do link para a Consultoria', type: 'string' },
          {
            name: 'itens', label: 'Itens', singular: 'item', type: 'list', numerado: true,
            resumo: (i) => i.titulo,
            fields: [
              { name: 'titulo', label: 'Título', type: 'string' },
              { name: 'texto', label: 'Texto', type: 'text' },
            ],
          },
        ],
      },
      {
        name: 'contato', label: 'Contato', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          { name: 'titulo', label: 'Título', type: 'string', destaque: true },
        ],
      },
      seo,
    ],
  },
  {
    id: 'sobre',
    titulo: 'Sobre',
    caminho: 'content/paginas/sobre.json',
    url: '/sobre',
    icone: 'user',
    secoes: [
      {
        name: 'abertura', label: 'Abertura', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          { name: 'titulo', label: 'Título', type: 'string', destaque: true },
          { name: 'texto', label: 'Texto', type: 'text' },
          { name: 'retrato', label: 'Retrato', type: 'image', proporcao: '4 / 5', hint: 'Foto vertical (proporção 4:5).' },
          { name: 'retrato_descricao', label: 'Descrição do retrato', type: 'string', hint: 'Lida por leitores de tela. Sem foto, aparece no espaço reservado.' },
        ],
      },
      {
        name: 'blocos', label: 'História', singular: 'bloco', type: 'blocks',
        description: 'Capítulos, fotos e o quadro de destaque, na ordem em que aparecem no site. Os capítulos são numerados sozinhos (01, 02...).',
        tipos: [
          {
            name: 'capitulo', label: 'Capítulo',
            resumo: (b) => [b.rotulo, b.titulo].filter(Boolean).join(': '),
            fields: [
              { name: 'rotulo', label: 'Rótulo', type: 'string' },
              { name: 'titulo', label: 'Título', type: 'string', destaque: true },
              { name: 'texto', label: 'Texto', type: 'text', hint: PARAGRAFOS, linhas: 10 },
              { name: 'frase_final', label: 'Frase final em destaque (opcional)', type: 'string', destaque: true },
              { name: 'link_texto', label: 'Texto do link (opcional)', type: 'string' },
              { name: 'link_url', label: 'Endereço do link', type: 'string', hint: 'Ex.: /consultoria' },
            ],
          },
          {
            name: 'fotos', label: 'Fotos',
            resumo: (b) => {
              const n = (b.fotos || []).length;
              return n === 1 ? '1 foto, largura toda' : `${n} fotos lado a lado`;
            },
            fields: [
              {
                name: 'fotos', label: 'Fotos', singular: 'foto', type: 'list',
                hint: 'Uma foto ocupa a largura toda (16:7). Duas ou mais ficam lado a lado (4:3).',
                resumo: (f) => f.descricao,
                fields: [
                  { name: 'imagem', label: 'Foto', type: 'image', proporcao: '4 / 3' },
                  { name: 'descricao', label: 'Descrição', type: 'string', hint: 'Lida por leitores de tela. Sem foto, aparece no espaço reservado.' },
                ],
              },
            ],
          },
          {
            name: 'destaque', label: 'Quadro de destaque com vídeo',
            resumo: (b) => (b.titulo || '').replace(/\*/g, ''),
            fields: [
              { name: 'rotulo', label: 'Rótulo', type: 'string' },
              { name: 'titulo', label: 'Título', type: 'string', destaque: true },
              { name: 'texto', label: 'Texto', type: 'text', hint: PARAGRAFOS, linhas: 10 },
              { name: 'video_url', label: 'Link do vídeo', type: 'string', hint: 'Cole o link do YouTube ou do Vimeo.' },
              { name: 'video_legenda', label: 'Nome do vídeo', type: 'string' },
            ],
          },
        ],
      },
      {
        name: 'arquivo', label: 'Arquivo (galeria)', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          {
            name: 'fotos', label: 'Fotos', singular: 'foto', type: 'list', hint: 'Fotos quadradas (1:1).',
            resumo: (f) => f.descricao,
            fields: [
              { name: 'imagem', label: 'Foto', type: 'image', proporcao: '1 / 1' },
              { name: 'descricao', label: 'Descrição', type: 'string' },
            ],
          },
        ],
      },
      {
        name: 'contato', label: 'Contato', type: 'object',
        fields: [{ name: 'titulo', label: 'Título', type: 'string', destaque: true }],
      },
      seo,
    ],
  },
  {
    id: 'consultoria',
    titulo: 'Consultoria',
    caminho: 'content/paginas/consultoria.json',
    url: '/consultoria',
    icone: 'briefcase',
    secoes: [
      {
        name: 'abertura', label: 'Abertura', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          { name: 'titulo', label: 'Título', type: 'string', destaque: true },
          { name: 'texto', label: 'Texto', type: 'text' },
        ],
      },
      {
        name: 'para_quem', label: 'Para quem é', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          { name: 'titulo', label: 'Título', type: 'text', destaque: true, linhas: 3 },
          { name: 'texto', label: 'Texto', type: 'text', linhas: 2 },
          {
            name: 'cartoes', label: 'Cartões', singular: 'cartão', type: 'list', numerado: true,
            resumo: (c) => c.titulo,
            fields: [
              { name: 'titulo', label: 'Título', type: 'string' },
              { name: 'texto', label: 'Texto', type: 'text', hint: PARAGRAFOS },
              { name: 'papel_rotulo', label: 'Rótulo do papel', type: 'string' },
              { name: 'papel_texto', label: 'Texto do papel', type: 'text' },
            ],
          },
          { name: 'fecho', label: 'Frase de fechamento', type: 'text', destaque: true, linhas: 3 },
          { name: 'botao', label: 'Texto do botão', type: 'string' },
        ],
      },
      {
        name: 'frentes', label: 'Frentes', singular: 'frente', type: 'list', numerado: true,
        description: 'Cada frente vira um botão no topo da página e uma seção numerada.',
        resumo: (f) => f.nome,
        fields: [
          { name: 'nome', label: 'Nome', type: 'string' },
          { name: 'resumo', label: 'Resumo', type: 'text', linhas: 2 },
          { name: 'itens', label: 'Itens', singular: 'item', type: 'strings' },
        ],
      },
      {
        name: 'como_funciona', label: 'Como funciona', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          { name: 'titulo', label: 'Título', type: 'string', destaque: true },
          {
            name: 'etapas', label: 'Etapas', singular: 'etapa', type: 'list', numerado: true,
            resumo: (e) => e.titulo,
            fields: [
              { name: 'titulo', label: 'Título', type: 'string' },
              { name: 'texto', label: 'Texto', type: 'text' },
            ],
          },
        ],
      },
      {
        name: 'formato', label: 'Formato', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          { name: 'titulo', label: 'Título', type: 'string', destaque: true },
          { name: 'texto', label: 'Texto', type: 'text' },
          { name: 'botao', label: 'Texto do botão', type: 'string' },
        ],
      },
      {
        name: 'contato', label: 'Contato', type: 'object',
        fields: [{ name: 'titulo', label: 'Título', type: 'string', destaque: true }],
      },
      seo,
    ],
  },
  {
    id: 'blog',
    titulo: 'Página do blog',
    caminho: 'content/paginas/blog.json',
    url: '/blog/',
    icone: 'blog',
    secoes: [
      {
        name: 'abertura', label: 'Abertura', type: 'object',
        fields: [
          { name: 'rotulo', label: 'Rótulo', type: 'string' },
          { name: 'titulo', label: 'Título', type: 'string', destaque: true },
          { name: 'texto', label: 'Texto', type: 'text' },
        ],
      },
      { name: 'sem_textos', label: 'Mensagem quando não há textos publicados', type: 'text', linhas: 2 },
      {
        name: 'newsletter', label: 'Assinatura por e-mail', type: 'object',
        fields: [
          { name: 'titulo', label: 'Título', type: 'string', destaque: true },
          { name: 'texto', label: 'Texto', type: 'string' },
          { name: 'campo', label: 'Exemplo no campo de e-mail', type: 'string' },
          { name: 'botao', label: 'Texto do botão', type: 'string' },
        ],
      },
      seo,
    ],
  },
];

export const CONFIGURACOES = {
  id: 'site',
  titulo: 'Contato e rodapé',
  caminho: 'content/site.json',
  url: '/',
  icone: 'settings',
  secoes: [
    {
      name: '', label: 'Contato', type: 'object', raiz: true,
      description: 'Usados no menu, nos botões de contato e no rodapé de todas as páginas.',
      fields: [
        { name: 'email', label: 'E-mail de contato', type: 'string' },
        { name: 'whatsapp_url', label: 'Link do WhatsApp', type: 'string', hint: 'Formato: https://wa.me/55 + DDD + número, só números.' },
        { name: 'whatsapp_botao', label: 'Texto do botão do WhatsApp', type: 'string' },
        { name: 'cidade', label: 'Cidade', type: 'string' },
      ],
    },
    {
      name: '', label: 'Identificação', type: 'object', raiz: true,
      fields: [
        { name: 'nome', label: 'Nome do site', type: 'string' },
        { name: 'assinatura', label: 'Assinatura do rodapé', type: 'string' },
      ],
    },
  ],
};

export const TEMAS = ['Gestão', 'Estratégia', 'Comercial', 'Tecnologia', 'Pessoas'];

export const CAMPOS_POST = [
  { name: 'titulo', label: 'Título', type: 'string', obrigatorio: true },
  { name: 'resumo', label: 'Resumo', type: 'text', linhas: 2, hint: 'Uma ou duas frases. Aparece na lista do blog e na prévia do link no WhatsApp e LinkedIn.' },
];

export const CAMPOS_POST_LATERAL = [
  { name: 'data', label: 'Data', type: 'date' },
  { name: 'tema', label: 'Tema', type: 'select', opcoes: TEMAS },
  { name: 'destaque', label: 'Destaque no topo do blog', type: 'boolean', hint: 'Se mais de um estiver marcado, vale o mais recente.' },
  { name: 'imagem', label: 'Imagem de capa (opcional)', type: 'image', proporcao: '16 / 8', hint: 'Aparece no topo do texto e na prévia do link.' },
];
