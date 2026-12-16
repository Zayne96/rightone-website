import type { ReactNode } from 'react';
import { img } from '../data';
/* Stand-in photos, rendered from the supplied prints or enlarged from Wayne's mockup. Swap the file and drop the tag when the real one arrives. */
export default function Photo({ file, alt, className = '', tag = 'Placeholder' }: { file: string; alt: string; className?: string; tag?: string }) {
  return <figure className={`pic ${className}`}><img className="pic-img" src={img(file)} alt={alt} loading="lazy" /><figcaption className="pic-tag">{tag}</figcaption></figure>;
}
export function Price({ value, big }: { value: number | null; big?: boolean }) {
  if (value !== null) return <span className={`price ${big ? 'price-big' : ''}`}>{new Intl.NumberFormat('en-ZA', { style: 'currency', currency: 'ZAR', maximumFractionDigits: 0 }).format(value)}</span>;
  return <span className={`price price-ph ${big ? 'price-big' : ''}`}><span aria-hidden="true">R000</span><small>Placeholder price</small></span>;
}
export const Todo = ({ children }: { children: ReactNode }) => <div className="todo"><b>Placeholder</b><div>{children}</div></div>;
