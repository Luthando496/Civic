import type { LucideIcon } from "lucide-react";

export function EmptyState({
  title,
  icon: Icon,
  children,
}: {
  title: string;
  icon?: LucideIcon;
  children: React.ReactNode;
}) {
  return (
    <div className="grid justify-items-center gap-3 rounded-3xl border-2 border-dashed bg-card/60 p-10 text-center">
      {Icon && (
        <span className="grid size-12 place-items-center rounded-2xl bg-accent text-accent-foreground">
          <Icon aria-hidden className="size-6" />
        </span>
      )}
      <h2 className="text-xl font-bold">{title}</h2>
      <div className="max-w-md text-sm text-muted-foreground">{children}</div>
    </div>
  );
}
