/**
 * Ask (F3, AC2): step 2 of the workflow.
 *
 * The shared document strip names the target and offers a way back to the
 * Library. The question form, answer and sources share the reading column;
 * opening a source adds the page viewer beside them on wide screens. After a
 * cited answer, a handoff links to the Evaluate step.
 *
 * With no selection the page uses the same no-document state as Evaluate and
 * renders no form, so no request can fire against nothing. The open viewer is
 * stored as the document id plus the page, and rendered only while that id is
 * still selected. Closing it returns focus to the source that opened it.
 *
 * A persisted selection can outlive its document. The page re-checks it on
 * mount against the list the Library already loaded, so a deleted document
 * falls straight to the plain empty state before its stale title can paint.
 * That check reads module state only and issues no request.
 */

import { useCallback, useEffect, useLayoutEffect, useRef, useState } from "react";
import type { ReactElement } from "react";
import { Link } from "react-router-dom";

import { AskPanel } from "../components/AskPanel";
import { DocumentContext } from "../components/DocumentContext";
import { ArrowIcon } from "../components/Icons";
import { PageViewer } from "../components/PageViewer";
import { SelectionRequired } from "../components/SelectionRequired";
import { reconcileSelection, useSelectedDocument } from "../state/selectedDocument";

interface OpenPage {
  documentId: number;
  page: number;
}

export function Chat(): ReactElement {
  const selected = useSelectedDocument();
  const [openPage, setOpenPage] = useState<OpenPage | null>(null);
  const viewerTrigger = useRef<HTMLButtonElement | null>(null);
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
    (page: number, trigger?: HTMLButtonElement): void => {
      if (selectedId !== null) {
        viewerTrigger.current = trigger ?? null;
        setOpenPage({ documentId: selectedId, page });
      }
    },
    [selectedId],
  );

  const dismissViewer = useCallback((): void => {
    setOpenPage(null);
  }, []);

  // A non-modal viewer must hand focus back to its trigger when it closes.
  useEffect(() => {
    if (openPage === null) {
      const trigger = viewerTrigger.current;
      viewerTrigger.current = null;
      trigger?.focus();
    }
  }, [openPage]);

  if (selected === null) {
    return (
      <section className="page" aria-labelledby="ask-heading">
        <header className="page__header">
          <h2 className="page__title" id="ask-heading">
            Ask
          </h2>
        </header>
        <SelectionRequired />
      </section>
    );
  }

  const visiblePage =
    openPage !== null && openPage.documentId === selected.id ? openPage.page : null;

  return (
    <section className="page" aria-labelledby="ask-heading">
      <header className="page__header">
        <h2 className="page__title" id="ask-heading">
          Ask
        </h2>
      </header>

      <DocumentContext document={selected} />

      <div className={visiblePage === null ? "page-grid" : "page-grid page-grid--two"}>
        <div className="page-grid__main">
          <AskPanel
            document={selected}
            onOpenPage={openCitedPage}
            activePage={visiblePage}
            nextStep={
              <p className="workflow-next">
                <Link className="text-link" to="/evals">
                  Evaluate this document
                  <ArrowIcon className="text-link__icon" />
                </Link>
              </p>
            }
          />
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
