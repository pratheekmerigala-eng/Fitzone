import { Link } from 'react-router-dom';

export default function NotFound() {
  return (
    <div className="container-x grid min-h-[60vh] place-items-center text-center">
      <div>
        <p className="font-display text-9xl font-black text-flare">404</p>
        <p className="mt-2 text-xl font-semibold">That page doesn't exist.</p>
        <Link to="/" className="btn btn-dark mt-6">Back to home</Link>
      </div>
    </div>
  );
}
