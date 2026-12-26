import { listingsEnabled } from "../../lib/config";
import { SignInForm } from "./sign-in-form";

export default function SignInPage() {
  if (!listingsEnabled()) return null;
  return (
    <>
      <h1>Sign in</h1>
      <SignInForm />
    </>
  );
}
