import { listListings } from "../lib/app";
import { agentLabel, formatPrice, statusLabel } from "../lib/listing-rules";
import { pageSession } from "../lib/page-guard";

export default async function ListingsPage({ searchParams }: { searchParams: Promise<{ q?: string | string[] }> }) {
  const token = await pageSession();
  if (!token) return null;
  const { q } = await searchParams;
  const search = typeof q === "string" ? q : "";
  const listings = listListings(token, search);
  return (
    <>
      <h1>Listings</h1>
      <p>
        <a href="/listings/new">Add a listing</a>
      </p>
      <form method="get" action="/">
        <label>
          Search by address <input type="search" name="q" defaultValue={search} />
        </label>{" "}
        <button type="submit">Search</button>
      </form>
      {listings.length === 0 ? (
        <p>No listings match that address.</p>
      ) : (
        <table cellPadding={6} style={{ borderCollapse: "collapse", width: "100%", textAlign: "left" }}>
          <thead>
            <tr>
              <th>Address</th>
              <th>Price</th>
              <th>Beds</th>
              <th>Baths</th>
              <th>Status</th>
              <th>Listing agent</th>
            </tr>
          </thead>
          <tbody>
            {listings.map((l) => (
              <tr key={l.id}>
                <td>
                  <a href={`/listings/${l.id}`}>{l.address}</a>
                </td>
                <td>{formatPrice(l.price)}</td>
                <td>{l.beds}</td>
                <td>{l.baths}</td>
                <td>{statusLabel(l.status)}</td>
                <td>{agentLabel(l.agent)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </>
  );
}
