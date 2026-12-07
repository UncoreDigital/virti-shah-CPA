export default function AdminDashboardLoading() {
  return (
    <div
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-8 animate-pulse"
      aria-busy="true"
      aria-label="Loading admin dashboard"
    >
      <div className="space-y-3">
        <div className="h-3 w-36 rounded bg-border" />
        <div className="h-9 w-56 rounded-lg bg-border" />
        <div className="h-4 w-96 max-w-full rounded bg-border" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        {[0, 1, 2].map((item) => (
          <div
            key={item}
            className="bg-card rounded-2xl border border-border p-6 h-32"
          >
            <div className="h-3 w-24 rounded bg-muted mb-4" />
            <div className="h-8 w-16 rounded bg-muted" />
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-6">
        {[0, 1].map((item) => (
          <div
            key={item}
            className="bg-card rounded-2xl border border-border p-6 h-28"
          />
        ))}
      </div>

      <div className="bg-card rounded-2xl border border-border p-6 space-y-4">
        <div className="h-6 w-40 rounded bg-muted" />
        {[0, 1, 2].map((row) => (
          <div key={row} className="h-12 w-full rounded-lg bg-muted/70" />
        ))}
      </div>
    </div>
  );
}
