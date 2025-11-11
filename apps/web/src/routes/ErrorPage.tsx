import { Link, isRouteErrorResponse, useRouteError } from 'react-router-dom';

export function ErrorPage() {
  const error = useRouteError();
  const message = isRouteErrorResponse(error)
    ? `${error.status} · ${error.statusText}`
    : error instanceof Error
      ? error.message
      : 'Something went wrong';

  return (
    <div className="panel">
      <h1>Well… that was unexpected.</h1>
      <p className="muted">{message}</p>
      <Link className="button" to="/">
        Go back home
      </Link>
    </div>
  );
}
