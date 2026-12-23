/** Credits taken out of full-time credits. The same facts always sit beside it in words. */
export function CreditBar({ taken, full }: { taken: number; full: number }) {
  return (
    <div aria-hidden="true" className="flex h-9 gap-[3px] sm:h-11 sm:gap-1">
      {Array.from({ length: full }, (_, i) => (
        <span key={i} className={`flex-1 ${i < taken ? "bg-primary" : "border border-[#7c8698] bg-background"} ${i === full / 2 ? "ml-1.5 sm:ml-2.5" : ""}`} />
      ))}
    </div>
  );
}
