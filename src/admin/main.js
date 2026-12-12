// Painel de conteúdo do site: yan.pro.br/admin
import './admin.css';
import YAML from 'yaml';
import { h, icone, aviso, confirmar, tempoAtras, slug } from './ui.js';
import * as gh from './github.js';
import { PAGINAS, CONFIGURACOES, CAMPOS_POST, CAMPOS_POST_LATERAL, TEMAS } from './schema.js';
import { campo } from './formularios.js';
import { editorTexto } from './editor.js';
import { arquivosPendentes, limparPendentes } from './imagens.js';

const SITE = 'https://yan.pro.br';
const app = document.getElementById('app');

const estado = {
  usuario: null,
  sujo: false,
  hashAtual: location.hash,
  posts: null, // cache da lista do blog
  publicacao: { situacao: 'ocioso', run: null }, // ocioso | publicando | ok | erro
};

// ------------------------------------------------------------------ alterações não salvas
function marcarSujo(v) {
  estado.sujo = v;
  document.body.classList.toggle('tem-alteracoes', v);
}
window.addEventListener('beforeunload', (e) => { if (estado.sujo) { e.preventDefault(); e.returnValue = ''; } });
window.addEventListener('hashchange', () => {
  if (estado.sujo && location.hash !== estado.hashAtual) {
    if (!window.confirm('Há alterações não salvas. Sair mesmo assim e perder essas alterações?')) {
      history.replaceState(null, '', estado.hashAtual);
      return;
    }
    marcarSujo(false);
  }
  estado.hashAtual = location.hash;
  rotear();
});

// ------------------------------------------------------------------ início
async function iniciar() {
  if (!gh.token.get()) return telaLogin();
  app.replaceChildren(h('div', { class: 'carregando-tela' }, h('div', { class: 'spinner' })));
  try {
    estado.usuario = await gh.usuarioAtual();
    montarEstrutura();
    rotear();
    atualizarPublicacao();
  } catch (e) {
    if (e.status === 401) { gh.token.clear(); return telaLogin('Sua sessão expirou. Entre de novo com um token válido.'); }
    app.replaceChildren(h('div', { class: 'carregando-tela' }, h('p', null, 'Não foi possível conectar ao GitHub. Confira a internet e recarregue a página.')));
  }
}

function sair() {
  if (estado.sujo && !window.confirm('Há alterações não salvas. Sair mesmo assim?')) return;
  marcarSujo(false);
  gh.token.clear();
  estado.usuario = null;
  estado.posts = null;
  history.replaceState(null, '', location.pathname);
  telaLogin();
}

// ------------------------------------------------------------------ login
function marca(grande = false) {
  return h('div', { class: `marca${grande ? ' marca-grande' : ''}` },
    h('span', { class: 'marca-yb' }, 'YB'),
    h('span', { class: 'marca-texto' }, h('strong', null, 'Yan Begnini'), h('small', null, 'Estratégia e Gestão')));
}

function telaLogin(mensagem) {
  document.title = 'Entrar · Painel Yan Begnini';
  const entrada = h('input', { id: 'token', class: 'entrada', type: 'password', autocomplete: 'off', spellcheck: 'false', placeholder: 'github_pat_…', required: true });
  const erro = h('p', { class: 'erro', role: 'alert', hidden: !mensagem }, mensagem || '');
  const botao = h('button', { type: 'submit', class: 'btn btn-primary btn-largo' }, 'Entrar');
  const form = h('form', { class: 'login-form' },
    h('label', { class: 'campo-rotulo', for: 'token' }, 'Token de acesso do GitHub'),
    entrada, erro, botao);
  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    erro.hidden = true;
    botao.disabled = true;
    botao.replaceChildren(h('span', { class: 'spinner spinner-claro' }), 'Entrando…');
    try {
      estado.usuario = await gh.entrar(entrada.value.trim());
      history.replaceState(null, '', '#/');
      estado.hashAtual = '#/';
      montarEstrutura();
      rotear();
      atualizarPublicacao();
    } catch (err) {
      erro.textContent = err.message || 'Não foi possível entrar.';
      erro.hidden = false;
      botao.disabled = false;
      botao.textContent = 'Entrar';
    }
  });

  const ajuda = h('details', { class: 'login-ajuda' },
    h('summary', null, 'Como gerar o token'),
    h('ol', null,
      h('li', null, 'No GitHub, abra ', h('a', { href: 'https://github.com/settings/personal-access-tokens/new', target: '_blank', rel: 'noopener' }, 'Settings → Developer settings → Fine-grained tokens → Generate new token'), '.'),
      h('li', null, 'Em ', h('strong', null, 'Repository access'), ', escolha ', h('strong', null, 'Only select repositories'), ' e marque ', h('code', null, 'site-consultoria'), '.'),
      h('li', null, 'Em ', h('strong', null, 'Permissions'), ', adicione ', h('strong', null, 'Contents: Read and write'), ' e ', h('strong', null, 'Actions: Read-only'), ' (para ver o andamento da publicação).'),
      h('li', null, 'Gere o token, copie e cole aqui. Ele fica salvo só neste navegador até você sair.')));

  app.replaceChildren(h('main', { class: 'login' },
    h('div', { class: 'login-cartao' },
      marca(true),
      h('h1', null, 'Painel do site'),
      h('p', { class: 'login-sub' }, 'Entre para editar os textos, as fotos e o blog.'),
      form, ajuda)));
  entrada.focus();
}

// ------------------------------------------------------------------ estrutura (topo + menu lateral)
let principal, menu, pilulaPublicacao;

function itemMenu(rota, nome, nomeIcone) {
  return h('a', { href: rota, class: 'menu-item', 'data-rota': rota, title: nome }, icone(nomeIcone, 20), h('span', null, nome));
}

function grupoMenu(titulo, itens) {
  const lista = h('div', { class: 'menu-grupo-itens' }, itens);
  const botao = h('button', { type: 'button', class: 'menu-grupo-titulo', 'aria-expanded': 'true' }, h('span', null, titulo), icone('up', 16));
  botao.addEventListener('click', () => {
    const aberto = botao.getAttribute('aria-expanded') === 'true';
    botao.setAttribute('aria-expanded', String(!aberto));
    lista.hidden = aberto;
  });
  return h('div', { class: 'menu-grupo' }, botao, lista);
}

function avatar(tamanho = 40) {
  const u = estado.usuario;
  const inicial = ((u && (u.name || u.login)) || '?').trim()[0].toUpperCase();
  const el = h('span', { class: 'avatar', style: { width: `${tamanho}px`, height: `${tamanho}px`, fontSize: `${Math.round(tamanho * 0.42)}px` } }, inicial);
  if (u && u.avatar_url) {
    const img = h('img', { src: u.avatar_url, alt: '' });
    img.onerror = () => img.remove();
    el.append(img);
  }
  return el;
}

function montarEstrutura() {
  document.title = 'Painel · Yan Begnini';
  pilulaPublicacao = h('a', { class: 'pilula', href: gh.linkActions, target: '_blank', rel: 'noopener', hidden: true });
  const recolher = h('button', { type: 'button', class: 'btn-icone recolher', title: 'Recolher menu', 'aria-label': 'Recolher menu' }, icone('chevronLeft', 22));
  recolher.addEventListener('click', () => document.body.classList.toggle('menu-recolhido'));
  const abrirMenu = h('button', { type: 'button', class: 'btn-icone abrir-menu', 'aria-label': 'Abrir menu' }, icone('menu', 22));
  abrirMenu.addEventListener('click', () => document.body.classList.toggle('menu-aberto'));

  const contaMenu = h('div', { class: 'conta-menu', hidden: true },
    h('div', { class: 'conta-menu-info' }, h('strong', null, estado.usuario.name || estado.usuario.login), h('small', null, `@${estado.usuario.login}`)),
    h('a', { href: SITE, target: '_blank', rel: 'noopener', class: 'conta-menu-item' }, icone('external', 18), 'Abrir o site'),
    h('button', { type: 'button', class: 'conta-menu-item', onclick: sair }, icone('logout', 18), 'Sair'));
  const conta = h('div', { class: 'conta' },
    h('button', { type: 'button', class: 'conta-botao', 'aria-label': 'Conta', onclick: (e) => { e.stopPropagation(); contaMenu.hidden = !contaMenu.hidden; } }, avatar(36)),
    contaMenu);
  document.addEventListener('click', () => { contaMenu.hidden = true; });

  menu = h('nav', { class: 'menu', 'aria-label': 'Seções do painel' },
    h('div', { class: 'menu-itens' },
      itemMenu('#/', 'Painel de Controle', 'layout'),
      itemMenu('#/blog', 'Textos do blog', 'pen')),
    grupoMenu('Páginas do site', PAGINAS.map((p) => itemMenu(`#/pagina/${p.id}`, p.titulo, p.icone))),
    grupoMenu('Configurações', [itemMenu('#/config', CONFIGURACOES.titulo, CONFIGURACOES.icone)]),
    h('a', { class: 'menu-item menu-site', href: SITE, target: '_blank', rel: 'noopener' }, icone('external', 20), h('span', null, 'Ver o site')));
  menu.addEventListener('click', (e) => { if (e.target.closest('a')) document.body.classList.remove('menu-aberto'); });

  principal = h('main', { class: 'principal', id: 'conteudo' });
  app.replaceChildren(
    h('header', { class: 'topo' },
      h('div', { class: 'topo-esq' }, abrirMenu, h('a', { href: '#/', class: 'topo-marca' }, marca()), recolher),
      h('div', { class: 'topo-dir' }, pilulaPublicacao, conta)),
    h('div', { class: 'corpo' }, menu, h('div', { class: 'fundo-menu', onclick: () => document.body.classList.remove('menu-aberto') }), principal));
}

function marcarMenu(rota) {
  menu.querySelectorAll('.menu-item').forEach((a) => {
    const r = a.getAttribute('data-rota');
    a.classList.toggle('ativo', r === rota || (r === '#/blog' && rota.startsWith('#/blog')));
  });
}

// ------------------------------------------------------------------ rotas
// Cada troca de tela ganha um número; uma tela que terminou de carregar depois de outra ter sido aberta não é desenhada.
let visao = 0;
const novaVisao = () => ++visao;
const vigente = (v) => v === visao;

function rotear() {
  if (!estado.usuario) return;
  const rota = location.hash || '#/';
  const partes = rota.replace(/^#\/?/, '').split('/').filter(Boolean);
  principal.scrollTo?.(0, 0);
  window.scrollTo(0, 0);
  if (partes[0] === 'blog' && partes[1]) { marcarMenu('#/blog'); return telaPost(partes[1] === 'novo' ? null : decodeURIComponent(partes[1])); }
  if (partes[0] === 'blog') { marcarMenu('#/blog'); return telaBlog(); }
  if (partes[0] === 'pagina') {
    const p = PAGINAS.find((x) => x.id === partes[1]);
    if (p) { marcarMenu(rota); return telaPagina(p); }
  }
  if (partes[0] === 'config') { marcarMenu('#/config'); return telaPagina(CONFIGURACOES); }
  marcarMenu('#/');
  return telaPainel();
}

function carregando() {
  principal.replaceChildren(h('div', { class: 'carregando-area' }, h('div', { class: 'spinner' }), h('span', null, 'Carregando…')));
}
function falha(e, tentar) {
  principal.replaceChildren(h('div', { class: 'cartao cartao-erro' },
    h('h2', null, 'Não foi possível carregar'),
    h('p', null, e.message || String(e)),
    h('button', { type: 'button', class: 'btn btn-primary', onclick: tentar }, 'Tentar de novo')));
}

// ------------------------------------------------------------------ publicação (deploy)
function mostrarPublicacao() {
  const { situacao, run } = estado.publicacao;
  if (!pilulaPublicacao) return;
  const conf = {
    publicando: ['publicando', h('span', { class: 'spinner spinner-mini' }), 'Publicando no site…'],
    ok: ['ok', icone('check', 16), 'Site atualizado'],
    erro: ['erro', icone('alert', 16), 'Falha ao publicar'],
  }[situacao];
  if (!conf) { pilulaPublicacao.hidden = true; return; }
  pilulaPublicacao.hidden = false;
  pilulaPublicacao.className = `pilula pilula-${conf[0]}`;
  pilulaPublicacao.href = run ? run.html_url : gh.linkActions;
  pilulaPublicacao.replaceChildren(conf[1], h('span', null, conf[2]));
  document.querySelectorAll('[data-status-site]').forEach((el) => el.replaceWith(statusSite()));
}

let acompanhando = null;
function acompanharPublicacao(sha) {
  estado.publicacao = { situacao: 'publicando', run: null };
  mostrarPublicacao();
  const inicio = Date.now();
  const id = (acompanhando = Symbol());
  const checar = async () => {
    if (acompanhando !== id) return;
    try {
      const run = await gh.execucaoDoCommit(sha);
      if (run && run.status === 'completed') {
        const ok = run.conclusion === 'success';
        estado.publicacao = { situacao: ok ? 'ok' : 'erro', run };
        mostrarPublicacao();
        aviso(ok ? 'Site atualizado. As alterações já estão no ar.' : 'A publicação falhou. Abra o aviso no topo para ver o motivo.', ok ? 'ok' : 'erro', 6000);
        if (ok) setTimeout(() => { if (acompanhando === id && estado.publicacao.situacao === 'ok') { estado.publicacao.situacao = 'ocioso'; mostrarPublicacao(); } }, 20000);
        return;
      }
      if (run) estado.publicacao.run = run;
    } catch (e) {
      if (e.status === 403 || e.status === 404) { estado.publicacao = { situacao: 'ocioso', run: null }; mostrarPublicacao(); return; }
    }
    if (Date.now() - inicio < 8 * 60 * 1000) setTimeout(checar, 5000);
    else { estado.publicacao.situacao = 'ocioso'; mostrarPublicacao(); }
  };
  setTimeout(checar, 4000);
}

async function atualizarPublicacao() {
  try {
    const run = await gh.ultimaExecucao();
    if (!run) return;
    if (run.status !== 'completed') acompanharPublicacao(run.head_sha);
    else { estado.ultimaRun = run; document.querySelectorAll('[data-status-site]').forEach((el) => el.replaceWith(statusSite())); }
  } catch {}
}

function statusSite() {
  const { situacao } = estado.publicacao;
  const run = estado.ultimaRun;
  let icon, titulo, sub;
  if (situacao === 'publicando') { icon = h('span', { class: 'spinner' }); titulo = 'Publicando…'; sub = 'As alterações aparecem no site em cerca de um minuto.'; }
  else if (situacao === 'erro') { icon = h('span', { class: 'status-bola erro' }, icone('alert', 18)); titulo = 'A última publicação falhou'; sub = 'Abra os detalhes para ver o motivo.'; }
  else if (run && run.conclusion && run.conclusion !== 'success') { icon = h('span', { class: 'status-bola erro' }, icone('alert', 18)); titulo = 'A última publicação falhou'; sub = tempoAtras(run.updated_at); }
  else { icon = h('span', { class: 'status-bola ok' }, icone('check', 18)); titulo = 'No ar'; sub = run ? `Atualizado ${tempoAtras(run.updated_at)}` : 'yan.pro.br'; }
  return h('div', { class: 'status-site', 'data-status-site': '' }, icon, h('div', null, h('strong', null, titulo), h('small', null, sub)));
}

// ------------------------------------------------------------------ tela: painel de controle
async function telaPainel() {
  const v = novaVisao();
  document.title = 'Painel de Controle · Yan Begnini';
  const u = estado.usuario;
  const resumoBlog = h('div', { class: 'resumo-blog' }, h('span', { class: 'spinner' }));
  principal.replaceChildren(
    h('div', { class: 'pagina-topo' }, h('div', null, h('h1', null, 'Painel de Controle'))),
    h('div', { class: 'grade-painel' },
      h('section', { class: 'cartao cartao-boasvindas' },
        avatar(56),
        h('div', { class: 'boasvindas-texto' }, h('strong', null, 'Bem-vindo'), h('span', null, u.name || u.login)),
        h('button', { type: 'button', class: 'btn btn-ghost', onclick: sair }, icone('logout', 18), 'Sair')),
      h('section', { class: 'cartao cartao-site' },
        h('h2', { class: 'cartao-titulo' }, 'Site'),
        statusSite(),
        h('div', { class: 'cartao-acoes' },
          h('a', { class: 'btn btn-ghost btn-sm', href: SITE, target: '_blank', rel: 'noopener' }, icone('external', 16), 'Abrir o site'),
          h('a', { class: 'btn btn-ghost btn-sm', href: gh.linkActions, target: '_blank', rel: 'noopener' }, 'Histórico de publicações'))),
      h('section', { class: 'cartao cartao-blog' },
        h('h2', { class: 'cartao-titulo' }, 'Blog'),
        resumoBlog,
        h('div', { class: 'cartao-acoes' },
          h('a', { class: 'btn btn-primary btn-sm', href: '#/blog/novo' }, icone('plus', 16), 'Novo texto'),
          h('a', { class: 'btn btn-ghost btn-sm', href: '#/blog' }, 'Ver todos')))),
    h('h2', { class: 'secao-titulo' }, 'Páginas do site'),
    h('div', { class: 'grade-paginas' },
      [...PAGINAS, CONFIGURACOES].map((p) => h('a', { class: 'cartao cartao-link', href: p === CONFIGURACOES ? '#/config' : `#/pagina/${p.id}` },
        h('span', { class: 'cartao-link-icone' }, icone(p.icone, 22)),
        h('span', { class: 'cartao-link-texto' }, h('strong', null, p.titulo), h('small', null, p === CONFIGURACOES ? 'E-mail, WhatsApp, cidade' : `yan.pro.br${p.url === '/' ? '' : p.url}`)),
        icone('chevronRight', 18)))),
  );
  try {
    const posts = await carregarPosts();
    if (!vigente(v)) return;
    const pub = posts.filter((p) => !p.dados.rascunho).length;
    resumoBlog.replaceChildren(
      h('div', { class: 'numero-grande' }, h('strong', null, pub), h('span', null, pub === 1 ? 'texto publicado' : 'textos publicados')),
      h('div', { class: 'numero-grande' }, h('strong', null, posts.length - pub), h('span', null, posts.length - pub === 1 ? 'rascunho' : 'rascunhos')));
  } catch {
    resumoBlog.replaceChildren(h('span', { class: 'campo-dica' }, 'Não foi possível carregar.'));
  }
}

// ------------------------------------------------------------------ blog: leitura e gravação dos posts
function lerPost(texto) {
  const m = texto.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const dados = m ? YAML.parse(m[1]) || {} : {};
  const corpo = m ? m[2].replace(/^\r?\n/, '') : texto;
  if (dados.data instanceof Date) dados.data = dados.data.toISOString().slice(0, 10);
  if (dados.data) dados.data = String(dados.data).slice(0, 10);
  return { dados, corpo };
}

function escreverPost(dados, corpo) {
  const ordem = {
    titulo: dados.titulo || '',
    data: dados.data || new Date().toISOString().slice(0, 10),
    tema: dados.tema || TEMAS[0],
    resumo: dados.resumo || '',
  };
  if (dados.imagem) ordem.imagem = dados.imagem;
  ordem.destaque = !!dados.destaque;
  ordem.rascunho = !!dados.rascunho;
  const front = YAML.stringify(ordem, { lineWidth: 0 }).trimEnd();
  return `---\n${front}\n---\n\n${(corpo || '').trim()}\n`;
}

async function carregarPosts(forcar = false) {
  if (estado.posts && !forcar) return estado.posts;
  const arquivos = (await gh.listarPasta('content/blog')).filter((a) => a.name.endsWith('.md'));
  const posts = await Promise.all(arquivos.map(async (a) => {
    const { texto, sha } = await gh.lerArquivo(a.path);
    const { dados, corpo } = lerPost(texto);
    return { slug: a.name.replace(/\.md$/, ''), caminho: a.path, sha, dados, corpo };
  }));
  posts.sort((a, b) => String(b.dados.data).localeCompare(String(a.dados.data)) || String(a.dados.titulo).localeCompare(String(b.dados.titulo)));
  estado.posts = posts;
  return posts;
}

function dataCurta(iso) {
  if (!iso) return '';
  const [a, m, d] = String(iso).split('-').map(Number);
  const meses = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
  return `${d} ${meses[m - 1] || ''} ${a}`;
}

// ------------------------------------------------------------------ tela: lista do blog
async function telaBlog() {
  const v = novaVisao();
  document.title = 'Textos do blog · Painel';
  carregando();
  let posts;
  try { posts = await carregarPosts(true); } catch (e) { return vigente(v) && falha(e, telaBlog); }
  if (!vigente(v)) return;

  let filtro = 'todos';
  let busca = '';
  const corpo = h('div', { class: 'tabela' });
  const desenhar = () => {
    const vis = posts.filter((p) => (filtro === 'todos' || (filtro === 'rascunhos') === !!p.dados.rascunho)
      && (!busca || `${p.dados.titulo} ${p.dados.resumo} ${p.dados.tema}`.toLowerCase().includes(busca)));
    corpo.replaceChildren(...(vis.length ? vis.map((p) => h('a', { class: 'linha-post', href: `#/blog/${encodeURIComponent(p.slug)}` },
      h('div', { class: 'linha-post-principal' },
        h('strong', null, p.dados.titulo || '(sem título)'),
        p.dados.resumo && h('small', null, p.dados.resumo)),
      h('span', { class: 'etiqueta etiqueta-tema' }, p.dados.tema || ''),
      h('span', { class: 'linha-post-data' }, dataCurta(p.dados.data)),
      h('span', { class: `etiqueta ${p.dados.rascunho ? 'etiqueta-rascunho' : 'etiqueta-publicado'}` }, p.dados.rascunho ? 'Rascunho' : 'Publicado'),
      p.dados.destaque ? h('span', { class: 'estrela', title: 'Destaque' }, icone('sparkle', 16)) : h('span', { class: 'estrela' })))
      : [h('div', { class: 'vazio' }, icone('blog', 28), h('p', null, busca ? 'Nenhum texto encontrado.' : 'Nenhum texto aqui ainda.'))]));
  };
  const abas = h('div', { class: 'segmentado', role: 'tablist' },
    [['todos', 'Todos'], ['publicados', 'Publicados'], ['rascunhos', 'Rascunhos']].map(([v, n]) => {
      const b = h('button', { type: 'button', role: 'tab', class: v === filtro ? 'ativo' : '', onclick: () => { filtro = v; abas.querySelectorAll('button').forEach((x) => x.classList.toggle('ativo', x === b)); desenhar(); } }, n);
      return b;
    }));
  const campoBusca = h('input', { class: 'entrada', type: 'search', placeholder: 'Buscar texto…', 'aria-label': 'Buscar texto' });
  campoBusca.addEventListener('input', () => { busca = campoBusca.value.trim().toLowerCase(); desenhar(); });

  principal.replaceChildren(
    h('div', { class: 'pagina-topo' },
      h('div', null, h('h1', null, 'Textos do blog'), h('p', { class: 'pagina-sub' }, 'Rascunhos não aparecem no site. Publique quando o texto estiver pronto.')),
      h('div', { class: 'pagina-acoes' }, h('a', { class: 'btn btn-primary', href: '#/blog/novo' }, icone('plus', 18), 'Novo texto'))),
    h('div', { class: 'cartao cartao-tabela' },
      h('div', { class: 'tabela-filtros' }, abas, h('div', { class: 'busca' }, icone('search', 18), campoBusca)),
      corpo));
  desenhar();
}

// ------------------------------------------------------------------ tela: editar post
async function telaPost(slugPost) {
  const v = novaVisao();
  document.title = 'Texto · Painel';
  carregando();
  let posts;
  try { posts = await carregarPosts(true); } catch (e) { return vigente(v) && falha(e, () => telaPost(slugPost)); }
  if (!vigente(v)) return;

  const novo = !slugPost;
  const existente = posts.find((p) => p.slug === slugPost);
  if (!novo && !existente) {
    principal.replaceChildren(h('div', { class: 'cartao cartao-erro' }, h('h2', null, 'Texto não encontrado'), h('a', { class: 'btn btn-primary', href: '#/blog' }, 'Voltar para o blog')));
    return;
  }
  const dados = novo
    ? { titulo: '', data: new Date().toISOString().slice(0, 10), tema: TEMAS[0], resumo: '', imagem: '', destaque: false, rascunho: true }
    : structuredClone(existente.dados);
  let corpo = novo ? '' : existente.corpo;
  let shaCarregado = novo ? null : existente.sha;
  let slugAtual = slugPost;

  const salvar = h('button', { type: 'button', class: 'btn btn-primary' });
  const descartar = h('button', { type: 'button', class: 'btn btn-ghost', hidden: true }, 'Descartar alterações');
  const verNoSite = h('a', { class: 'btn btn-ghost', target: '_blank', rel: 'noopener', hidden: novo || dados.rascunho, href: `${SITE}/blog/${slugAtual}` }, icone('external', 16), 'Ver no site');
  const rotuloSalvar = () => { salvar.textContent = dados.rascunho ? 'Salvar rascunho' : (novo || existente?.dados.rascunho ? 'Salvar e publicar' : 'Salvar e publicar'); salvar.disabled = !estado.sujo && !novo; };
  const mudou = () => { marcarSujo(true); descartar.hidden = novo; rotuloSalvar(); atualizarEndereco(); };

  // status: publicado x rascunho
  const chaveStatus = h('input', { type: 'checkbox', class: 'chave', role: 'switch', id: 'status-post' });
  chaveStatus.checked = !dados.rascunho;
  const textoStatus = h('small', null);
  const pintarStatus = () => { textoStatus.textContent = chaveStatus.checked ? 'Aparece no site depois de salvar.' : 'Rascunho: não aparece no site.'; };
  chaveStatus.addEventListener('change', () => { dados.rascunho = !chaveStatus.checked; pintarStatus(); mudou(); });
  pintarStatus();

  const endereco = h('code', { class: 'endereco' });
  const atualizarEndereco = () => { endereco.textContent = `yan.pro.br/blog/${novo ? slug(dados.titulo) || '…' : slugAtual}`; };
  atualizarEndereco();

  const apagar = !novo && h('button', { type: 'button', class: 'btn btn-ghost btn-txt-perigo btn-largo' }, icone('trash', 16), 'Apagar texto');
  if (apagar) apagar.addEventListener('click', async () => {
    const ok = await confirmar({ titulo: 'Apagar este texto?', texto: 'Ele sai do site e do painel. Essa ação não pode ser desfeita por aqui.', ok: 'Apagar', perigo: true });
    if (!ok) return;
    apagar.disabled = true;
    try {
      const sha = await gh.commit(`Painel: apaga texto "${dados.titulo}"`, [{ caminho: existente.caminho, apagar: true }]);
      marcarSujo(false);
      estado.posts = null;
      acompanharPublicacao(sha);
      aviso('Texto apagado.');
      location.hash = '#/blog';
    } catch (e) {
      apagar.disabled = false;
      aviso(`Não foi possível apagar: ${e.message}`, 'erro', 7000);
    }
  });

  descartar.addEventListener('click', async () => {
    if (!(await confirmar({ titulo: 'Descartar alterações?', texto: 'O texto volta a ficar como está salvo.', ok: 'Descartar', perigo: true }))) return;
    marcarSujo(false);
    telaPost(slugPost);
  });

  salvar.addEventListener('click', async () => {
    if (!dados.titulo.trim()) { aviso('Dê um título ao texto antes de salvar.', 'erro'); return; }
    salvar.disabled = true;
    const rotuloAntes = salvar.textContent;
    salvar.replaceChildren(h('span', { class: 'spinner spinner-claro' }), 'Salvando…');
    try {
      let caminho = existente?.caminho;
      if (novo) {
        const base = slug(dados.titulo) || 'texto';
        let s = base, n = 2;
        const usados = new Set(posts.map((p) => p.slug));
        while (usados.has(s)) s = `${base}-${n++}`;
        slugAtual = s;
        caminho = `content/blog/${s}.md`;
      } else {
        const atual = await gh.shaAtual(caminho);
        if (atual && atual !== shaCarregado) {
          const ok = await confirmar({ titulo: 'Este texto mudou em outro lugar', texto: 'Ele foi alterado depois que você abriu esta tela (em outra aba ou dispositivo). Salvar mesmo assim substitui aquela versão.', ok: 'Salvar mesmo assim', perigo: true });
          if (!ok) throw new Error('cancelado');
        }
      }
      const texto = escreverPost(dados, corpo);
      const fotos = await arquivosPendentes(texto);
      const acao = novo ? 'cria' : 'atualiza';
      const sha = await gh.commit(`Painel: ${acao} texto "${dados.titulo}"`, [{ caminho, texto }, ...fotos]);
      limparPendentes(fotos.map((f) => f.publico));
      marcarSujo(false);
      estado.posts = null;
      acompanharPublicacao(sha);
      aviso(dados.rascunho ? 'Rascunho salvo.' : 'Salvo. O texto aparece no site em cerca de um minuto.');
      if (novo) { estado.hashAtual = `#/blog/${slugAtual}`; location.hash = estado.hashAtual; }
      else telaPost(slugAtual);
    } catch (e) {
      salvar.disabled = false;
      salvar.textContent = rotuloAntes;
      if (e.message !== 'cancelado') aviso(`Não foi possível salvar: ${e.message}`, 'erro', 7000);
    }
  });

  rotuloSalvar();
  principal.replaceChildren(
    h('div', { class: 'pagina-topo pagina-topo-fixo' },
      h('div', null,
        h('a', { class: 'voltar', href: '#/blog' }, icone('chevronLeft', 16), 'Textos do blog'),
        h('h1', null, novo ? 'Novo texto' : 'Editar texto')),
      h('div', { class: 'pagina-acoes' }, verNoSite, descartar, salvar)),
    h('div', { class: 'grade-post' },
      h('div', { class: 'post-principal' },
        h('section', { class: 'cartao' }, CAMPOS_POST.map((f) => campo(f, dados, f.name, mudou))),
        h('section', { class: 'cartao cartao-editor' }, editorTexto(corpo, (v) => { corpo = v; mudou(); }))),
      h('aside', { class: 'post-lateral' },
        h('section', { class: 'cartao' },
          h('div', { class: 'campo campo-linha' }, chaveStatus, h('div', null, h('label', { class: 'campo-rotulo', for: 'status-post' }, 'Publicado no site'), textoStatus)),
          h('div', { class: 'campo' }, h('span', { class: 'campo-rotulo' }, 'Endereço'), endereco, novo && h('p', { class: 'campo-dica' }, 'Criado a partir do título no primeiro salvamento.'))),
        h('section', { class: 'cartao' }, CAMPOS_POST_LATERAL.map((f) => campo(f, dados, f.name, mudou))),
        apagar)),
  );
}

// ------------------------------------------------------------------ tela: editar página
async function telaPagina(pagina) {
  const v = novaVisao();
  document.title = `${pagina.titulo} · Painel`;
  carregando();
  let dados, shaCarregado;
  try {
    const r = await gh.lerArquivo(pagina.caminho);
    dados = JSON.parse(r.texto);
    shaCarregado = r.sha;
  } catch (e) { return vigente(v) && falha(e, () => telaPagina(pagina)); }
  if (!vigente(v)) return;

  const salvar = h('button', { type: 'button', class: 'btn btn-primary', disabled: true }, 'Salvar e publicar');
  const descartar = h('button', { type: 'button', class: 'btn btn-ghost', hidden: true }, 'Descartar alterações');
  const mudou = () => { marcarSujo(true); salvar.disabled = false; descartar.hidden = false; };

  descartar.addEventListener('click', async () => {
    if (!(await confirmar({ titulo: 'Descartar alterações?', texto: 'A página volta a ficar como está no site.', ok: 'Descartar', perigo: true }))) return;
    marcarSujo(false);
    telaPagina(pagina);
  });

  salvar.addEventListener('click', async () => {
    salvar.disabled = true;
    salvar.replaceChildren(h('span', { class: 'spinner spinner-claro' }), 'Salvando…');
    try {
      const atual = await gh.shaAtual(pagina.caminho);
      if (atual && atual !== shaCarregado) {
        const ok = await confirmar({ titulo: 'Esta página mudou em outro lugar', texto: 'Ela foi alterada depois que você abriu esta tela (em outra aba ou dispositivo). Salvar mesmo assim substitui aquela versão.', ok: 'Salvar mesmo assim', perigo: true });
        if (!ok) throw new Error('cancelado');
      }
      const texto = `${JSON.stringify(dados, null, 2)}\n`;
      const fotos = await arquivosPendentes(texto);
      const sha = await gh.commit(`Painel: atualiza ${pagina.titulo}`, [{ caminho: pagina.caminho, texto }, ...fotos]);
      limparPendentes(fotos.map((f) => f.publico));
      shaCarregado = await gh.shaAtual(pagina.caminho);
      marcarSujo(false);
      descartar.hidden = true;
      salvar.textContent = 'Salvar e publicar';
      acompanharPublicacao(sha);
      aviso('Salvo. As alterações aparecem no site em cerca de um minuto.');
    } catch (e) {
      salvar.disabled = false;
      salvar.textContent = 'Salvar e publicar';
      if (e.message !== 'cancelado') aviso(`Não foi possível salvar: ${e.message}`, 'erro', 7000);
    }
  });

  const indice = h('nav', { class: 'indice', 'aria-label': 'Seções da página' });
  const secoes = pagina.secoes.map((s, i) => {
    const id = `secao-${i}`;
    indice.append(h('a', { href: `#${id}`, onclick: (e) => { e.preventDefault(); document.getElementById(id).scrollIntoView({ behavior: 'smooth', block: 'start' }); } }, s.label));
    const conteudo = s.type === 'object'
      ? s.fields.map((f) => campo(f, s.raiz ? dados : (dados[s.name] ??= {}), f.name, mudou))
      : campo({ ...s, label: '' }, dados, s.name, mudou);
    return h('section', { class: 'cartao secao', id },
      h('div', { class: 'secao-cab' }, h('h2', null, s.label), s.description && h('p', { class: 'campo-dica' }, s.description)),
      conteudo);
  });

  principal.replaceChildren(
    h('div', { class: 'pagina-topo pagina-topo-fixo' },
      h('div', null,
        h('span', { class: 'sobretitulo' }, pagina === CONFIGURACOES ? 'Configurações' : 'Páginas do site'),
        h('h1', null, pagina.titulo)),
      h('div', { class: 'pagina-acoes' },
        h('a', { class: 'btn btn-ghost', href: SITE + pagina.url, target: '_blank', rel: 'noopener' }, icone('external', 16), 'Ver no site'),
        descartar, salvar)),
    h('div', { class: 'grade-pagina' }, h('div', { class: 'secoes' }, secoes), indice));
}

iniciar();
