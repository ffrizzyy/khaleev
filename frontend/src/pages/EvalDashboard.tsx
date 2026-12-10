/**
 * Evaluate (F6, AC6, AC10): step 3 of the workflow.
 *
 * The page runs an evaluation for the active document, shows the latest run's
 * two metrics once, and lists only the earlier runs below it. The page is the
 * only stateful eval component; the cards, history list and golden set view stay
 * presentational. A keyed inner panel owns the per-document state, so switching
 * documents remounts it instead of briefly showing the previous document's data.
 *
 * Three guarantees are encoded here:
 *
 * * With no document selected the page uses the shared no-document state and
 *   fires no request at all.
 * * A run is triggered with the chosen `k`, then the returned run is inserted
 *   immediately and the history is re-fetched, so the new metrics appear without
 *   a manual refresh.
 * * A failed run or golden-set load is rendered as text with the API's own
 *   detail (the 422 empty-set message included) plus the next step, never as an
 *   unhandled rejection or a blank panel.
 *
 * A fourth rule is the stale selection (Locked intent #17): the persisted id can
 * outlive its document, so the page re-checks it on mount against the list the
 * Library already loaded, and reads the API's own answer as the same case — a
 * 404 from the history route, or a 404 from the golden route whose detail names
 * the missing document. Both discard the selection silently and fall back to the
 * shared no-document state; every other failure keeps its error notice. No new
 * request is issued for any of it.
 */

import { useEffect, useId, useLayoutEffect, useState } from "react";
import type { FormEvent, ReactElement } from "react";

import { isApiError } from "../api/client";
import { getGoldenSet, listEvalRuns, startEval } from "../api/evals";
import { DocumentContext } from "../components/DocumentContext";
import { EvalHistoryList } from "../components/EvalHistoryList";
import { EvalRunDetails } from "../components/EvalRunDetails";
import { GoldenSetView } from "../components/GoldenSetView";
import type { GoldenSetViewError } from "../components/GoldenSetView";
import { SelectionRequired } from "../components/SelectionRequired";
import { formatMetric } from "../format";
import {
  clearSelectedDocument,
  reconcileSelection,
  useSelectedDocument,
} from "../state/selectedDocument";
import type { Document, EvalRunSummary, GoldenSet } from "../types";

function describeFailure(error: unknown): string {
  if (isApiError(error)) {
    return error.detail;
  }
  return error instanceof Error ? error.message : "Unknown error";
}

/**
 * True when a 404 means the document itself is gone.
 *
 * The golden route 404s both for an unknown document (stale selection — silent)
 * and for a missing golden-set file (a real, fixable condition that keeps its
 * own actionable message), so only a detail naming the missing document counts.
 * The API's wording is `document <id> does not exist`.
 */
function isMissingDocumentError(error: unknown): boolean {
  return (
    isApiError(error) &&
    error.status === 404 &&
    /document\s+\d+\s+does not exist/i.test(error.detail)
  );
}

function describeRunFailure(error: unknown): string {
  if (isApiError(error)) {
    switch (error.status) {
      case 404:
        return "The document or golden set is missing. Re-upload the PDF or add a golden set, then retry.";
      case 422:
        return `Could not start the evaluation: ${error.detail} Edit the golden-set JSON on disk, then retry.`;
      case 503:
        return `Evaluation unavailable: ${error.detail}`;
      default:
        return `Could not start the evaluation: ${error.detail}`;
    }
  }
  if (error instanceof Error) {
    return `Could not start the evaluation: ${error.message}`;
  }
  return "Could not start the evaluation.";
}

function formatSampleSize(value: number, unit: "question" | "answer"): string {
  return `${value} ${unit}${value === 1 ? "" : "s"}`;
}

function formatRunTimestamp(value: string): string {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)
    ? value.slice(0, 19).replace("T", " ")
    : value;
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

interface EvaluationPanelProps {
  document: Document;
}

function EvaluationPanel({ document }: EvaluationPanelProps): ReactElement {
  const documentId = document.id;
  const kInputId = useId();

  const [history, setHistory] = useState<EvalRunSummary[] | null>(null);
  const [historyError, setHistoryError] = useState<string | null>(null);
  const [goldenSet, setGoldenSet] = useState<GoldenSet | null>(null);
  const [goldenError, setGoldenError] = useState<GoldenSetViewError | null>(null);
  const [kInput, setKInput] = useState("5");
  const [running, setRunning] = useState(false);
  const [runError, setRunError] = useState<string | null>(null);
  const [refreshToken, setRefreshToken] = useState(0);

  useEffect(() => {
    let active = true;
    listEvalRuns(documentId)
      .then((next) => {
        if (active) {
          setHistoryError(null);
          setHistory(next);
        }
      })
      .catch((error: unknown) => {
        if (active) {
          if (isApiError(error) && error.status === 404) {
            // This route 404s only for an unknown document: the persisted
            // selection outlived it, so discard it and let the page fall back to
            // its plain "No document selected" state. Never an error notice.
            clearSelectedDocument();
            return;
          }
          setHistoryError(describeFailure(error));
        }
      });
    return () => {
      active = false;
    };
  }, [documentId, refreshToken]);

  useEffect(() => {
    let active = true;
    getGoldenSet(documentId)
      .then((next) => {
        if (active) {
          setGoldenError(null);
          setGoldenSet(next);
        }
      })
      .catch((error: unknown) => {
        if (!active) {
          return;
        }
        if (isMissingDocumentError(error)) {
          // The document is gone, so the golden set cannot exist either: the
          // same silent discard as above, never a golden-set error card.
          clearSelectedDocument();
          return;
        }
        setGoldenError({
          status: isApiError(error) ? error.status : null,
          message: describeFailure(error),
        });
      });
    return () => {
      active = false;
    };
  }, [documentId, refreshToken]);

  const orderedHistory = history === null ? [] : newestFirst(history);
  const latest = orderedHistory.length > 0 ? orderedHistory[0] : null;
  const earlierRuns = orderedHistory.slice(1);
  const latestSampleSize =
    latest !== null &&
    goldenSet !== null &&
    latest.config.golden_set_revision === goldenSet.revision
      ? goldenSet.entries.length
      : null;
  const loadingHistory = history === null && historyError === null;

  async function runEvaluation(event: FormEvent<HTMLFormElement>): Promise<void> {
    event.preventDefault();
    if (running) {
      return;
    }
    const k = Number(kInput);
    if (!Number.isInteger(k) || k < 1) {
      setRunError("Passages (k) must be a whole number of 1 or more.");
      return;
    }

    setRunning(true);
    setRunError(null);
    try {
      const created = await startEval(documentId, k);
      const createdSummary: EvalRunSummary = {
        ...created,
        comparable: true,
        flagged: false,
      };
      setHistory((current) => [
        createdSummary,
        ...(current ?? []).filter((run) => run.id !== created.id),
      ]);
      setRefreshToken((token) => token + 1);
    } catch (error) {
      setRunError(describeRunFailure(error));
    } finally {
      setRunning(false);
    }
  }

  function retryLoad(): void {
    setHistoryError(null);
    setGoldenError(null);
    setRefreshToken((token) => token + 1);
  }

  return (
    <>
      <div className="eval-toolbar">
        <section className="run-control" aria-label="Run an evaluation" aria-busy={running}>
          <form className="run-form" onSubmit={(event) => void runEvaluation(event)}>
            <label className="field__label" htmlFor={kInputId}>
              Passages (k)
            </label>
            <input
              className="field__number"
              id={kInputId}
              type="number"
              min={1}
              step={1}
              inputMode="numeric"
              value={kInput}
              disabled={running}
              onChange={(event) => setKInput(event.currentTarget.value)}
            />
            <button className="button button--primary" type="submit" disabled={running}>
              Run evaluation
            </button>
          </form>
          {running ? (
            <p className="status" role="status">
              Running evaluation…
            </p>
          ) : null}
          {runError !== null ? (
            <p className="alert" role="alert">
              {runError}
            </p>
          ) : null}
        </section>
      </div>

      <div className="page-grid page-grid--two">
        <div className="page-grid__main">
          {historyError !== null ? (
            <div className="notice" role="alert">
              <p className="notice__text">Could not load runs: {historyError}</p>
              <button className="button" type="button" onClick={retryLoad}>
                Retry
              </button>
            </div>
          ) : null}

          {loadingHistory ? (
            <p className="status" role="status">
              Loading runs…
            </p>
          ) : null}

          {history !== null && history.length === 0 ? (
            <section className="panel panel--empty" aria-labelledby="no-runs-heading">
              <h3 className="panel__title" id="no-runs-heading">
                No runs yet
              </h3>
              <p className="panel__text">Edit the golden-set JSON on disk, then run.</p>
            </section>
          ) : null}

          {latest !== null ? (
            <section className="panel panel--latest" aria-labelledby="latest-run-heading">
              <div className="section-heading">
                <h3 className="panel__title" id="latest-run-heading">
                  Latest run
                </h3>
                <p className="latest-run__stamp">
                  Run #{latest.id} · k={latest.k} ·{" "}
                  <time dateTime={latest.created_at}>{formatRunTimestamp(latest.created_at)}</time>
                </p>
              </div>
              <dl className="metrics">
                <div className="metric">
                  <dt className="metric__label">Page hit rate</dt>
                  <dd className="metric__value">
                    <span className="metric__number">{formatMetric(latest.hit_rate)}</span>
                    <span className="metric__sample">
                      {latestSampleSize === null
                        ? "Sample unavailable"
                        : formatSampleSize(latestSampleSize, "question")}
                    </span>
                  </dd>
                </div>
                <div className="metric">
                  <dt className="metric__label">Answer faithfulness</dt>
                  <dd className="metric__value">
                    <span className="metric__number">{formatMetric(latest.faithfulness)}</span>
                    <span className="metric__sample">
                      {latestSampleSize === null
                        ? "Sample unavailable"
                        : formatSampleSize(latestSampleSize, "answer")}
                    </span>
                  </dd>
                </div>
              </dl>
              <EvalRunDetails run={latest} />
            </section>
          ) : null}

          {latest !== null && earlierRuns.length > 0 ? (
            <EvalHistoryList runs={earlierRuns} reference={latest} title="Earlier runs" />
          ) : null}
        </div>

        <div className="page-grid__side">
          <GoldenSetView
            goldenSet={goldenSet}
            error={goldenError}
            loading={goldenSet === null && goldenError === null}
          />
        </div>
      </div>
    </>
  );
}

export function EvalDashboard(): ReactElement {
  const selected = useSelectedDocument();

  // The persisted id can outlive its document. Re-check it against the list the
  // Library already loaded, and drop to the plain empty state when it is gone.
  // No request is minted here (the page's request set is pinned by its tests);
  // a reload straight onto this page is covered by the API's own 404s above.
  // It is a layout effect, not a plain effect: a layout effect runs before the
  // browser paints, so the discard is committed before the stale selection could
  // be shown — a plain effect runs after paint and would flash it for one frame.
  useLayoutEffect(() => {
    reconcileSelection();
  }, []);

  return (
    <section className="page" aria-labelledby="evaluate-heading">
      <header className="page__header">
        <h2 className="page__title" id="evaluate-heading">
          Evaluate
        </h2>
      </header>
      {selected === null ? (
        <SelectionRequired />
      ) : (
        <>
          <DocumentContext document={selected} />
          <EvaluationPanel key={selected.id} document={selected} />
        </>
      )}
    </section>
  );
}
