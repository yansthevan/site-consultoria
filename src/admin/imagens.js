// Fotos: conversão para WebP no navegador, fila de envio e prévia.
// A foto escolhida fica na fila e só vai para o site junto com o "Salvar", num único commit.
import { baixarArquivo } from './github.js';
import { slug } from './ui.js';

const LADO_MAX = 2400;
const QUALIDADE = 0.82;

// caminho público (/uploads/x.webp) -> { blob, url }
const pendentes = new Map();
// caminho público -> url de prévia já resolvida
const cache = new Map();

function blobParaBase64(blob) {
  return new Promise((resolve, reject) => {
    const r = new FileReader();
    r.onload = () => resolve(String(r.result).split(',')[1]);
    r.onerror = reject;
    r.readAsDataURL(blob);
  });
}

async function otimizar(arquivo) {
  if (!/^image\/(jpeg|png|webp|heic|heif|bmp)$/i.test(arquivo.type)) return { blob: arquivo, ext: (arquivo.name.split('.').pop() || 'img').toLowerCase() };
  let bmp;
  try { bmp = await createImageBitmap(arquivo, { imageOrientation: 'from-image' }); } catch { return { blob: arquivo, ext: (arquivo.name.split('.').pop() || 'jpg').toLowerCase() }; }
  const escala = Math.min(1, LADO_MAX / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement('canvas');
  canvas.width = Math.round(bmp.width * escala);
  canvas.height = Math.round(bmp.height * escala);
  canvas.getContext('2d').drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close?.();
  const comoBlob = (tipo) => new Promise((res) => canvas.toBlob(res, tipo, QUALIDADE));
  let blob = await comoBlob('image/webp');
  let ext = 'webp';
  if (!blob || blob.type !== 'image/webp') { blob = await comoBlob('image/jpeg'); ext = 'jpg'; }
  return { blob, ext };
}

// Prepara a foto e devolve o caminho que vai ser gravado no conteúdo.
export async function adicionarFoto(arquivo) {
  const { blob, ext } = await otimizar(arquivo);
  const base = slug(arquivo.name.replace(/\.[^.]+$/, '')) || 'foto';
  const caminho = `/uploads/${base}-${Math.random().toString(36).slice(2, 7)}.${ext}`;
  const url = URL.createObjectURL(blob);
  pendentes.set(caminho, { blob, url });
  cache.set(caminho, url);
  return caminho;
}

// Endereço para mostrar a foto no painel (fila, site publicado ou repositório).
export async function urlPrevia(caminho) {
  if (!caminho) return '';
  if (/^https?:\/\//.test(caminho)) return caminho;
  if (cache.has(caminho)) return cache.get(caminho);
  const noSite = await new Promise((res) => {
    const img = new Image();
    img.onload = () => res(true);
    img.onerror = () => res(false);
    img.src = caminho;
  });
  if (noSite) { cache.set(caminho, caminho); return caminho; }
  try {
    const blob = await baixarArquivo('public' + caminho);
    const url = URL.createObjectURL(blob);
    cache.set(caminho, url);
    return url;
  } catch {
    return '';
  }
}

export function urlSincrona(caminho) {
  return cache.get(caminho) || caminho;
}

// Arquivos de foto da fila que aparecem no conteúdo a salvar.
export async function arquivosPendentes(conteudo) {
  const lista = [];
  for (const [caminho, { blob }] of pendentes) {
    if (conteudo.includes(caminho)) lista.push({ caminho: 'public' + caminho, base64: await blobParaBase64(blob), publico: caminho });
  }
  return lista;
}

export function limparPendentes(caminhos) {
  for (const c of caminhos) pendentes.delete(c);
}
