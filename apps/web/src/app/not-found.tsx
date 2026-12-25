import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center p-6 text-center">
      <h1 className="text-4xl font-bold text-[var(--iai-text)] mb-4">
        404 - Page Not Found
      </h1>
      <p className="text-[var(--iai-text-subtle)] mb-6">
        The requested page does not exist or has been moved.
      </p>
      <Link
        href="/"
        className="px-4 py-2 bg-[var(--iai-accent)] text-white rounded-md hover:opacity-90 transition-opacity"
      >
        Return Home
      </Link>
    </main>
  );
}
