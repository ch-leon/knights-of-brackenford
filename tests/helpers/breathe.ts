/**
 * Lets Vitest hear back from its main process between two long stretches of play.
 *
 * A soak plays whole seasons without returning to Node's event loop. Vitest reports progress from the
 * same thread and gives the answer 60 seconds: go longer than that and it fails the run with
 * `Timeout calling "onTaskUpdate"`, although every test passed. Await this between careers.
 */
export const breathe = (): Promise<void> => new Promise((resolve) => { setImmediate(resolve); });
