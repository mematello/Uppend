export default function ArchiveDetailSkeleton() {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-8 py-8 animate-pulse">
      <div className="h-11 w-11 mb-4 bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger" />

      <div className="mb-8">
        <div className="h-3 w-24 mb-2 bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger" />
        <div className="h-8 w-64 max-w-full bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger" />
      </div>

      <div className="bg-card border border-hairline rounded-ledger p-5 space-y-4">
        <div className="h-10 w-full bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger" />
        {[...Array(5)].map((_, i) => (
          <div
            key={i}
            className="h-14 w-full bg-[color-mix(in_srgb,var(--ink)_10%,transparent)] rounded-ledger"
          />
        ))}
      </div>
    </div>
  );
}
