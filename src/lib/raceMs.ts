/** Reject if `promise` has not settled within `ms`. Clears timer on settle. */
export function raceMs<T>(
  promise: Promise<T>,
  ms: number,
  label = "timed out",
): Promise<T> {
  return new Promise<T>((resolve, reject) => {
    const t = window.setTimeout(() => {
      reject(new Error(label));
    }, ms);
    promise.then(
      (v) => {
        window.clearTimeout(t);
        resolve(v);
      },
      (err) => {
        window.clearTimeout(t);
        reject(err);
      },
    );
  });
}
