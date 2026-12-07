export default function AdminPostsLoading() {
  return (
    <div
      className="max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-10 space-y-6 animate-pulse"
      aria-busy="true"
      aria-label="Loading posts management"
    >
      <div className="flex items-center justify-between">
        <div className="space-y-2">
          <div className="h-3 w-28 rounded bg-border" />
          <div className="h-9 w-44 rounded-lg bg-border" />
        </div>
        <div className="h-10 w-36 rounded-full bg-border" />
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 sm:gap-6">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="bg-card rounded-2xl border border-border p-5 h-24"
          />
        ))}
      </div>

      <div className="bg-card rounded-2xl border border-border p-5 h-20" />
      <div className="bg-card rounded-2xl border border-border p-6 space-y-3">
        {[0, 1, 2, 3].map((row) => (
          <div key={row} className="h-14 w-full rounded-lg bg-muted" />
        ))}
      </div>
    </div>
  );
}
