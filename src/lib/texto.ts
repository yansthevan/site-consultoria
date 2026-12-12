// Funções para transformar o texto escrito no painel em HTML.

function escapar(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

// Formatação simples dentro de uma linha:
// *palavra* -> destaque em itálico cobre, **palavra** -> negrito, [texto](https://link) -> link
export function inline(s: string | undefined | null): string {
  if (!s) return '';
  return escapar(s)
    .replace(/\[([^\]]+)\]\(([^)\s]+)\)/g, '<a href="$2">$1</a>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em style="color:var(--accent)">$1</em>')
    .replace(/\n/g, '<br>');
}

// Um campo de texto vira vários parágrafos, separados por linha em branco.
export function paragrafos(s: string | undefined | null): string[] {
  if (!s) return [];
  return s
    .split(/\n\s*\n/)
    .map((p) => p.trim())
    .filter(Boolean)
    .map(inline);
}

export function slug(s: string): string {
  return s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '');
}

export function doisDigitos(n: number): string {
  return String(n).padStart(2, '0');
}

// Link de YouTube ou Vimeo -> endereço para incorporar o vídeo na página.
export function videoEmbed(url: string | undefined | null): string | null {
  if (!url) return null;
  const u = url.trim();
  let m = u.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/|live\/)|youtu\.be\/)([\w-]{11})/);
  if (m) return `https://www.youtube-nocookie.com/embed/${m[1]}`;
  m = u.match(/vimeo\.com\/(?:video\/)?(\d+)(?:\/(\w+))?/);
  if (m) return `https://player.vimeo.com/video/${m[1]}${m[2] ? `?h=${m[2]}` : ''}`;
  return null;
}

export function dataExtenso(d: Date): string {
  return d.toLocaleDateString('pt-BR', { day: 'numeric', month: 'long', year: 'numeric', timeZone: 'UTC' });
}

export function minutosLeitura(corpo: string | undefined): number {
  const palavras = (corpo || '').trim().split(/\s+/).filter(Boolean).length;
  return Math.max(1, Math.round(palavras / 200));
}
