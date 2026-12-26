import { notFound } from "next/navigation";
import { getListing } from "../../../../lib/app";
import { pageSession } from "../../../../lib/page-guard";
import { editListingAction } from "../../../actions";
import { ListingForm } from "../../listing-form";

export default async function EditListingPage({ params }: { params: Promise<{ id: string }> }) {
  const token = await pageSession();
  if (!token) return null;
  const listing = getListing(token, (await params).id);
  if (!listing) notFound();
  return (
    <>
      <p>
        <a href={`/listings/${listing.id}`}>Back to the listing</a>
      </p>
      <h1>Edit listing</h1>
      <ListingForm
        action={editListingAction.bind(null, listing.id)}
        initial={{
          address: listing.address,
          price: String(listing.price),
          beds: String(listing.beds),
          baths: String(listing.baths),
          status: listing.status,
          agent: listing.agent,
        }}
        submitLabel="Save listing"
      />
    </>
  );
}
