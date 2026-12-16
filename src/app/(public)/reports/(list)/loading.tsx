export default function LoadingReports() {
  return (
    <div role="status" className="grid gap-3 lg:max-w-[30rem]">
      <span className="sr-only">Loading reports</span>
      <div className="h-10 w-2/3 animate-pulse rounded-xl bg-muted" />
      {Array.from({ length: 5 }, (_, index) => (
        <div key={index} className="h-28 animate-pulse rounded-3xl bg-muted" />
      ))}
    </div>
  );
}
