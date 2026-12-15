import type { CSSProperties } from 'react';
import respect from '../../public/img/word-respect.svg?raw'; import loyalty from '../../public/img/word-loyalty.svg?raw'; import integrity from '../../public/img/word-integrity.svg?raw';
const raw: Record<string, string> = { respect, loyalty, integrity };
export const letters = (id: string) => [...raw[id].matchAll(/<path d="([^"]+)"/g)].map(m => m[1]);
/** Wayne's own Respect, Loyalty and Integrity lettering, one shape per letter. */
export default function Drawn({ id, word, letter, onLetter }: { id: string; word: string; letter?: (i: number) => CSSProperties; onLetter?: (i: number) => void }) {
  const svg = raw[id], box = /viewBox="([^"]+)"/.exec(svg)![1], paths = letters(id);
  return <svg className={`drawn drawn-${id}`} viewBox={box} role="img" aria-label={word} fill="currentColor" fillRule="evenodd">{paths.map((d, i) => <path key={i} d={d} style={letter?.(i)} onPointerEnter={() => onLetter?.(i)} />)}</svg>;
}
