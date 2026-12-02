export interface DiffLine {
  type: 'same' | 'added' | 'removed';
  line: string;
  leftNumber?: number;
  rightNumber?: number;
}

export function computeLineDiff(leftText: string, rightText: string): DiffLine[] {
  const a = leftText.split(/\r?\n/);
  const b = rightText.split(/\r?\n/);
  const n = a.length;
  const m = b.length;

  const dp: number[][] = Array.from({ length: n + 1 }, () => Array(m + 1).fill(0));
  for (let i = n - 1; i >= 0; i--) {
    for (let j = m - 1; j >= 0; j--) {
      if (a[i] === b[j]) {
        dp[i][j] = 1 + dp[i + 1][j + 1];
      } else {
        dp[i][j] = Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
  }

  const out: DiffLine[] = [];
  let i = 0;
  let j = 0;
  while (i < n && j < m) {
    if (a[i] === b[j]) {
      out.push({ type: 'same', line: a[i], leftNumber: i + 1, rightNumber: j + 1 });
      i++;
      j++;
    } else if (dp[i + 1][j] >= dp[i][j + 1]) {
      out.push({ type: 'removed', line: a[i], leftNumber: i + 1 });
      i++;
    } else {
      out.push({ type: 'added', line: b[j], rightNumber: j + 1 });
      j++;
    }
  }
  while (i < n) {
    out.push({ type: 'removed', line: a[i], leftNumber: i + 1 });
    i++;
  }
  while (j < m) {
    out.push({ type: 'added', line: b[j], rightNumber: j + 1 });
    j++;
  }
  return out;
}

export interface TextAnalysis {
  words: number;
  characters: number;
  charactersNoSpaces: number;
  sentences: number;
  paragraphs: number;
  readingMinutes: number;
  uniqueWords: number;
  hints: string[];
}

export function analyzeTextStats(text: string): TextAnalysis {
  const trimmed = text.trim();
  if (!trimmed) {
    return {
      words: 0,
      characters: 0,
      charactersNoSpaces: 0,
      sentences: 0,
      paragraphs: 0,
      readingMinutes: 0,
      uniqueWords: 0,
      hints: [],
    };
  }
  const wordMatches = trimmed.match(/[A-Za-z0-9'''-]+/g) ?? [];
  const words = wordMatches.length;
  const characters = text.length;
  const charactersNoSpaces = text.replace(/\s/g, '').length;
  const sentences = Math.max(1, (trimmed.match(/[.!?]+(?:\s|$)/g) ?? []).length || (words > 0 ? 1 : 0));
  const paragraphs = trimmed.split(/\n\s*\n/).filter((p) => p.trim().length > 0).length;
  const readingMinutes = Math.max(1, Math.ceil(words / 220));
  const uniqueSet = new Set(wordMatches.map((w) => w.toLowerCase()));

  const hints: string[] = [];
  const dupWordMatch = trimmed.match(/\b([a-zA-Z]+)\s+\1\b/i);
  if (dupWordMatch) {
    hints.push(`Repeated consecutive word detected: "${dupWordMatch[1]} ${dupWordMatch[1]}".`);
  }
  if (/\s{2,}/.test(trimmed.replace(/\n/g, ' '))) {
    hints.push('Double spaces detected between words.');
  }
  if (words > 0 && words / sentences > 32) {
    hints.push('Long average sentence length (>32 words) — consider splitting complex sentences.');
  }
  if (/\bteh\b|\brecieve\b|\bseperate\b|\boccured\b|\buntill\b/i.test(trimmed)) {
    hints.push('Common spelling slip spotted (e.g., teh/recieve/seperate/occured/untill).');
  }

  return {
    words,
    characters,
    charactersNoSpaces,
    sentences,
    paragraphs,
    readingMinutes,
    uniqueWords: uniqueSet.size,
    hints,
  };
}

export type TextTransformKind =
  | 'title'
  | 'upper'
  | 'lower'
  | 'sort-lines'
  | 'dedupe-lines'
  | 'strip-blank'
  | 'slug'
  | 'json-pretty'
  | 'json-minify';

export function formatTextTransform(input: string, kind: TextTransformKind): string {
  switch (kind) {
    case 'upper':
      return input.toUpperCase();
    case 'lower':
      return input.toLowerCase();
    case 'title':
      return input.replace(/\w\S*/g, (w) => w[0].toUpperCase() + w.slice(1).toLowerCase());
    case 'sort-lines':
      return input
        .split(/\r?\n/)
        .sort((a, b) => a.localeCompare(b))
        .join('\n');
    case 'dedupe-lines': {
      const seen = new Set<string>();
      return input
        .split(/\r?\n/)
        .filter((line) => {
          if (seen.has(line)) return false;
          seen.add(line);
          return true;
        })
        .join('\n');
    }
    case 'strip-blank':
      return input
        .split(/\r?\n/)
        .filter((l) => l.trim().length > 0)
        .join('\n');
    case 'slug':
      return input
        .trim()
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/^-+|-+$/g, '');
    case 'json-pretty': {
      const parsed = JSON.parse(input);
      return JSON.stringify(parsed, null, 2);
    }
    case 'json-minify': {
      const parsed = JSON.parse(input);
      return JSON.stringify(parsed);
    }
  }
}

export interface CitationInput {
  authors: string;
  title: string;
  year: string;
  publisherOrJournal: string;
  url?: string;
}

export type CitationStyle = 'APA' | 'MLA' | 'Chicago' | 'Harvard' | 'BibTeX';

export function generateCitation(input: CitationInput, style: CitationStyle): string {
  const author = input.authors.trim() || 'Anonymous';
  const title = input.title.trim() || 'Untitled Work';
  const year = input.year.trim() || 'n.d.';
  const source = input.publisherOrJournal.trim() || 'Academic Press';
  const url = input.url?.trim() || '';

  switch (style) {
    case 'APA':
      return `${author} (${year}). ${title}. ${source}.${url ? ` ${url}` : ''}`;
    case 'MLA':
      return `${author}. "${title}." ${source}, ${year}${url ? `, ${url}` : ''}.`;
    case 'Chicago':
      return `${author}. ${year}. "${title}." ${source}.${url ? ` ${url}.` : ''}`;
    case 'Harvard':
      return `${author} (${year}) '${title}', ${source}.${url ? ` Available at: ${url}` : ''}`;
    case 'BibTeX': {
      const key = `${author.split(/\s+/)[0].toLowerCase().replace(/[^a-z0-9]/g, '') || 'ref'}${year}`;
      return `@misc{${key},\n  author = {${author}},\n  title = {${title}},\n  year = {${year}},\n  howpublished = {${source}}${url ? `,\n  url = {${url}}` : ''}\n}`;
    }
  }
}

export interface GraphEdgeLike {
  from: string;
  to: string;
}

export function findConceptPath(
  edges: GraphEdgeLike[],
  startId: string,
  targetId: string
): string[] | null {
  if (!startId || !targetId) return null;
  if (startId === targetId) return [startId];

  const adj = new Map<string, string[]>();
  for (const e of edges) {
    if (!adj.has(e.from)) adj.set(e.from, []);
    if (!adj.has(e.to)) adj.set(e.to, []);
    adj.get(e.from)!.push(e.to);
    adj.get(e.to)!.push(e.from);
  }

  const queue: string[][] = [[startId]];
  const visited = new Set<string>([startId]);

  while (queue.length > 0) {
    const path = queue.shift()!;
    const curr = path[path.length - 1];
    for (const next of adj.get(curr) ?? []) {
      if (next === targetId) return [...path, next];
      if (!visited.has(next)) {
        visited.add(next);
        queue.push([...path, next]);
      }
    }
  }
  return null;
}

export interface CustomDbRow {
  id: string;
  cells: Record<string, string | number | boolean>;
}

export function queryDatabaseRows(
  rows: CustomDbRow[],
  search: string,
  filterCol?: string,
  filterVal?: string,
  sortCol?: string,
  sortDir: 'asc' | 'desc' = 'asc'
): CustomDbRow[] {
  const q = search.trim().toLowerCase();
  const filtered = rows.filter((row) => {
    const matchesSearch =
      !q ||
      Object.values(row.cells).some((v) => String(v ?? '').toLowerCase().includes(q));
    const matchesFilter =
      !filterCol ||
      !filterVal ||
      String(row.cells[filterCol] ?? '').toLowerCase() === filterVal.toLowerCase();
    return matchesSearch && matchesFilter;
  });

  if (!sortCol) return filtered;
  return [...filtered].sort((a, b) => {
    const va = a.cells[sortCol] ?? '';
    const vb = b.cells[sortCol] ?? '';
    const cmp =
      typeof va === 'number' && typeof vb === 'number'
        ? va - vb
        : String(va).localeCompare(String(vb), undefined, { numeric: true });
    return sortDir === 'asc' ? cmp : -cmp;
  });
}
