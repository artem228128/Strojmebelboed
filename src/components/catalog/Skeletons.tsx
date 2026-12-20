// Loading placeholders shaped like the real catalogue blocks, so the page doesn't jump
// when the data arrives. Hidden from screen readers; the live region announces loading.
const Bar = ({ className = "" }: { className?: string }) => <div className={`skel ${className}`} />;

export function CardSkeleton() {
  return (
    <li className="flex flex-col rounded-[var(--radius-md)] bg-white p-1.5 sm:p-2" aria-hidden>
      <Bar className="skel-on-white aspect-square !rounded-[var(--radius-sm)]" />
      <div className="px-1.5 pb-1 pt-3 sm:px-2 sm:pb-1.5">
        <Bar className="h-3.5 w-[92%]" />
        <Bar className="mt-2 h-3.5 w-[64%]" />
        <Bar className="mt-3 h-3 w-[45%]" />
        <div className="mt-4 flex items-center justify-between">
          <Bar className="h-5 w-20" />
          <Bar className="h-10 w-10 !rounded-full" />
        </div>
      </div>
    </li>
  );
}

function Loading() {
  return <span className="sr-only" role="status">Loading…</span>;
}

export function ListingSkeleton({ withHeader = true }: { withHeader?: boolean }) {
  return (
    <>
      <Loading />
      {withHeader && (
        <div aria-hidden>
          <Bar className="h-4 w-40" />
          <Bar className="mt-5 h-[clamp(44px,5vw,80px)] w-64 sm:w-96" />
          <div className="mt-6 flex gap-2 overflow-hidden">
            {[90, 130, 150, 120, 170, 110, 140].map((w, i) => (
              <div key={i} style={{ width: w }} className="shrink-0">
                <Bar className="h-9 !rounded-full" />
              </div>
            ))}
          </div>
        </div>
      )}
      <div className="mt-6 grid grid-cols-1 gap-4 lg:mt-8 lg:grid-cols-12 lg:gap-10" aria-hidden>
        <div className="hidden h-fit rounded-[var(--radius-md)] bg-white p-5 lg:col-span-3 lg:block">
          <Bar className="skel-on-white h-5 w-24" />
          <div className="mt-5 space-y-3">
            {Array.from({ length: 9 }, (_, i) => (
              <div key={i} className="flex justify-between gap-4">
                <Bar className="skel-on-white h-4 w-[70%]" />
                <Bar className="skel-on-white h-4 w-8" />
              </div>
            ))}
          </div>
        </div>
        <Bar className="h-14 !rounded-[var(--radius-md)] lg:hidden" />
        <div className="min-w-0 lg:col-span-9">
          <div className="flex gap-3">
            <Bar className="h-11 flex-1 !rounded-full" />
            <Bar className="h-11 w-24 !rounded-full" />
            <Bar className="hidden h-11 w-44 !rounded-full sm:block" />
          </div>
          <Bar className="mt-5 h-4 w-28" />
          <ul className="mt-5 grid grid-cols-2 gap-x-3 gap-y-8 sm:gap-x-4 xl:grid-cols-4">
            {Array.from({ length: 8 }, (_, i) => <CardSkeleton key={i} />)}
          </ul>
        </div>
      </div>
    </>
  );
}

export function SectionsSkeleton() {
  return (
    <>
      <Loading />
      <div aria-hidden>
        <Bar className="mt-10 h-4 w-32" />
        <ul className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="overflow-hidden rounded-[var(--radius-md)] bg-white">
              <Bar className="aspect-[4/3] !rounded-none" />
              <div className="p-5">
                <Bar className="skel-on-white h-5 w-2/3" />
                <div className="mt-4 flex gap-1.5">
                  <Bar className="skel-on-white h-8 w-24 !rounded-full" />
                  <Bar className="skel-on-white h-8 w-20 !rounded-full" />
                  <Bar className="skel-on-white h-8 w-28 !rounded-full" />
                </div>
              </div>
            </li>
          ))}
        </ul>
      </div>
    </>
  );
}

export function ProductSkeleton() {
  return (
    <>
      <Loading />
      <div aria-hidden>
        <Bar className="h-4 w-64" />
        <div className="mt-5 grid grid-cols-1 gap-6 lg:mt-8 lg:grid-cols-12 lg:gap-10">
          <div className="lg:col-span-6">
            <Bar className="aspect-square !rounded-[var(--radius-md)]" />
            <div className="mt-3 hidden gap-3 sm:flex">
              {Array.from({ length: 5 }, (_, i) => <Bar key={i} className="h-20 w-20 !rounded-[var(--radius-sm)]" />)}
            </div>
          </div>
          <div className="lg:col-span-5 lg:col-start-8">
            <Bar className="h-4 w-40" />
            <Bar className="mt-4 h-9 w-full" />
            <Bar className="mt-2 h-9 w-3/4" />
            <Bar className="mt-5 h-4 w-56" />
            <div className="mt-8 rounded-[var(--radius-md)] bg-white p-6">
              <Bar className="skel-on-white h-10 w-40" />
              <div className="mt-6 flex gap-3">
                <Bar className="skel-on-white h-[52px] w-32 !rounded-full" />
                <Bar className="skel-on-white h-[52px] flex-1 !rounded-full" />
              </div>
            </div>
            <Bar className="mt-10 h-4 w-32" />
            <div className="mt-3 space-y-4">
              {Array.from({ length: 7 }, (_, i) => (
                <div key={i} className="flex justify-between gap-6">
                  <Bar className="h-4 w-36" />
                  <Bar className="h-4 w-20" />
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </>
  );
}

export function HomeCatalogSkeleton() {
  return (
    <section className="section" aria-hidden>
      <div className="wrap">
        <Bar className="h-12 w-72 sm:w-96" />
        <Bar className="mt-4 h-4 w-full max-w-xl" />
        <ul className="mt-10 grid grid-cols-2 gap-3 md:grid-cols-3 xl:grid-cols-6">
          {Array.from({ length: 6 }, (_, i) => (
            <li key={i} className="rounded-[var(--radius-md)] bg-white p-2">
              <Bar className="aspect-square !rounded-[var(--radius-sm)]" />
              <Bar className="skel-on-white mx-2 mb-2 mt-3 h-4 w-3/4" />
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
