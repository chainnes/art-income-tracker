import type { Earning } from "./types";

export type MonthTotal = {
  month: string;
  totalPhp: number;
  count: number;
};

export function convertToPhp(amount: number, currency: string, phpPerUnit: Record<string, number>): { amountPhp: number; rate: number } {
  const code = currency.trim().toUpperCase();
  if (code === "PHP") return { amountPhp: roundMoney(amount), rate: 1 };
  const rate = phpPerUnit[code];
  if (!rate || !Number.isFinite(rate)) {
    throw new Error(`No PHP rate for ${code}`);
  }
  return { amountPhp: roundMoney(amount * rate), rate };
}

export function roundMoney(value: number): number {
  return Math.round(value * 100) / 100;
}

export function monthlyTotals(earnings: Earning[]): MonthTotal[] {
  const map = new Map<string, MonthTotal>();
  for (const earning of earnings) {
    const month = earning.earnedOn.slice(0, 7);
    const current = map.get(month) ?? { month, totalPhp: 0, count: 0 };
    current.totalPhp = roundMoney(current.totalPhp + earning.amountPhp);
    current.count += 1;
    map.set(month, current);
  }
  return [...map.values()].sort((a, b) => a.month.localeCompare(b.month));
}

export function monthTotalPhp(earnings: Earning[], month: string): number {
  return roundMoney(
    earnings.filter((earning) => earning.earnedOn.startsWith(month)).reduce((sum, earning) => sum + earning.amountPhp, 0),
  );
}

export function formatPhp(amount: number): string {
  return new Intl.NumberFormat("en-PH", { style: "currency", currency: "PHP" }).format(amount);
}
