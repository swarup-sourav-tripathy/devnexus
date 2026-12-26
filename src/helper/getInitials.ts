export function getInitials(
  displayName: string,
  username: string,
) {
  const initials = displayName
    .trim()
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((word) => Array.from(word)[0])
    .join("")
    .toUpperCase();

  return initials || username.slice(0, 2).toUpperCase();
}
