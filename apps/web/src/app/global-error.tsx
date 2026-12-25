'use client';

export default function GlobalError({
  error: _error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  return (
    <html lang="en">
      <body>
        <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
          <h1 className="text-4xl font-bold text-[var(--iai-text)] mb-4">
            Something went wrong
          </h1>
          <p className="text-[var(--iai-text-subtle)] mb-6">
            An unexpected error occurred.
          </p>
          <button
            onClick={() => reset()}
            className="px-4 py-2 bg-[var(--iai-accent)] text-white rounded-md hover:opacity-90 transition-opacity"
          >
            Try again
          </button>
        </main>
      </body>
    </html>
  );
}
