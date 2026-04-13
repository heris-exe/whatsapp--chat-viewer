/**
 * Limits how many async operations run at once (e.g. JSZip entry.async('blob')).
 */
export function createConcurrencyLimiter(maxConcurrent: number) {
  let active = 0
  const queue: Array<() => void> = []

  const pump = () => {
    while (active < maxConcurrent && queue.length > 0) {
      const job = queue.shift()!
      active++
      job()
    }
  }

  return function limit<T>(fn: () => Promise<T>): Promise<T> {
    return new Promise((resolve, reject) => {
      queue.push(() => {
        void fn()
          .then((v) => {
            active--
            pump()
            resolve(v)
          })
          .catch((e) => {
            active--
            pump()
            reject(e)
          })
      })
      pump()
    })
  }
}
