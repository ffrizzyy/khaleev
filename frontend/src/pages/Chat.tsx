/**
 * The Chat page (F3, AC2) in the editorial reading layout.
 *
 * A slim document context strip names the selected document and links back to
 * the Library. The question form, answer and citations share the main reading
 * column; opening a citation adds the page viewer beside them on wide screens
 * and below them on narrow screens.
 *
 * Behaviour is unchanged: with no selection the page explains how to pick a
 * document and renders no form, so no request can fire against nothing. The
 * open viewer is stored as the document id plus the page, and rendered only
 * while that id is still selected.
 *
 * A persisted selection can outlive its document. The page re-checks it on
 * mount against the list the Library already loaded, so a deleted document
 * falls straight to the plain empty state before its stale title can paint.
 * That check reads module state only and issues no request.
 */

import { useCallback, useLayoutEffect, useState } from "react";
import type { ReactElement } from "react";
import { Link } from "react-router-dom";

import { AskPanel } from "../components/AskPanel";
import { ArrowIcon } from "../components/Icons";
import { PageViewer } from "../components/PageViewer";
import { reconcileSelection, useSelectedDocument } from "../state/selectedDocument";

interface OpenPage {
  documentId: number;
  page: number;
}

export function Chat(): ReactElement {
  const selected = useSelectedDocument();
  const [openPage, setOpenPage] = useState<OpenPage | null>(null);
  const selectedId = selected?.id ?? null;

  // The persisted id can outlive its document. Re-check it against the list the
  // app already loaded (the Library records it) so a deleted document shows the
  // plain empty state instead of a confident stale-title strip. This
  // reads module state only: it mints no request, which the page's tests pin.
  // It is a layout effect, not a plain effect: a layout effect runs before the
  // browser paints, so the discard is committed before the stale title could be
  // shown — a plain effect runs after paint and would flash it for one frame.
  useLayoutEffect(() => {
    reconcileSelection();
  }, []);

  const openCitedPage = useCallback(
    (page: number): void => {
      if (selectedId !== null) {
        setOpenPage({ documentId: selectedId, page });
      }
    },
    [selectedId],
  );

  const dismissViewer = useCallback((): void => {
    setOpenPage(null);
  }, []);

  if (selected === null) {
    return (
      <section className="page" aria-labelledby="chat-heading">
        <header className="page__header">
          <h2 className="page__title" id="chat-heading">
            Chat
          </h2>
        </header>
        <p className="page__lede">No document selected. Choose one in the Library.</p>
        <p className="page__action">
          <Link className="text-link" to="/">
            Open Library
          </Link>
        </p>
      </section>
    );
  }

  const visiblePage =
    openPage !== null && openPage.documentId === selected.id ? openPage.page : null;

  return (
    <section className="page" aria-labelledby="chat-heading">
      <header className="page__header">
        <h2 className="page__title" id="chat-heading">
          Chat
        </h2>
      </header>

      <section className="context-strip" aria-label="Selected document">
        <div className="context-strip__copy">
          <h3 className="context-strip__title">{selected.title}</h3>
          <p className="context-strip__meta">
            {selected.page_count} {selected.page_count === 1 ? "page" : "pages"}
          </p>
        </div>
        <p className="context-strip__action">
          <Link className="text-link" to="/">
            Library
            <ArrowIcon className="text-link__icon" />
          </Link>
        </p>
      </section>

      <div className={visiblePage === null ? "page-grid" : "page-grid page-grid--two"}>
        <div className="page-grid__main">
          <AskPanel document={selected} onOpenPage={openCitedPage} activePage={visiblePage} />
        </div>
        {visiblePage !== null ? (
          <aside className="page-grid__side" aria-label="Cited page">
            <PageViewer
              documentId={selected.id}
              pageNumber={visiblePage}
              pageCount={selected.page_count}
              onDismiss={dismissViewer}
            />
          </aside>
        ) : null}
      </div>
    </section>
  );
}
