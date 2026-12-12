/** The single default creator (auth is out of scope). */
export function UserAvatar() {
  return (
    <div
      className="grid size-8 shrink-0 place-items-center rounded-full bg-ink text-xs font-semibold text-white"
      title="Signed in as the default creator"
    >
      AM
    </div>
  );
}
