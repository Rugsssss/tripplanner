import type { ReactNode } from "react";
import UserAvatar from "@/components/UserAvatar/user-avatar";
import { cn } from "cn";

interface UserListItemProps {
  name: string;
  handle?: string;
  subtitle?: string;
  avatarSrc?: string | null;
  avatarSize?: "sm" | "default" | "lg";
  action?: ReactNode;
  className?: string;
}


export default function UserListItem({
  name,
  handle,
  subtitle,
  avatarSrc,
  avatarSize = "lg",
  action,
  className,
}: UserListItemProps) {
  return (
    <div className={cn("flex items-center gap-4", className)}>
      <UserAvatar name={name} src={avatarSrc} size={avatarSize} />

      <div className="min-w-0 flex-1">
        <p className="truncate font-semibold text-headline">{name}</p>
        {subtitle ? (
          <p className="truncate text-sm text-gray-500">{subtitle}</p>
        ) : handle ? (
          <p className="truncate text-sm text-gray-500">@{handle}</p>
        ) : null}
      </div>

      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  );
}
