import { divide, type Result } from "./division.js";
import { draw } from "./render.js";

function $(id: string): HTMLElement {
  return document.getElementById(id)!;
}

function input(id: string): HTMLInputElement {
  return $(id) as HTMLInputElement;
}

const themeToggle = $("theme-toggle");
let darkTheme = window.matchMedia("(prefers-color-scheme: dark)").matches;
try {
  const savedTheme = localStorage.getItem("theme");
  if (savedTheme === "light" || savedTheme === "dark") {
    darkTheme = savedTheme === "dark";
  }
} catch {
  // La aplicación sigue funcionando si el almacenamiento no está disponible.
}

function applyTheme() {
  document.documentElement.dataset.theme = darkTheme ? "dark" : "light";
  themeToggle.title = `Cambiar al tema ${darkTheme ? "claro" : "oscuro"}`;
  themeToggle.setAttribute("aria-pressed", String(darkTheme));
}

themeToggle.addEventListener("click", () => {
  darkTheme = !darkTheme;
  applyTheme();
  try {
    localStorage.setItem("theme", darkTheme ? "dark" : "light");
  } catch {
    // El tema seguirá activo durante esta visita.
  }
});
applyTheme();

let result: Result | null = null;
let subtract = true;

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
  if (result) draw(result, subtract);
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
  if (result) draw(result, subtract);
});
$("without").addEventListener("click", () => {
  subtract = false;
  if (result) draw(result, subtract);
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
