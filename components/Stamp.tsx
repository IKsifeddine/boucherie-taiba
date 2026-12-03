export const STATUTS: Record<string, { label: string; cls: string }> = {
  en_cours: { label: 'En cours', cls: 'bg-accent/8 text-accent' },
  partielle: { label: 'Partielle', cls: 'bg-warn/10 text-warn' },
  soldee: { label: 'Soldée', cls: 'bg-pos/10 text-pos' },
}

export default function Stamp({ statut }: { statut: string }) {
  const s = STATUTS[statut] ?? STATUTS.en_cours
  return (
    <span className={`badge ${s.cls}`}>
      <span className="size-1.5 rounded-full bg-current" aria-hidden />
      {s.label}
    </span>
  )
}

// Squelette de chargement : garde la forme de la page pendant que les données arrivent
export const Loading = () => (
  <div className="max-w-3xl" role="status" aria-label="Chargement">
    <div className="skeleton h-8 w-48 mb-2" />
    <div className="skeleton h-4 w-32 mb-8" />
    <div className="card p-4 space-y-3">
      {[0, 1, 2, 3, 4].map(i => (
        <div key={i} className="flex items-center gap-4 px-2 py-2">
          <div className="flex-1 space-y-2">
            <div className="skeleton h-4 w-2/5" />
            <div className="skeleton h-3 w-1/4" />
          </div>
          <div className="skeleton h-4 w-20" />
        </div>
      ))}
    </div>
  </div>
)
