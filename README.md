# Site Yan Begnini · Estratégia e Gestão

Site pessoal de apresentação da consultoria de Yan Begnini (Chapecó, SC). Todo o conteúdo é em português do Brasil.

## Estrutura

- `index.html`: página inicial (abertura com o nome, sobre resumido, números, como trabalho, contato)
- `sobre.html`: biografia completa (capítulos 01 a 04, quadro "Metade da minha vida" com vídeo institucional, galeria de arquivo)
- `consultoria.html`: a consultoria (para quem é, cinco frentes, como funciona, formato, contato)
- `blog.html`: lista de posts com filtros por tema e assinatura por e-mail
- `assets/site.css`: estilos compartilhados e a cor de destaque (`--accent`)
- `assets/site.js`: menu em tela cheia, barra do topo que some ao rolar, contadores animados, filtros do blog
- `.htaccess`: endereços sem `.html` (`/sobre`, `/consultoria`, `/blog`); os antigos com `.html` redirecionam (301). Links internos e assets usam caminhos absolutos (`/sobre`, `/assets/site.css`)

HTML, CSS e JavaScript puros, sem dependências nem etapa de build. Os estilos de cada seção estão inline no HTML.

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

- [ ] Fotos: substituir cada `div[data-picture-slot]` por `<img>` (retrato, fotos de arquivo, galeria com 6 fotos)
- [ ] Vídeo institucional em `sobre.html`: trocar o espaço "[LINK DO VÍDEO]" por um embed do YouTube ou Vimeo
- [ ] Blog: os títulos atuais são sugestões de pauta e as datas estão como "[DATA]". Definir como publicar os posts toda semana (ex.: Astro com arquivos Markdown ou um CMS)
- [ ] Newsletter: o formulário ainda não envia para nenhum serviço
- [ ] Assinatura manuscrita do Yan no lugar do nome em texto, mais adiante
- [x] Favicon: quadrado arredondado preto com "YB" em DM Serif Display (`favicon.svg`, `favicon.ico`, `apple-touch-icon.png`)
- [x] Imagem de compartilhamento (Open Graph): `og-image.png` (1200×630), com metatags og:/twitter: e canonical em cada página
