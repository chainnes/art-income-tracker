import { sql } from "./db";
import { manilaToday } from "./text";

const FALLBACK: Record<string, number> = {
  PHP: 1,
  USD: 58,
  EUR: 63,
  GBP: 74,
  AUD: 38,
  CAD: 42,
  JPY: 0.38,
  SGD: 43,
};

export async function phpRates(): Promise<Record<string, number>> {
  const cached = await sql<{ currency: string; php_per_unit: string; as_of: string }>(
    "select currency, php_per_unit, as_of from fx_rates",
  );
  const today = manilaToday();
  if (cached.length > 0 && cached.every((row) => String(row.as_of).slice(0, 10) === today)) {
    return Object.fromEntries(cached.map((row) => [row.currency, Number(row.php_per_unit)]));
  }
  try {
    const response = await fetch("https://api.frankfurter.app/latest?from=PHP", {
      signal: AbortSignal.timeout(10000),
      cache: "no-store",
    });
    if (!response.ok) throw new Error(`FX HTTP ${response.status}`);
    const payload = (await response.json()) as { date?: string; rates?: Record<string, number> };
    const rates: Record<string, number> = { PHP: 1 };
    for (const [currency, perPhp] of Object.entries(payload.rates ?? {})) {
      if (perPhp > 0) rates[currency] = 1 / perPhp;
    }
    const asOf = payload.date ?? today;
    for (const [currency, phpPerUnit] of Object.entries(rates)) {
      await sql(
        `insert into fx_rates (currency, php_per_unit, as_of, fetched_at)
         values ($1, $2, $3, now())
         on conflict (currency) do update set php_per_unit = excluded.php_per_unit, as_of = excluded.as_of, fetched_at = datetime('now')`,
        [currency, phpPerUnit, asOf],
      );
    }
    return rates;
  } catch {
    if (cached.length > 0) {
      return Object.fromEntries(cached.map((row) => [row.currency, Number(row.php_per_unit)]));
    }
    return FALLBACK;
  }
}
