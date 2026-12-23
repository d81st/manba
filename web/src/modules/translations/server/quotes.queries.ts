import "server-only";
import { arabicQuotes } from "@/shared/content/quote-match";
import { db } from "@/shared/db";
import type { Locale } from "@/shared/i18n";
import type { QuoteTranslation } from "../quote-pairs";

// A quotation this long says the same thing wherever it is quoted.
const LONG = 15;

// The Russian (or the English) of the Arabic quotations of these texts. Each is looked up under
// the addresses its text refers to: the same short words may be translated
// differently elsewhere. A long one is taken from any place.
export async function getQuoteTranslations(
  items: { text: string; addresses: string[] }[],
  language: Locale = "ru",
): Promise<Record<string, QuoteTranslation>[]> {
  const rows = items.flatMap((item, i) => arabicQuotes(item.text).map((quote) => ({ i, quote, addrs: item.addresses })));
  const out: Record<string, QuoteTranslation>[] = items.map(() => ({}));
  if (!rows.length) return out;
  const found = await db().query<QuoteTranslation & { i: number; quote: string }>(
    `SELECT DISTINCT ON (q.i, q.quote) q.i, q.quote, t.content AS text, v.translator AS by
     FROM jsonb_to_recordset($1::jsonb) AS q(i int, quote text, addrs text[])
     JOIN quote_translations t ON t.quote = q.quote AND t.language = $2
     LEFT JOIN LATERAL (
       SELECT u.k FROM unnest(q.addrs) WITH ORDINALITY AS u(ad, k) WHERE t.address <@ u.ad::extensions.ltree ORDER BY u.k LIMIT 1
     ) near ON true
     LEFT JOIN text_versions v ON v.id = t.version_id
     WHERE near.k IS NOT NULL OR length(q.quote) >= ${LONG}
     ORDER BY q.i, q.quote, near.k NULLS LAST, t.address`,
    [JSON.stringify(rows), language],
  );
  for (const { i, quote, ...translation } of found.rows) out[i][quote] = translation;
  return out;
}
