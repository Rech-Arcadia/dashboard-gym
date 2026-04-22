/**
 * Executes a Supabase query with automatic retry and timeout.
 * Uses AbortController so a timed-out request actually releases resources
 * instead of leaking a live fetch (which was causing queries to hang after
 * inactivity).
 *
 * @param {(signal: AbortSignal) => Promise} queryFn
 *   Function that receives an AbortSignal and returns the Supabase query.
 *   Pass the signal to `.abortSignal(signal)` on the query builder.
 * @param {Object} options
 * @param {number} options.maxRetries  - default 2
 * @param {number} options.timeoutMs   - default 12000
 * @param {number} options.backoffMs   - default 600
 */
export async function executeWithRetry(queryFn, options = {}) {
  const { maxRetries = 2, timeoutMs = 12000, backoffMs = 600 } = options

  let lastError
  let delayMs = backoffMs

  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    const controller = new AbortController()
    const timer = setTimeout(() => controller.abort(new Error('timeout')), timeoutMs)

    try {
      const result = await queryFn(controller.signal)
      clearTimeout(timer)
      return result
    } catch (err) {
      clearTimeout(timer)
      lastError = err

      const isAuth = err?.code === 'PGRST301' || err?.status === 401
      if (isAuth || attempt === maxRetries) throw err

      await new Promise((r) => setTimeout(r, delayMs))
      delayMs = Math.min(delayMs * 1.8, 4000)
    }
  }

  throw lastError
}
