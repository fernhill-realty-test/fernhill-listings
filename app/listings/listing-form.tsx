"use client";

import { useActionState } from "react";
import { FIELDS, LISTING_AGENTS, STATUSES, agentLabel, statusLabel, type ListingInput } from "../../lib/listing-rules";
import type { ListingState } from "../actions";

const LABELS: Record<(typeof FIELDS)[number], string> = {
  address: "Address",
  price: "Price in whole dollars",
  beds: "Beds",
  baths: "Baths",
  status: "Status",
  agent: "Listing agent",
};

export function ListingForm({
  action,
  initial,
  submitLabel,
}: {
  action: (previous: ListingState, form: FormData) => Promise<ListingState>;
  initial: ListingInput;
  submitLabel: string;
}) {
  const [state, formAction, pending] = useActionState(action, {});
  const values = state.values ?? initial;
  const choices = {
    status: STATUSES.map((s) => [s, statusLabel(s)] as const),
    agent: LISTING_AGENTS.map((a) => [a, agentLabel(a)] as const),
  };
  return (
    <form action={formAction}>
      {state.error && <p role="alert">{state.error}</p>}
      {FIELDS.map((name) => (
        <p key={name}>
          <label>
            {LABELS[name]}
            <br />
            {name === "status" || name === "agent" ? (
              // The key makes the list show what was last chosen after a refusal.
              <select name={name} key={values[name]} defaultValue={values[name]}>
                {choices[name].map(([value, label]) => (
                  <option key={value} value={value}>
                    {label}
                  </option>
                ))}
              </select>
            ) : (
              <input name={name} size={name === "address" ? 50 : 12} defaultValue={values[name]} />
            )}
          </label>
        </p>
      ))}
      <button type="submit" disabled={pending}>
        {submitLabel}
      </button>
    </form>
  );
}
