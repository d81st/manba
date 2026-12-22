import "server-only";
import { arabicQuotes } from "@/shared/content/quote-match";
import { db } from "@/shared/db";

// The Russian of the Arabic quotations of these texts, each looked up under
// the addresses its text refers to: the same short words may be translated
// differently elsewhere.
export async function getQuoteTranslations(items: { text: string; addresses: string[] }[]): Promise<Record<string, string>[]> {
  const rows = items.flatMap((item, i) => arabicQuotes(item.text).map((quote) => ({ i, quote, addrs: item.addresses })));
  const out: Record<string, string>[] = items.map(() => ({}));
  if (!rows.length) return out;
  const found = await db().query<{ i: number; quote: string; content: string }>(
    `SELECT DISTINCT ON (q.i, q.quote) q.i, q.quote, t.content
     FROM jsonb_to_recordset($1::jsonb) AS q(i int, quote text, addrs text[])
     CROSS JOIN LATERAL unnest(q.addrs) WITH ORDINALITY AS u(ad, k)
     JOIN quote_translations t ON t.quote = q.quote AND t.address <@ u.ad::extensions.ltree
     ORDER BY q.i, q.quote, u.k, t.address`,
    [JSON.stringify(rows)],
  );
  for (const row of found.rows) out[row.i][row.quote] = row.content;
  return out;
}
