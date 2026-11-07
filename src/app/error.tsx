"use client";

export default function GlobalError({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <div className="flex min-h-[70vh] flex-col items-center justify-center px-4 text-center">
      <p className="text-xs uppercase tracking-[0.3em] text-gold-500">Something went wrong</p>
      <h1 className="mt-4 font-serif text-4xl font-medium sm:text-5xl">
        An unexpected error occurred
      </h1>
      <p className="mt-4 max-w-md text-sm leading-relaxed text-muted">
        Please try again. If the problem continues, contact us and we&apos;ll make it right.
      </p>
      {error.digest && (
        <p className="mt-2 text-xs text-muted">Reference: {error.digest}</p>
      )}
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <button
          onClick={reset}
          className="bg-emerald-900 px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] text-white transition-colors hover:bg-emerald-800"
        >
          Try Again
        </button>
        <a
          href="/"
          className="border border-ink px-6 py-3 text-xs font-medium uppercase tracking-[0.18em] transition-colors hover:bg-ink hover:text-white"
        >
          Home
        </a>
      </div>
    </div>
  );
}
