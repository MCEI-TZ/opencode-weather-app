/** Limpia la pantalla y mueve el cursor al inicio, solo en una terminal real. */
export function clearScreen(output: NodeJS.WritableStream = process.stdout): void {
  if ((output as { isTTY?: boolean }).isTTY !== true) return;
  output.write("\x1b[2J\x1b[H");
}
