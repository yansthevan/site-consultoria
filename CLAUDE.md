# Site Yan Begnini · Estratégia e Gestão

Site pessoal de apresentação da consultoria de Yan Begnini (Chapecó, SC). Todo o conteúdo é em português do Brasil.

## Como editar o conteúdo

Pelo painel em **yan.pro.br/admin**: entre com "Sign In Using Access Token" (token do GitHub com permissão de escrita em *Contents* neste repositório). Cada alteração publicada vira um commit no `main`, e a action monta e publica o site no cPanel em cerca de um minuto.

- **Blog**: um arquivo Markdown por texto em `content/blog/`. "Rascunho" marcado = não aparece no site. As pautas sugeridas estão como rascunho.
- **Páginas**: os textos de Início, Sobre, Consultoria e Blog ficam em `content/paginas/*.json`. Nos títulos, `*palavra*` vira itálico cobre; nos textos longos, linha em branco separa parágrafos.
- **Contato e rodapé**: e-mail, WhatsApp, cidade e assinatura em `content/site.json`.
- **Fotos**: enviadas pelo painel para `public/uploads/` (convertidas para WebP). Sem foto, a página mostra o espaço reservado com a descrição.

## Estrutura

Site estático gerado com [Astro](https://astro.build). Painel de conteúdo: [Sveltia CMS](https://sveltiacms.app).

- `content/`: todo o texto do site (editado pelo painel)
- `src/pages/`: `index.astro` (início), `sobre.astro`, `consultoria.astro`, `blog/index.astro` (lista com filtros por tema), `blog/[slug].astro` (cada texto), `404.astro`
- `src/layouts/Base.astro`: `<head>` com metatags, barra do topo e menu em tela cheia
- `src/components/`: `Foto.astro` (foto ou espaço reservado), `Newsletter.astro` (rodapé do blog)
- `src/lib/texto.ts`: formatação dos textos do painel (`*destaque*`, parágrafos, vídeo do YouTube/Vimeo, datas)
- `public/admin/`: o painel (`index.html` e `config.yml`, que define os campos editáveis)
- `public/assets/site.css`: estilos compartilhados e a cor de destaque (`--accent`)
- `public/assets/site.js`: menu, barra do topo que some ao rolar, contadores animados, filtros do blog
- `public/.htaccess`: endereços sem `.html` (`/sobre`, `/consultoria`, `/blog/titulo`); os antigos com `.html` redirecionam (301). A lista do blog fica em `/blog/`
- `.github/workflows/deploy.yml`: a cada push no `main`, roda `npm run build` e envia a pasta `dist/` por FTPS para a `public_html`

Os estilos de cada seção continuam inline no HTML, como no site original. Para rodar localmente: `npm install` e `npm run dev`.

## Identidade visual

- Preto e branco: fundo `#0B0B0B`, texto `#F2F2F2` (e o inverso nas seções claras)
- Cor de destaque: cobre `#B5643C`, usada com moderação (palavras em itálico, números, um botão por seção)
- Tipografia: DM Serif Display nos títulos, Inter no texto (Google Fonts)
- Movimento: textos que surgem ao rolar (`animation-timeline: view()`, com fallback visível), contadores, menu que entra em sequência
- Respeitar `prefers-reduced-motion`

## Decisões do dono do site (não reverter)

- Não mostrar valores de faturamento, preços nem frequência de visitas da consultoria
- Crescimento: "17× o faturamento, seis anos após minha entrada na empresa" (sem citar anos)
- Pessoas: "60+" no grupo, cerca de 50 só na fábrica
- A parte sobre a Projeção/DGA é um relato pessoal, não propaganda da empresa: sem link nem descrição comercial
- Contato: e-mail contato@yan.pro.br; WhatsApp https://wa.me/5549999834104 (o número pode mudar para um comercial)
- Domínio previsto: yan.pro.br

## Pendências

- [ ] Fotos: enviar pelo painel (retrato, fotos de arquivo, galeria com 6 fotos)
- [ ] Vídeo institucional: colar o link do YouTube ou Vimeo no painel (Páginas → Sobre → quadro de destaque)
- [x] Blog: publicação pelo painel `/admin`. As sugestões de pauta estão como rascunho
- [ ] Newsletter: o formulário ainda não envia para nenhum serviço
- [ ] Assinatura manuscrita do Yan no lugar do nome em texto, mais adiante
- [x] Favicon: quadrado arredondado preto com "YB" em DM Serif Display (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`)
- [x] Imagem de compartilhamento (Open Graph): `og-image.png` (1200×630), com metatags og:/twitter: e canonical em cada página
