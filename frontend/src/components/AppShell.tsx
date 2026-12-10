/**
 * The editorial app shell: a full-height paper canvas, compact navigation rail
 * and the page's reading area.
 *
 * The rail numbers the three routes in workflow order — Library, Ask, Evaluate —
 * so navigation explains the product sequence instead of listing three tools.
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
          <NavLink
            className="rail__link"
            to="/"
            end
            aria-label="Step 1: Library"
            title="Step 1: Library"
          >
            <LibraryIcon />
            <span className="rail__label">
              <span className="rail__step" aria-hidden="true">
                1
              </span>
              <span className="rail__text">Library</span>
            </span>
          </NavLink>
          <NavLink className="rail__link" to="/chat" aria-label="Step 2: Ask" title="Step 2: Ask">
            <ChatIcon />
            <span className="rail__label">
              <span className="rail__step" aria-hidden="true">
                2
              </span>
              <span className="rail__text">Ask</span>
            </span>
          </NavLink>
          <NavLink
            className="rail__link"
            to="/evals"
            aria-label="Step 3: Evaluate"
            title="Step 3: Evaluate"
          >
            <EvalIcon />
            <span className="rail__label">
              <span className="rail__step" aria-hidden="true">
                3
              </span>
              <span className="rail__text">Evaluate</span>
            </span>
          </NavLink>
        </div>
      </nav>

      <main className="app-main">
        <Outlet />
      </main>
    </div>
  );
}
