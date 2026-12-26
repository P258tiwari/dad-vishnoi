import "server-only";

// JSON parse errors quote the text they failed on, which can be patient data, so only their type is logged.
export function logError(context: string, error: unknown) {
  const detail = !(error instanceof Error) ? "Unknown error" : error.name === "SyntaxError" ? error.name : `${error.name}: ${error.message}`;
  console.error(`[Dentist At Door] ${context}: ${detail}`);
}
