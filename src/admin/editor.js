// Editor de texto dos posts: Markdown com barra de formatação e aba de visualização.
import { marked } from 'marked';
import { h, icone } from './ui.js';
import { adicionarFoto, urlSincrona } from './imagens.js';

export function editorTexto(valorInicial, aoMudar) {
  const area = h('textarea', { class: 'editor-area', 'aria-label': 'Texto', placeholder: 'Escreva o texto aqui…' });
  area.value = valorInicial || '';
  const previa = h('div', { class: 'editor-previa texto-previa', hidden: true });
  const arquivo = h('input', { type: 'file', accept: 'image/*', class: 'sr-only' });

  const mudou = () => aoMudar(area.value);
  area.addEventListener('input', mudou);
  const ajustar = () => { area.style.height = 'auto'; area.style.height = `${Math.max(420, area.scrollHeight + 2)}px`; };
  area.addEventListener('input', ajustar);
  requestAnimationFrame(ajustar);

  function inserir(antes, depois = '', padrao = '') {
    const { selectionStart: a, selectionEnd: b, value: v } = area;
    const sel = v.slice(a, b) || padrao;
    area.value = v.slice(0, a) + antes + sel + depois + v.slice(b);
    area.focus();
    area.setSelectionRange(a + antes.length, a + antes.length + sel.length);
    mudou(); ajustar();
  }
  function prefixarLinhas(prefixo) {
    const { selectionStart: a, selectionEnd: b, value: v } = area;
    const ini = v.lastIndexOf('\n', a - 1) + 1;
    const fim = v.indexOf('\n', b) === -1 ? v.length : v.indexOf('\n', b);
    const bloco = v.slice(ini, fim).split('\n').map((l) => prefixo + l.replace(/^(#{1,6} |> |- )/, '')).join('\n');
    area.value = v.slice(0, ini) + bloco + v.slice(fim);
    area.focus();
    area.setSelectionRange(ini, ini + bloco.length);
    mudou(); ajustar();
  }

  arquivo.addEventListener('change', async () => {
    const f = arquivo.files[0];
    arquivo.value = '';
    if (!f) return;
    const caminho = await adicionarFoto(f);
    inserir('\n\n![', `](${caminho})\n\n`, 'Descrição da foto');
  });

  const botao = (nome, titulo, acao) => h('button', { type: 'button', class: 'btn-icone', title: titulo, 'aria-label': titulo, onmousedown: (e) => e.preventDefault(), onclick: acao }, icone(nome, 18));
  const ferramentas = h('div', { class: 'editor-ferramentas' },
    botao('heading', 'Subtítulo', () => prefixarLinhas('## ')),
    botao('bold', 'Negrito', () => inserir('**', '**', 'texto')),
    botao('italic', 'Itálico', () => inserir('*', '*', 'texto')),
    h('span', { class: 'separador' }),
    botao('list', 'Lista', () => prefixarLinhas('- ')),
    botao('quote', 'Citação', () => prefixarLinhas('> ')),
    botao('link', 'Link', () => {
      const url = prompt('Endereço do link (ex.: https://...)');
      if (url) inserir('[', `](${url})`, 'texto do link');
    }),
    botao('image', 'Foto', () => arquivo.click()),
  );

  const abaEscrever = h('button', { type: 'button', class: 'aba ativa', onclick: () => mostrar(false) }, icone('pen', 16), 'Escrever');
  const abaVer = h('button', { type: 'button', class: 'aba', onclick: () => mostrar(true) }, icone('eye', 16), 'Visualizar');
  function mostrar(ver) {
    abaEscrever.classList.toggle('ativa', !ver);
    abaVer.classList.toggle('ativa', ver);
    area.hidden = ver;
    ferramentas.style.visibility = ver ? 'hidden' : 'visible';
    previa.hidden = !ver;
    if (ver) {
      previa.innerHTML = marked.parse(area.value || '*Nada escrito ainda.*');
      previa.querySelectorAll('img').forEach((img) => { img.src = urlSincrona(img.getAttribute('src')); });
    }
  }

  return h('div', { class: 'editor' },
    h('div', { class: 'editor-topo' }, h('div', { class: 'abas' }, abaEscrever, abaVer), ferramentas),
    area, previa, arquivo,
    h('p', { class: 'campo-dica editor-ajuda' }, 'Linha em branco separa parágrafos. ', h('code', null, '## '), ' no começo da linha cria um subtítulo; ', h('code', null, '**negrito**'), ', ', h('code', null, '*itálico*'), '.'));
}
