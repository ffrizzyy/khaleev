/**
 * The editorial app shell: a full-height paper canvas, compact navigation rail
 * and the page's reading area.
 *
 * The top bar (pill search, the two circular icon links and the avatar) stays
 * absent. The rail contains the supplied Khaleev wordmark and the three real
 * routes, with accessible names and labels that appear in the desktop sidebar.
 * The product name remains a visually hidden top-level heading so each page
 * keeps exactly one h1.
 */

import type { ReactElement } from "react";
import { NavLink, Outlet } from "react-router-dom";

import { ChatIcon, EvalIcon, LibraryIcon } from "./Icons";
import { Logo } from "./Logo";

export function AppShell(): ReactElement {
  return (
    <div className="app-frame">
      <h1 className="visually-hidden">Khaleev</h1>

      <nav className="rail" aria-label="Primary">
        <span className="rail__brand">
          <Logo size={22} />
        </span>
        <div className="rail__links">
          <NavLink className="rail__link" to="/" end aria-label="Library" title="Library">
            <LibraryIcon />
            <span className="rail__label">Library</span>
          </NavLink>
          <NavLink className="rail__link" to="/chat" aria-label="Chat" title="Chat">
            <ChatIcon />
            <span className="rail__label">Chat</span>
          </NavLink>
          <NavLink
            className="rail__link"
            to="/evals"
            aria-label="Eval dashboard"
            title="Eval dashboard"
          >
            <EvalIcon />
            <span className="rail__label">Eval dashboard</span>
          </NavLink>
        </div>
      </nav>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
