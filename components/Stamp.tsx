export const STATUTS: Record<string, { label: string; cls: string }> = {
  en_cours: { label: 'En cours', cls: 'text-accent' },
  partielle: { label: 'Partielle', cls: 'text-warn' },
  soldee: { label: 'Soldée', cls: 'text-pos' },
}

export default function Stamp({ statut }: { statut: string }) {
  const s = STATUTS[statut] ?? STATUTS.en_cours
  return <span className={`stamp ${s.cls}`}>{s.label}</span>
}

export const Loading = () => <p className="pt-16 text-center text-sm text-ink-3">Chargement…</p>
