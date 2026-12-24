/** A place on the page where Ed can stand. The picture shows until 3D is ready. */
export function EdSlot({
  name,
  className = "",
}: {
  name: "hero" | "rail" | "bridge";
  className?: string;
}) {
  return (
    <span data-ed-anchor={name} aria-hidden="true" className={`ed-slot ${className}`}>
      <img
        src="/ed/ed.webp"
        alt="Ed, the Ask Ed hedgehog in a navy suit"
        width={720}
        height={900}
        loading={name === "hero" ? "eager" : "lazy"}
      />
    </span>
  );
}
