// Acesso ao repositório do site pela API do GitHub, com o token de quem está logado.

export const REPO = 'yansthevan/site-consultoria';
export const BRANCH = 'main';
const API = 'https://api.github.com';
const CHAVE = 'yb-painel-token';

export const token = {
  get: () => localStorage.getItem(CHAVE),
  set: (t) => localStorage.setItem(CHAVE, t),
  clear: () => localStorage.removeItem(CHAVE),
};

export class ErroGitHub extends Error {
  constructor(status, mensagem) {
    super(mensagem);
    this.status = status;
  }
}

async function api(caminho, { method = 'GET', body, raw = false } = {}) {
  const res = await fetch(caminho.startsWith('http') ? caminho : API + caminho, {
    method,
    cache: 'no-store',
    headers: {
      Authorization: `Bearer ${token.get()}`,
      Accept: raw ? 'application/vnd.github.raw' : 'application/vnd.github+json',
      'X-GitHub-Api-Version': '2022-11-28',
      ...(body ? { 'Content-Type': 'application/json' } : {}),
    },
    body: body ? JSON.stringify(body) : undefined,
  });
  if (!res.ok) {
    let msg = res.statusText;
    try { msg = (await res.json()).message || msg; } catch {}
    throw new ErroGitHub(res.status, msg);
  }
  if (raw) return res.blob();
  return res.status === 204 ? null : res.json();
}

// ---- texto <-> base64 (com acentos)
export function paraBase64(texto) {
  const bytes = new TextEncoder().encode(texto);
  let bin = '';
  for (let i = 0; i < bytes.length; i += 0x8000) bin += String.fromCharCode(...bytes.subarray(i, i + 0x8000));
  return btoa(bin);
}
export function deBase64(b64) {
  const bin = atob(b64.replace(/\n/g, ''));
  const bytes = Uint8Array.from(bin, (c) => c.charCodeAt(0));
  return new TextDecoder().decode(bytes);
}

// ---- login
export async function entrar(t) {
  token.set(t);
  try {
    const [usuario, repo] = await Promise.all([api('/user'), api(`/repos/${REPO}`)]);
    if (!repo.permissions || !repo.permissions.push) {
      throw new ErroGitHub(403, 'Este token não tem permissão para alterar o site.');
    }
    return usuario;
  } catch (e) {
    token.clear();
    if (e.status === 401) throw new ErroGitHub(401, 'Token inválido ou vencido.');
    if (e.status === 404) throw new ErroGitHub(404, 'Este token não tem acesso ao repositório do site.');
    throw e;
  }
}

export const usuarioAtual = () => api('/user');

// ---- leitura
export async function lerArquivo(caminho) {
  const r = await api(`/repos/${REPO}/contents/${encodeURI(caminho)}?ref=${BRANCH}`);
  return { texto: deBase64(r.content), sha: r.sha };
}

export async function listarPasta(caminho) {
  try {
    const r = await api(`/repos/${REPO}/contents/${encodeURI(caminho)}?ref=${BRANCH}`);
    return Array.isArray(r) ? r : [];
  } catch (e) {
    if (e.status === 404) return [];
    throw e;
  }
}

export const baixarArquivo = (caminho) => api(`/repos/${REPO}/contents/${encodeURI(caminho)}?ref=${BRANCH}`, { raw: true });

// sha atual de um arquivo no main (null se não existe)
export async function shaAtual(caminho) {
  try {
    const r = await api(`/repos/${REPO}/contents/${encodeURI(caminho)}?ref=${BRANCH}`);
    return r.sha;
  } catch (e) {
    if (e.status === 404) return null;
    throw e;
  }
}

// ---- gravação: vários arquivos num único commit
// arquivos: [{ caminho, texto } | { caminho, base64 } | { caminho, apagar: true }]
export async function commit(mensagem, arquivos) {
  const ref = await api(`/repos/${REPO}/git/ref/heads/${BRANCH}`);
  const pai = ref.object.sha;
  const commitPai = await api(`/repos/${REPO}/git/commits/${pai}`);

  const tree = [];
  for (const a of arquivos) {
    if (a.apagar) {
      tree.push({ path: a.caminho, mode: '100644', type: 'blob', sha: null });
      continue;
    }
    const blob = await api(`/repos/${REPO}/git/blobs`, {
      method: 'POST',
      body: a.base64 != null ? { content: a.base64, encoding: 'base64' } : { content: a.texto, encoding: 'utf-8' },
    });
    tree.push({ path: a.caminho, mode: '100644', type: 'blob', sha: blob.sha });
  }
  const novaArvore = await api(`/repos/${REPO}/git/trees`, {
    method: 'POST',
    body: { base_tree: commitPai.tree.sha, tree },
  });
  const novo = await api(`/repos/${REPO}/git/commits`, {
    method: 'POST',
    body: { message: mensagem, tree: novaArvore.sha, parents: [pai] },
  });
  await api(`/repos/${REPO}/git/refs/heads/${BRANCH}`, {
    method: 'PATCH',
    body: { sha: novo.sha, force: false },
  });
  return novo.sha;
}

// ---- publicação (GitHub Actions)
export async function execucaoDoCommit(sha) {
  const r = await api(`/repos/${REPO}/actions/runs?head_sha=${sha}&per_page=1`);
  return r.workflow_runs[0] || null;
}

export async function ultimaExecucao() {
  const r = await api(`/repos/${REPO}/actions/runs?branch=${BRANCH}&per_page=1`);
  return r.workflow_runs[0] || null;
}

export const linkActions = `https://github.com/${REPO}/actions`;
