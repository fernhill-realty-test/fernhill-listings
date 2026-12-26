import { pageSession } from "../../../lib/page-guard";
import { addListingAction } from "../../actions";
import { ListingForm } from "../listing-form";

const BLANK = { address: "", price: "", beds: "", baths: "", status: "active", agent: "managing-broker" };

export default async function NewListingPage() {
  if (!(await pageSession())) return null;
  return (
    <>
      <p>
        <a href="/">All listings</a>
      </p>
      <h1>Add a listing</h1>
      <ListingForm action={addListingAction} initial={BLANK} submitLabel="Add listing" />
    </>
  );
}
