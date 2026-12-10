/**
 * The one no-document state shared by Ask and Evaluate.
 *
 * Both pages need the same next step, so they use the same words and the same
 * route back to the Library instead of growing two slightly different empty
 * states.
 */

import { useId } from "react";
import type { ReactElement } from "react";
import { Link } from "react-router-dom";

export function SelectionRequired(): ReactElement {
  const headingId = useId();

  return (
    <section className="panel panel--empty" aria-labelledby={headingId}>
      <h3 className="panel__title" id={headingId}>
        No document selected
      </h3>
      <p className="panel__text">
        Choose a document in the <Link to="/">Library</Link> to continue.
      </p>
    </section>
  );
}
