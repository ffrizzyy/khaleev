/**
 * The per-entry disclosure shared by the latest summary and every earlier card.
 *
 * Details are fetched on demand from `GET /api/evals/{run_id}` and live behind a
 * native `<button>` with `aria-expanded`/`aria-controls`, so the disclosure is
 * operable with Enter or Space as well as a pointer. The controlled container is
 * always in the DOM (hidden while collapsed), so the `aria-controls` idref
 * always resolves. Keeping this one component means the latest run and the
 * history show the same entries under the same labels.
 */

import { useId, useState } from "react";
import type { ReactElement } from "react";

import { isApiError } from "../api/client";
import { getEvalRun } from "../api/evals";
import { formatMetric } from "../format";
import type { EvalRunDetail, EvalRunSummary } from "../types";

export interface EvalRunDetailsProps {
  run: EvalRunSummary;
  /** Loads details for the run; defaults to the real `GET /api/evals/{id}`. */
  loadDetail?: (runId: number) => Promise<EvalRunDetail>;
}

function describeFailure(error: unknown): string {
  if (isApiError(error)) {
    return error.detail;
  }
  return error instanceof Error ? error.message : "Unknown error";
}

export function EvalRunDetails({
  run,
  loadDetail = getEvalRun,
}: EvalRunDetailsProps): ReactElement {
  const detailId = useId();
  const [expanded, setExpanded] = useState(false);
  const [detail, setDetail] = useState<EvalRunDetail | null>(null);
  const [detailError, setDetailError] = useState<string | null>(null);
  const [loadingDetail, setLoadingDetail] = useState(false);

  async function toggleDetails(): Promise<void> {
    const next = !expanded;
    setExpanded(next);
    if (!next || detail !== null || loadingDetail) {
      return;
    }
    setLoadingDetail(true);
    setDetailError(null);
    try {
      setDetail(await loadDetail(run.id));
    } catch (error) {
      setDetailError(`Could not load details: ${describeFailure(error)}`);
    } finally {
      setLoadingDetail(false);
    }
  }

  return (
    <div className="run-details">
      <div className="run-card__footer">
        <button
          className="button"
          type="button"
          aria-label={
            expanded ? `Hide details for run ${run.id}` : `Show details for run ${run.id}`
          }
          aria-expanded={expanded}
          aria-controls={detailId}
          onClick={() => void toggleDetails()}
        >
          {expanded ? "Hide details" : "View details"}
        </button>
      </div>

      <div className="run-card__detail" id={detailId} hidden={!expanded}>
        {expanded ? (
          <>
            {loadingDetail ? (
              <p className="status" role="status">
                Loading details for run {run.id}…
              </p>
            ) : null}
            {detailError !== null ? (
              <p className="alert" role="alert">
                {detailError}
              </p>
            ) : null}
            {detail !== null ? (
              <section className="entries" aria-label={`Details for run ${run.id}`}>
                {detail.entries.length === 0 ? (
                  <p className="empty-state">This run has no entry details.</p>
                ) : (
                  <ul className="entries__list">
                    {detail.entries.map((entry) => (
                      <li className="entry" key={entry.golden_index}>
                        <h5 className="entry__title">Question {entry.golden_index + 1}</h5>
                        <p className="entry__meta">
                          <strong>{entry.hit ? "Hit" : "Miss"}</strong> at k={detail.k}.
                        </p>
                        <p className="entry__meta">
                          {entry.claims} {entry.claims === 1 ? "claim" : "claims"} ·{" "}
                          {entry.supported_claims} supported · {formatMetric(entry.faithfulness)}{" "}
                          faithful.
                        </p>
                        <blockquote className="entry__quote">
                          <p>{entry.answer}</p>
                        </blockquote>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            ) : null}
          </>
        ) : null}
      </div>
    </div>
  );
}
