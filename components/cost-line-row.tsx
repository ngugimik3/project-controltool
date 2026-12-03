"use client";

import { useRef, useState, useTransition } from "react";
import { deleteCostLineAction, updateCostLineAction } from "@/lib/actions/costing";
import { fmt, fmtPercent } from "@/lib/planner";
import type { CostLineView } from "@/lib/types";
import { ConfirmButton } from "./forms";
import { toast } from "./toast";

type Values = { code: string; budget: string; actual: string };

function amount(value: string): number {
  const parsed = Number(value);
  return Number.isFinite(parsed) && parsed > 0 ? parsed : 0;
}

export function CostLineRow({
  projectId,
  line,
  canDelete,
}: {
  projectId: string;
  line: CostLineView;
  canDelete: boolean;
}) {
  const [values, setValues] = useState<Values>({
    code: line.code,
    budget: String(line.budget),
    actual: String(line.actual),
  });
  const [, startTransition] = useTransition();
  const saved = useRef(JSON.stringify(values));

  function save(next: Values) {
    setValues(next);
    const key = JSON.stringify(next);
    if (key === saved.current) return;
    const formData = new FormData();
    formData.set("projectId", projectId);
    formData.set("lineId", line.id);
    formData.set("code", next.code);
    formData.set("budget", next.budget);
    formData.set("actual", next.actual);
    startTransition(async () => {
      const result = await updateCostLineAction(formData);
      if (result.error) toast(result.error);
      else saved.current = key;
    });
  }

  const budget = amount(values.budget);
  const actual = amount(values.actual);
  const forecast = Math.max(budget, actual);
  const variance = budget - actual;
  const variancePct = budget > 0 ? (variance / budget) * 100 : 0;
  const spentPct = budget > 0 ? (actual / budget) * 100 : actual > 0 ? 100 : 0;
  const over = spentPct > 100;

  return (
    <tr id={`cost-${line.id}`}>
      <td>
        <input
          aria-label="Cost code"
          value={values.code}
          onChange={(event) => setValues({ ...values, code: event.target.value })}
          onBlur={() => save(values)}
        />
      </td>
      <td className="n">
        <input
          aria-label="Budget"
          type="number"
          min="0"
          step="0.01"
          value={values.budget}
          style={{ maxWidth: 130, textAlign: "right" }}
          onChange={(event) => setValues({ ...values, budget: event.target.value })}
          onBlur={() => save(values)}
        />
      </td>
      <td className="n">
        <input
          aria-label="Actual"
          type="number"
          min="0"
          step="0.01"
          value={values.actual}
          style={{ maxWidth: 130, textAlign: "right" }}
          onChange={(event) => setValues({ ...values, actual: event.target.value })}
          onBlur={() => save(values)}
        />
      </td>
      <td
        className="n"
        title="Committed purchase orders are tracked at project level."
      >
        —
      </td>
      <td className="n">{fmt(forecast)}</td>
      <td className={variance < 0 ? "n warn" : "n"}>{fmt(variance)}</td>
      <td className={variance < 0 ? "n warn" : "n"}>{fmtPercent(variancePct)}</td>
      <td style={{ minWidth: 130 }}>
        <div className="prog">
          <div className="prog-track">
            <div
              className={`prog-fill${over ? " over" : ""}`}
              style={{ width: `${Math.min(Math.max(spentPct, 0), 100)}%` }}
            />
          </div>
          <span className={`prog-value${over ? " over" : ""}`}>{fmtPercent(spentPct)}</span>
        </div>
      </td>
      <td>
        {canDelete ? (
          <ConfirmButton
            action={deleteCostLineAction}
            fields={{ projectId, lineId: line.id }}
            label="Del"
            confirm="Delete this cost line?"
          />
        ) : null}
      </td>
    </tr>
  );
}
