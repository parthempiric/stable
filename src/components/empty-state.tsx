import { Inbox, type LucideIcon } from "lucide-react";
import { cn } from "@/lib/utils";

interface EmptyStateProps {
    icon?: LucideIcon;
    title?: string;
    description?: string;
    action?: React.ReactNode;
    className?: string;
}

/**
 * Standard empty-state visual for tables, lists, and panels.
 * Pass an icon (defaults to Inbox), a title, and an optional description / action.
 */
export function EmptyState({
    icon: Icon = Inbox,
    title = "Nothing here yet",
    description,
    action,
    className,
}: EmptyStateProps) {
    return (
        <div
            className={cn(
                "flex flex-col items-center justify-center text-center py-16 px-6",
                className,
            )}
        >
            <div className="flex items-center justify-center h-14 w-14 rounded-full bg-muted/60 mb-4">
                <Icon className="h-7 w-7 text-muted-foreground" />
            </div>
            <h3 className="text-base font-semibold text-foreground">{title}</h3>
            {description && (
                <p className="text-sm text-muted-foreground mt-1 max-w-sm">{description}</p>
            )}
            {action && <div className="mt-5">{action}</div>}
        </div>
    );
}
