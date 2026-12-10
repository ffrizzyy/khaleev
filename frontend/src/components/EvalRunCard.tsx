/**
 * One eval run as a ruled history card.
 *
 * The card follows the reference's anatomy without copying its content: a row
 * of two tag pills (`k = 5` and `Comparable` / `Not comparable`), a title with
 * the hit rate right-aligned, a muted secondary line, a meta row of two
 * icon-plus-text items read from the persisted run, and a footer action row
 * holding the per-entry disclosure.
 *
 * Comparability is stated in words, never by hue alone: the flag is a pill with
 * its own text and border, and the persisted difference that made the run
 * incomparable is spelled out in its own paragraph. Both metrics keep four
 * decimals plus a percentage, and the k a run used is named beside them, because
 * hit rates are only comparable at the same k.
 *
 * Entry details come from the shared {@link EvalRunDetails} disclosure, so the
 * latest summary and the history expose the same per-entry results.
 */

import { useId } from "react";
import type { ReactElement } from "react";

import type { EvalRunDetail, EvalRunSummary } from "../types";
import { formatMetric } from "../format";
import { EvalRunDetails } from "./EvalRunDetails";
import { EmbedderIcon, ScorerIcon } from "./Icons";

export interface EvalRunCardProps {
  run: EvalRunSummary;
  /** The latest run this one is compared against; defaults to the run itself. */
  reference?: EvalRunSummary;
  /** Loads per-entry results; defaults to the real `GET /api/evals/{id}`. */
  loadDetail?: (runId: number) => Promise<EvalRunDetail>;
}

/** Deterministic UTC rendering of the API's ISO-8601 timestamp. */
function formatRunTimestamp(value: string): string {
  return /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:\d{2}/.test(value)
    ? value.slice(0, 19).replace("T", " ")
    : value;
}

function revisionOf(run: EvalRunSummary): string {
  const value = run.config.golden_set_revision;
  if (typeof value === "string") {
    return value;
  }
  return value === null || value === undefined ? "" : JSON.stringify(value);
}

interface FieldDifference {
  label: string;
  current: string;
  latest: string;
}

function describeDifferences(run: EvalRunSummary, latest: EvalRunSummary): string {
  const differences: FieldDifference[] = [
    { label: "k", current: String(run.k), latest: String(latest.k) },
    { label: "embedder", current: run.embedder_id, latest: latest.embedder_id },
    { label: "scorer", current: run.scorer_id, latest: latest.scorer_id },
    {
      label: "golden-set revision",
      current: revisionOf(run),
      latest: revisionOf(latest),
    },
  ].filter((field) => field.current !== field.latest);

  if (differences.length === 0) {
    return "The persisted run configuration differs from the latest run.";
  }

  return `${differences
    .map((field) => `${field.label} differs (this run: ${field.current}; latest: ${field.latest})`)
    .join("; ")}.`;
}

export function EvalRunCard({ run, reference, loadDetail }: EvalRunCardProps): ReactElement {
  const titleId = useId();
  const latest = reference ?? run;

  return (
    <article
      className={run.flagged ? "run-card run-card--flagged" : "run-card"}
      aria-labelledby={titleId}
    >
      <div className="pill-row">
        <span className="pill">k = {run.k}</span>
        <span className={run.flagged ? "pill pill--flagged" : "pill pill--ok"}>
          {run.flagged ? "Not comparable" : "Comparable"}
        </span>
      </div>

      <div className="run-card__title-row">
        <h4 className="run-card__title" id={titleId}>
          Run #{run.id}
        </h4>
        <p className="run-card__hit">
          <span className="run-card__hit-label">Page hit rate</span>
          <span className="run-card__hit-value">{formatMetric(run.hit_rate)}</span>
        </p>
      </div>

      <p className="run-card__secondary">
        Answer faithfulness{" "}
        <span className="run-card__metric">{formatMetric(run.faithfulness)}</span> &middot;{" "}
        <time dateTime={run.created_at}>{formatRunTimestamp(run.created_at)}</time>
      </p>

      <p className="run-card__meta">
        <span>
          <EmbedderIcon className="run-card__icon" />
          {run.embedder_id}
        </span>
        <span>
          <ScorerIcon className="run-card__icon" />
          {run.scorer_id}
        </span>
      </p>

      {run.flagged ? (
        <p className="run-card__note run-card__note--flagged">{describeDifferences(run, latest)}</p>
      ) : null}

      <EvalRunDetails run={run} loadDetail={loadDetail} />
    </article>
  );
}
