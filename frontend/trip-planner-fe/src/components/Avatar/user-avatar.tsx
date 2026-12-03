import { AVATARS } from "@/utils/avatar-registry";
import { getInitials } from "@/utils/get-initials";

export default function UserAvatar({
  avatar = "initials",
  name = "",
  className = "",
}: {
  avatar?: string;
  name?: string;
  className?: string;
}) {
  if (avatar === "initials") {
    return (
        <div
        className={`
            grid
            place-items-center
            rounded-full
            bg-brand-teal
            text-brand-white
            font-semibold
            ${className}
        `}
        >
        {getInitials(name)}
        </div>
    );
    }

  const Icon =
    AVATARS[avatar as keyof typeof AVATARS] ??
    AVATARS.plane;

  return (
    <div
      className={`
        grid
        place-items-center
        rounded-full
        bg-brand-teal
        text-brand-white
        ${className}
      `}
    >
      <Icon className="size-1/2" />
    </div>
  );
}