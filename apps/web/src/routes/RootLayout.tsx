import { Link, Outlet } from 'react-router-dom';

export function RootLayout() {
  return (
    <div className="page">
      <div className="page__inner">
        <header className="site-header">
          <Link className="logo" to="/">
            mimimi
          </Link>
          <nav className="site-nav">
            <a
              href="https://www.wikihow.com/Speak-in-Mimimi"
              target="_blank"
              rel="noreferrer"
              className="nav-link"
            >
              What is mimimi?
            </a>
          </nav>
        </header>

        <Outlet />

        <footer className="site-footer">
          Crafted for laughs · Swap vowels, keep the drama · <span>Built with Fastify + React</span>
        </footer>
      </div>
    </div>
  );
}
