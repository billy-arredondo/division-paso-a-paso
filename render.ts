import type { Result } from "./division.js";

function $(id: string): HTMLElement {
  return document.getElementById(id)!;
}

export function draw(r: Result, subtract: boolean) {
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

  function sideNumber(text: string, row: number, cls: string) {
    const el = document.createElement("span");
    el.className = `cell ${cls}`;
    el.style.gridColumn = String(leftCols + 1);
    el.style.gridRow = String(row);
    for (const character of text) {
      const digit = document.createElement("span");
      digit.textContent = character;
      el.append(digit);
    }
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
  sideNumber(r.divisor, 1, "divisor");
  sideNumber(r.quotient + (r.truncated ? "…" : ""), 2, "quotient");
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

