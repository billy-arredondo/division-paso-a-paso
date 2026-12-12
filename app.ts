type Step = {
  partial: bigint;
  product: bigint;
  remainder: bigint;
  index: number;
  digit: number;
  start: number;
};

type Result = {
  dividend: string;
  divisor: string;
  quotient: string;
  remainder: bigint;
  steps: Step[];
  decimalStart: number;
  repeating: boolean;
  truncated: boolean;
};

function divide(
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

function $(id: string): HTMLElement {
  return document.getElementById(id)!;
}

function input(id: string): HTMLInputElement {
  return $(id) as HTMLInputElement;
}

let result: Result | null = null;
let subtract = true;

function draw() {
  if (!result) return;
  const r = result;
  const hasDecimals = r.dividend.length > r.decimalStart;
  const col = (index: number) =>
    index + 2 + (hasDecimals && index >= r.decimalStart ? 1 : 0);
  const leftCols = r.dividend.length + 1 + (hasDecimals ? 1 : 0);
  const board = $("board");
  board.replaceChildren();
  board.style.gridTemplateColumns = `repeat(${leftCols}, 1.65rem) minmax(5rem, max-content)`;

  function cell(text: string, column: number, row: number, cls = "", span = 1) {
    const el = document.createElement("span");
    el.textContent = text;
    el.className = `cell ${cls}`;
    el.style.gridColumn = `${column} / span ${span}`;
    el.style.gridRow = String(row);
    board.append(el);
  }

  function numberAt(value: bigint, end: number, row: number, cls = "") {
    const chars = value.toString();
    [...chars].forEach((ch, i) =>
      cell(ch, col(end - chars.length + 1 + i), row, cls),
    );
  }

  [...r.dividend].forEach((ch, i) =>
    cell(ch, col(i), 1, "operand" + (i >= r.decimalStart ? " added" : "")),
  );
  if (hasDecimals) cell(",", r.decimalStart + 2, 1, "operand");
  cell(r.divisor, leftCols + 1, 1, "divisor");
  cell(r.quotient + (r.truncated ? "…" : ""), leftCols + 1, 2, "quotient");
  let row = 2;
  r.steps.forEach((s, i) => {
    if (i > 0) {
      numberAt(s.partial, s.index, row++, "partial");
    }
    if (subtract) {
      const width = Math.max(
        s.partial.toString().length,
        s.product.toString().length,
      );
      const first = col(s.index - width + 1);
      numberAt(s.product, s.index, row, "product");
      cell("−", Math.max(1, first - 1), row, "minus");
      const rule = document.createElement("span");
      rule.className = "rule";
      rule.style.gridColumn = `${first} / ${col(s.index) + 1}`;
      rule.style.gridRow = String(row);
      board.append(rule);
      row++;
    }
    // In compact mode each next partial already contains the previous remainder.
    if (subtract || i === r.steps.length - 1)
      numberAt(
        s.remainder,
        s.index,
        row++,
        i === r.steps.length - 1 ? "last" : "remainder",
      );
  });

  $("quotient-value").textContent = r.quotient + (r.truncated ? "…" : "");
  $("remainder-value").textContent = r.remainder.toString();
  $("decimal-note").textContent = r.truncated
    ? r.repeating
      ? "El desarrollo decimal es periódico; se muestran las cifras seleccionadas."
      : "El desarrollo decimal continúa; se muestran las cifras seleccionadas."
    : hasDecimals
      ? "El desarrollo decimal es exacto."
      : "";

  const ol = $("steps");
  ol.replaceChildren();
  r.steps.forEach((s, i) => {
    const li = document.createElement("li");
    const intro =
      i === 0
        ? `Tomamos ${s.partial}.`
        : `Bajamos el ${r.dividend[s.index]} y obtenemos ${s.partial}.`;
    li.textContent = `${intro} ${s.partial} ÷ ${r.divisor}: escribimos ${s.digit} en el cociente. ${r.divisor} × ${s.digit} = ${s.product}; ${s.partial} − ${s.product} = ${s.remainder}.`;
    ol.append(li);
  });
  $("with").setAttribute("aria-pressed", String(subtract));
  $("without").setAttribute("aria-pressed", String(!subtract));
}

function calculate(event?: Event) {
  event?.preventDefault();
  const a = input("dividend").value.trim(),
    b = input("divisor").value.trim();
  const error = $("error");
  error.textContent = "";
  if (!/^\d{1,24}$/.test(a) || !/^\d{1,24}$/.test(b)) {
    error.textContent =
      "Introduce números enteros no negativos de hasta 24 cifras.";
    return;
  }
  if (BigInt(b) === 0n) {
    error.textContent = "No se puede dividir entre cero.";
    return;
  }
  result = divide(
    BigInt(a),
    BigInt(b),
    Number(($("precision") as HTMLSelectElement).value),
  );
  $("output").hidden = false;
  draw();
}

// Generación independiente: ningún operando comienza por cero.
function randomNumber(digits: number): string {
  if (!Number.isInteger(digits) || digits < 1 || digits > 24)
    throw new Error("Cantidad de cifras no válida.");
  let value = String(1 + Math.floor(Math.random() * 9));
  for (let i = 1; i < digits; i++) value += Math.floor(Math.random() * 10);
  return value;
}

for (const [id, initial] of [
  ["dividend-digits", 4],
  ["divisor-digits", 2],
] as const) {
  const select = $(id) as HTMLSelectElement;
  for (let n = 1; n <= 24; n++) {
    const option = document.createElement("option");
    option.value = String(n);
    option.textContent = n === 1 ? "1 cifra" : n + " cifras";
    select.append(option);
  }
  select.value = String(initial);
}

$("generate").addEventListener("click", () => {
  input("dividend").value = randomNumber(
    Number(($("dividend-digits") as HTMLSelectElement).value),
  );
  input("divisor").value = randomNumber(
    Number(($("divisor-digits") as HTMLSelectElement).value),
  );
  calculate();
});
$("form").addEventListener("submit", calculate);
$("with").addEventListener("click", () => {
  subtract = true;
  draw();
});
$("without").addEventListener("click", () => {
  subtract = false;
  draw();
});
$("reset").addEventListener("click", () => {
  result = null;
  $("output").hidden = true;
  $("error").textContent = "";
  input("dividend").value = "";
  input("divisor").value = "";
  input("dividend").focus();
});
$("precision").addEventListener("change", () => {
  if (result) calculate();
});

calculate();
