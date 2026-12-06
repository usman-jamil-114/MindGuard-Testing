/**
 * The database is reached over the internet, so a connection can fail for a moment
 * (laptop waking from sleep, Wi-Fi change, DNS not ready). Reads are safe to repeat;
 * writes are never retried, because the first attempt may already have been saved.
 */
const READ_OPERATIONS = new Set([
  "findUnique",
  "findUniqueOrThrow",
  "findFirst",
  "findFirstOrThrow",
  "findMany",
  "count",
  "aggregate",
  "groupBy",
]);

// P1001: server unreachable. P1017: server closed the connection.
const CONNECTION_CODES = new Set(["P1001", "P1017"]);

const RETRY_DELAYS_MS = [500, 1500, 3000];

function isConnectionError(error: unknown): boolean {
  if (!(error instanceof Error)) return false;
  const { code } = error as { code?: string };
  return (code !== undefined && CONNECTION_CODES.has(code)) || /connection terminated/i.test(error.message);
}

export async function retryRead<T>(operation: string, run: () => PromiseLike<T>): Promise<T> {
  for (let attempt = 0; ; attempt++) {
    try {
      return await run();
    } catch (error) {
      const delay = RETRY_DELAYS_MS[attempt];
      if (delay === undefined || !READ_OPERATIONS.has(operation) || !isConnectionError(error)) throw error;
      await new Promise((resolve) => setTimeout(resolve, delay));
    }
  }
}
