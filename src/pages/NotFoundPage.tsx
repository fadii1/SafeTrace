import { Link } from 'react-router-dom';

export function NotFoundPage() {
  return (
    <div className="mx-auto max-w-xl px-4 py-20 text-center sm:px-6">
      <p className="font-mono text-sm font-semibold text-[#1F4E46]">404</p>
      <h1 className="mt-3 font-serif text-3xl font-bold text-[#1B1A17] sm:text-4xl">
        Page not found
      </h1>
      <p className="mt-3 text-base text-[#5C584F]">
        This page does not exist or has moved.
      </p>
      <div className="mt-8 flex flex-wrap items-center justify-center gap-4">
        <Link
          to="/"
          className="rounded-full bg-[#1F4E46] px-6 py-3 text-sm font-semibold text-[#FFFFFF] hover:bg-[#163A34] transition-colors"
        >
          Go to Home
        </Link>
        <Link to="/report" className="text-sm font-semibold text-[#1F4E46] hover:underline">
          Report Activity
        </Link>
      </div>
    </div>
  );
}
