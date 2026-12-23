/** Short on purpose: the form should be on the first screen. */
export function StudentHero() {
  return (
    <section>
      <div className="mx-auto max-w-6xl px-4 pb-2 pt-10 sm:px-6 sm:pt-12">
        <h1 className="max-w-3xl font-display text-3xl font-bold leading-tight sm:text-4xl">
          How much can you borrow if you take fewer credits?
        </h1>
        <p className="mt-4 max-w-[68ch] text-base leading-7 sm:text-lg sm:leading-8">
          Starting with the 2026-27 school year, your yearly federal loan limit gets smaller when
          you enroll less than full time. This is the Reduced Annual Loan Limit, previously called
          the Schedule of Reductions (SOR). Enter your credits to estimate it.
        </p>
        <p className="mt-2 max-w-[68ch] text-base leading-7 text-muted-foreground">
          Your whole year counts, so a heavier spring can balance a light fall. Parent PLUS loans
          are not reduced.
        </p>
      </div>
    </section>
  );
}
