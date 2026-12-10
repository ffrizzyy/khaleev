/**
 * The eval run history (F6, AC6, AC10): the supplied runs, newest first.
 *
 * The backend already returns history newest first, but the list sorts on the
 * `(created_at, id)` pair it actually renders, so a reordered or equal-timestamp
 * response can never make the visible order disagree with the timestamp column.
 * Each row is an {@link EvalRunCard}. When the list is the earlier-runs section
 * below the latest summary, the caller passes that latest run as `reference` so
 * every flagged row is still compared with it.
 */

import { useId } from "react";
import type { ReactElement } from "react";

import type { EvalRunDetail, EvalRunSummary } from "../types";
import { EvalRunCard } from "./EvalRunCard";

export interface EvalHistoryListProps {
  runs: readonly EvalRunSummary[];
  /** The run to compare flagged rows against; defaults to the newest here. */
  reference?: EvalRunSummary;
  /** Visible section heading; defaults to "Run history". */
  title?: string;
  /** Loads details for an expanded row; defaults to the real API. */
  loadDetail?: (runId: number) => Promise<EvalRunDetail>;
}

function timestampValue(run: EvalRunSummary): number {
  const parsed = Date.parse(run.created_at);
  return Number.isNaN(parsed) ? 0 : parsed;
}

function newestFirst(runs: readonly EvalRunSummary[]): EvalRunSummary[] {
  return [...runs].sort(
    (first, second) => timestampValue(second) - timestampValue(first) || second.id - first.id,
  );
}

export function EvalHistoryList({
  runs,
  reference,
  title = "Run history",
  loadDetail,
}: EvalHistoryListProps): ReactElement {
  const headingId = useId();
  const ordered = newestFirst(runs);
  const comparison = reference ?? ordered[0];

  return (
    <section className="history" aria-labelledby={headingId}>
      <div className="section-heading">
        <h3 className="section-heading__title" id={headingId}>
          {title}
        </h3>
      </div>
      {ordered.length === 0 ? (
        <p className="empty-state">No evaluation runs yet.</p>
      ) : (
        <ol className="history-list">
          {ordered.map((run) => (
            <li className="history-list__item" key={run.id}>
              <EvalRunCard run={run} reference={comparison} loadDetail={loadDetail} />
            </li>
          ))}
        </ol>
      )}
    </section>
  );
}
