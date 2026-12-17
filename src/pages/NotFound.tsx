import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="mx-auto flex max-w-md flex-col items-center px-4 py-28 text-center sm:px-6">
      <p className="section-eyebrow">Error 404</p>
      <h1 className="mt-3 font-serif text-5xl">Page Not Found</h1>
      <p className="mt-4 text-sm leading-relaxed text-neutral-500">
        The page you are looking for has moved or never existed. Let us guide you back to the collection.
      </p>
      <Link to="/" className="btn-primary mt-8">Return Home</Link>
    </div>
  );
}
