/**
 * The selected-document strip shared by Ask and Evaluate.
 *
 * Both workflow steps name the same document and offer the same way back to the
 * Library, so the title, page count and change link stay identical between them.
 */

import type { ReactElement } from "react";
import { Link } from "react-router-dom";

import type { Document } from "../types";
import { ArrowIcon } from "./Icons";

export interface DocumentContextProps {
  document: Document;
}

function pagesLabel(pageCount: number): string {
  return `${pageCount} ${pageCount === 1 ? "page" : "pages"}`;
}

export function DocumentContext({ document }: DocumentContextProps): ReactElement {
  return (
    <section className="context-strip" aria-label="Selected document">
      <div className="context-strip__copy">
        <h3 className="context-strip__title">{document.title}</h3>
        <p className="context-strip__meta">{pagesLabel(document.page_count)}</p>
      </div>
      <p className="context-strip__action">
        <Link className="text-link" to="/" aria-label="Change document">
          Change
          <ArrowIcon className="text-link__icon" />
        </Link>
      </p>
    </section>
  );
}
