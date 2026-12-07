export default function AdminEnquiriesLoading() {
  return (
    <div
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Loading contact enquiries"
    >
      <div className="space-y-2">
        <div className="h-3 w-32 rounded bg-border" />
        <div className="h-9 w-56 rounded-lg bg-border" />
        <div className="h-4 w-80 max-w-full rounded bg-border" />
      </div>

      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5">
        {[0, 1, 2, 3].map((i) => (
          <div
            key={i}
            className="bg-card rounded-2xl border border-border p-5 h-24"
          />
        ))}
      </div>

      <div className="bg-card rounded-2xl border border-border p-5 h-20" />
      <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
        {[0, 1, 2, 3, 4].map((row) => (
          <div key={row} className="h-14 w-full rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  );
}
