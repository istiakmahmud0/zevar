import Link from "next/link";

export default function NotFound() {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-gold-500">404</p>
      <h1 className="mt-4 font-serif text-4xl font-medium sm:text-5xl">
        This page slipped away
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
        The page you are looking for doesn&apos;t exist or may have been moved.
        Explore our collections instead — new arrivals land every week.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          href="/collections/all"
          className="bg-emerald-900 px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800"
        >
          Shop All
        </Link>
        <Link
          href="/"
          className="border border-ink px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] transition-colors hover:bg-ink hover:text-white"
        >
          Home
        </Link>
      </div>
    </div>
  );
}
