"use client";

import { useActionState } from "react";
import { signInAction } from "../actions";

export function SignInForm() {
  const [state, formAction, pending] = useActionState(signInAction, {});
  return (
    <form action={formAction}>
      {state.error && <p role="alert">{state.error}</p>}
      <p>
        <label>
          Username
          <br />
          <input name="username" autoComplete="username" required />
        </label>
      </p>
      <p>
        <label>
          Password
          <br />
          <input type="password" name="password" autoComplete="current-password" required />
        </label>
      </p>
      <button type="submit" disabled={pending}>
        Sign in
      </button>
    </form>
  );
}
