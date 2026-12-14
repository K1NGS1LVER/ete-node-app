// Pure, dependency-free logic so it can be unit tested without MongoDB or Express.
export const OPTIONS = ["cats", "dogs"];
export const VERSION = "1.0.1";

export function describeVersion() {
  return `cats-dogs-node ${VERSION}`;
}

export function validOption(option) {
  return OPTIONS.includes(String(option || "").toLowerCase());
}

// rows: [{ _id: "cats", count: 3 }, ...] from a Mongo $group aggregation.
export function tally(rows) {
  const out = { cats: 0, dogs: 0, total: 0 };
  for (const row of rows || []) {
    if (row && out[row._id] !== undefined) out[row._id] = Number(row.count) || 0;
  }
  out.total = out.cats + out.dogs;
  return out;
}
