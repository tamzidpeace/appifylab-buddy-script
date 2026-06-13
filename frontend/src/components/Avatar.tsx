import type { User } from "@/api/types";

const SIZES = {
  sm: "size-8 text-xs",
  md: "size-10 text-sm",
  lg: "size-12 text-base",
} as const;

/** Template avatar image when present; initials fallback for fresh registrations . */
export function Avatar({
  user,
  size = "md",
}: {
  user: User;
  size?: keyof typeof SIZES;
}) {
  const cls = SIZES[size];
  if (user.avatar) {
    return (
      <img
        src={user.avatar}
        alt={`${user.first_name} ${user.last_name}`}
        loading="lazy"
        decoding="async"
        className={`${cls} shrink-0 rounded-full object-cover`}
      />
    );
  }
  const initials =
    `${user.first_name[0] ?? ""}${user.last_name[0] ?? ""}`.toUpperCase();
  return (
    <span
      aria-hidden
      className={`${cls} flex shrink-0 items-center justify-center rounded-full bg-primary/15 font-medium text-primary`}
    >
      {initials}
    </span>
  );
}
