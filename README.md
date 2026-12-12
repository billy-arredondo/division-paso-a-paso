# División paso a paso

Aplicación educativa en español para practicar la división larga. Necesitas pnpm y Node.js 22.18 o posterior dentro de la serie 22, o Node.js 24 o posterior. Node ejecuta directamente el servidor y el script de copia de HTML escritos en TypeScript.

```bash
pnpm install --frozen-lockfile
pnpm run build
pnpm start
```

Abre [http://127.0.0.1:3000](http://127.0.0.1:3000). Edita `app.ts` para cambiar la lógica e `index.html` para cambiar la página. `pnpm run build` genera `dist/app.js` y copia el HTML a `dist/index.html`. También puedes abrir ese HTML directamente en el navegador después de compilar.

Admite dividendos y divisores enteros no negativos de hasta 24 cifras (divisor distinto de cero), operaciones exactas con BigInt, desarrollo con y sin resta y hasta 12 cifras decimales en el cociente, sin redondeo. El resto mostrado corresponde a la división entera. No admite todavía operandos decimales ni negativos. Se puede publicar en cualquier hosting estático.

El selector de cifras permite generar dividendos y divisores aleatorios de 1 a 24 cifras, de forma independiente. Los números siguen siendo editables.
