import type { ReactNode } from "react";
import { Inbox, SearchX } from "lucide-react";

type Props = {
  title: string;
  description: string;
  filtered?: boolean;
  children?: ReactNode;
};

export function EmptyState({ title, description, filtered, children }: Props) {
  const Icon = filtered ? SearchX : Inbox;
  return (
    <div className="flex flex-col items-center gap-2 rounded-xl border bg-card px-5 py-12 text-center">
      <span className="mb-2 grid size-11 place-items-center rounded-xl bg-teal-50 text-teal-700">
        <Icon aria-hidden="true" className="size-5" />
      </span>
      <p className="font-medium">{title}</p>
      <p className="max-w-md text-sm text-muted-foreground">{description}</p>
      {children && <div className="mt-3">{children}</div>}
    </div>
  );
}
