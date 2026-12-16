export type DiscountType = "Regular" | "Senior Citizen" | "PWD";

export interface TaxableLine {
  lineGross: number;
  isVatable: boolean;
}

export interface TaxBreakdown {
  grossTotal: number;
  vatableSales: number;
  vatAmount: number;
  vatExemptSales: number;
  discountAmount: number;
  totalAmount: number;
}

function round2(n: number): number {
  return Math.round((n + Number.EPSILON) * 100) / 100;
}

/**
 * Philippine Pharmacy VAT (12%) and Senior Citizen / PWD (VAT-exempt + 20% discount) calculation.
 */
export function computePhTaxBreakdown(
  lines: TaxableLine[],
  discountType: DiscountType,
  vatRate = 0.12,
  scPwdDiscountRate = 0.2
): TaxBreakdown {
  const isScOrPwd = discountType !== "Regular";
  const vatDivisor = 1 + vatRate;

  let grossTotal = 0;
  let vatableSales = 0;
  let vatAmount = 0;
  let vatExemptSales = 0;
  let discountAmount = 0;

  for (const line of lines) {
    grossTotal += line.lineGross;

    if (isScOrPwd) {
      const vatFreeBase = line.isVatable
        ? line.lineGross / vatDivisor
        : line.lineGross;
      vatExemptSales += vatFreeBase;
      discountAmount += vatFreeBase * scPwdDiscountRate;
    } else if (line.isVatable) {
      const base = line.lineGross / vatDivisor;
      vatableSales += base;
      vatAmount += line.lineGross - base;
    } else {
      vatExemptSales += line.lineGross;
    }
  }

  const totalAmount = isScOrPwd ? vatExemptSales - discountAmount : grossTotal;

  return {
    grossTotal: round2(grossTotal),
    vatableSales: round2(vatableSales),
    vatAmount: round2(vatAmount),
    vatExemptSales: round2(vatExemptSales),
    discountAmount: round2(discountAmount),
    totalAmount: round2(totalAmount),
  };
}
