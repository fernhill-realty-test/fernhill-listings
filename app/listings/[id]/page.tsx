import { notFound } from "next/navigation";
import { getListing } from "../../../lib/app";
import { agentLabel, formatPrice, statusLabel } from "../../../lib/listing-rules";
import { pageSession } from "../../../lib/page-guard";
import { saveNoteAction } from "../../actions";

export default async function ListingPage({
  params,
  searchParams,
}: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ saved?: string | string[] }>;
}) {
  const token = await pageSession();
  if (!token) return null;
  const listing = getListing(token, (await params).id);
  if (!listing) notFound();
  const { saved } = await searchParams;
  return (
    <>
      <p>
        <a href="/">All listings</a>
      </p>
      <h1>{listing.address}</h1>
      <dl>
        <dt>Price</dt>
        <dd>{formatPrice(listing.price)}</dd>
        <dt>Beds</dt>
        <dd>{listing.beds}</dd>
        <dt>Baths</dt>
        <dd>{listing.baths}</dd>
        <dt>Status</dt>
        <dd>{statusLabel(listing.status)}</dd>
        <dt>Listing agent</dt>
        <dd>{agentLabel(listing.agent)}</dd>
      </dl>
      <p>
        <a href={`/listings/${listing.id}/edit`}>Edit listing</a>
      </p>
      <form action={saveNoteAction.bind(null, listing.id)}>
        <label htmlFor="note">Notes</label>
        <p>Do not enter client or seller details.</p>
        <textarea id="note" name="note" rows={8} cols={70} key={listing.note} defaultValue={listing.note} />
        <p>
          <button type="submit">Save note</button> {saved ? <span role="status">Note saved.</span> : null}
        </p>
      </form>
    </>
  );
}
