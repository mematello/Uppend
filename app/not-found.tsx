import Link from 'next/link';

export default function NotFound() {
  return (
    <main className="min-h-screen flex flex-col items-center justify-center bg-paper text-ink font-sans px-6 pt-6 pb-40 sm:pb-44">
      <div className="w-full max-w-[480px] bg-card border border-hairline rounded-ledger p-6">
        <p className="font-label text-xs uppercase tracking-widest text-muted-ink">
          Not found
        </p>
        <h1 className="font-display text-2xl font-normal text-ink mt-2">
          Page not found
        </h1>
        <p className="text-sm text-muted-ink mt-2">
          The page you asked for does not exist or has moved.
        </p>
        <div className="mt-6 border-t border-hairline pt-3.5 flex flex-col-reverse sm:flex-row sm:justify-end gap-3">
          <Link
            href="/dashboard"
            className="btn-secondary rounded-ledger min-h-[44px] px-4 inline-flex items-center justify-center sm:min-w-[176px]"
          >
            Go to dashboard
          </Link>
          <Link
            href="/"
            className="btn-primary rounded-ledger min-h-[44px] px-4 inline-flex items-center justify-center sm:min-w-[176px]"
          >
            Back to home
          </Link>
        </div>
      </div>
    </main>
  );
}
