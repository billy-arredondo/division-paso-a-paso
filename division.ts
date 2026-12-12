export type Step = {
  partial: bigint;
  product: bigint;
  remainder: bigint;
  index: number;
  digit: number;
  start: number;
};

export type Result = {
  dividend: string;
  divisor: string;
  quotient: string;
  remainder: bigint;
  steps: Step[];
  decimalStart: number;
  repeating: boolean;
  truncated: boolean;
};

export function divide(
  dividend: bigint,
  divisor: bigint,
  decimalPlaces: number,
): Result {
  if (
    dividend < 0n ||
    divisor <= 0n ||
    !Number.isInteger(decimalPlaces) ||
    decimalPlaces < 0 ||
    decimalPlaces > 12
  )
    throw new Error("Valores no válidos.");
  const digits = dividend.toString();
  const steps: Step[] = [];
  let remainder = 0n,
    quotient = "",
    started = false,
    extra = "",
    repeating = false;
  const seen = new Set<string>();

  function consume(char: string, index: number, fractional: boolean) {
    const partial = remainder * 10n + BigInt(char);
    const digit = Number(partial / divisor);
    const product = BigInt(digit) * divisor;
    remainder = partial - product;
    if (!fractional && !started && digit === 0 && index < digits.length - 1)
      return;
    started = true;
    if (fractional) extra += digit;
    else quotient += digit;
    steps.push({
      partial,
      product,
      remainder,
      digit,
      index,
      start: index - partial.toString().length + 1,
    });
  }

  [...digits].forEach((char, index) => consume(char, index, false));
  const wholeRemainder = remainder;
  for (let i = 0; i < decimalPlaces && remainder !== 0n; i++) {
    const key = remainder.toString();
    if (seen.has(key)) repeating = true;
    seen.add(key);
    consume("0", digits.length + i, true);
  }
  if (extra && remainder !== 0n && seen.has(remainder.toString()))
    repeating = true;
  return {
    dividend: digits + "0".repeat(extra.length),
    divisor: divisor.toString(),
    quotient: quotient + (extra ? "," + extra : ""),
    remainder: wholeRemainder,
    steps,
    decimalStart: digits.length,
    repeating,
    truncated: extra.length > 0 && remainder !== 0n,
  };
}

