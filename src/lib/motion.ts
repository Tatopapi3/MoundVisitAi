/**
 * Motion detection helpers.
 *
 * Everything runs in the browser on a tiny grayscale copy of the video (about 64 px wide).
 * The "motion score" is the percentage of pixels that changed noticeably between two
 * frames. Counting changed pixels, instead of averaging the difference, ignores sensor
 * noise and slow lighting changes, so a swing or a pitch stands out from a still camera.
 */

const SAMPLE_WIDTH = 64
const PIXEL_DELTA = 24 // gray levels (0-255) a pixel must change to count as "moved"

/** Live camera: percent of the frame that must move to count as "someone is moving". */
export const LIVE_START_THRESHOLD = 1
/** Live camera: below this percent the frame counts as still. */
export const LIVE_STILL_THRESHOLD = 0.35
/** A clip whose busiest moment is below this percent has no real motion to find. */
const MIN_CLIP_MOTION = 0.4

interface Sampler {
  ctx: CanvasRenderingContext2D
  width: number
  height: number
}

function makeSampler(video: HTMLVideoElement): Sampler | null {
  const vw = video.videoWidth
  const vh = video.videoHeight
  if (!vw || !vh) return null
  const canvas = document.createElement('canvas')
  canvas.width = SAMPLE_WIDTH
  canvas.height = Math.max(8, Math.round((SAMPLE_WIDTH * vh) / vw))
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  if (!ctx) return null
  return { ctx, width: canvas.width, height: canvas.height }
}

function grabGray(video: HTMLVideoElement, s: Sampler): Uint8Array {
  s.ctx.drawImage(video, 0, 0, s.width, s.height)
  const { data } = s.ctx.getImageData(0, 0, s.width, s.height)
  const gray = new Uint8Array(s.width * s.height)
  for (let i = 0, p = 0; i < gray.length; i++, p += 4) {
    gray[i] = (data[p] * 77 + data[p + 1] * 150 + data[p + 2] * 29) >> 8
  }
  return gray
}

function changedPercent(a: Uint8Array, b: Uint8Array): number {
  let changed = 0
  for (let i = 0; i < a.length; i++) {
    if (Math.abs(a[i] - b[i]) > PIXEL_DELTA) changed++
  }
  return (changed / a.length) * 100
}

/* ───────────────────────── Live camera ───────────────────────── */

/**
 * Watches a playing <video> (the live camera preview) about 15 times a second and
 * reports how much of the frame is moving. Returns a function that stops it.
 */
export function watchLiveMotion(video: HTMLVideoElement, onScore: (percentMoving: number) => void): () => void {
  let sampler: Sampler | null = null
  let prev: Uint8Array | null = null
  const id = setInterval(() => {
    if (video.readyState < 2) return
    sampler = sampler ?? makeSampler(video)
    if (!sampler) return
    const cur = grabGray(video, sampler)
    if (prev) onScore(changedPercent(prev, cur))
    prev = cur
  }, 66)
  return () => clearInterval(id)
}

/* ───────────────────────── Recorded / uploaded clip ───────────────────────── */

/** Resolves on the next 'seeked' (or after a timeout so a stuck seek can't hang the page). */
export function seekTo(video: HTMLVideoElement, t: number): Promise<void> {
  return new Promise(resolve => {
    const timer = setTimeout(done, 4000)
    function done() {
      clearTimeout(timer)
      video.removeEventListener('seeked', done)
      resolve()
    }
    video.addEventListener('seeked', done)
    video.currentTime = t
  })
}

/**
 * A clip made by MediaRecorder reports a duration of Infinity until the browser has
 * read to the end. Seeking far past the end forces it to work the real length out.
 */
export async function ensureDuration(video: HTMLVideoElement): Promise<number> {
  if (Number.isFinite(video.duration) && video.duration > 0) return video.duration
  await new Promise<void>(resolve => {
    const timer = setTimeout(done, 3000)
    function done() {
      clearTimeout(timer)
      video.removeEventListener('durationchange', check)
      video.removeEventListener('timeupdate', check)
      resolve()
    }
    function check() {
      if (Number.isFinite(video.duration)) done()
    }
    video.addEventListener('durationchange', check)
    video.addEventListener('timeupdate', check)
    video.currentTime = 1e101
  })
  const d = Number.isFinite(video.duration) ? video.duration : 0
  await seekTo(video, 0)
  return d
}

export interface MotionProfile {
  times: number[]
  /** scores[i] is the percent of pixels that moved between times[i-1] and times[i] (scores[0] is 0). */
  scores: number[]
}

/** Scans the whole clip at low resolution and records how much moves at each moment. */
export async function scanClipMotion(video: HTMLVideoElement, duration: number): Promise<MotionProfile | null> {
  const sampler = makeSampler(video)
  if (!sampler || duration <= 0) return null

  // About 12 looks per second of video, between 24 and 80 in total.
  const n = Math.max(24, Math.min(80, Math.round(duration * 12)))
  const times: number[] = []
  const scores: number[] = []
  let prev: Uint8Array | null = null
  for (let i = 0; i < n; i++) {
    const t = (duration * 0.99 * i) / (n - 1)
    await seekTo(video, t)
    const cur = grabGray(video, sampler)
    times.push(t)
    scores.push(prev ? changedPercent(prev, cur) : 0)
    prev = cur
  }
  return { times, scores }
}

/**
 * Picks `count` timestamps around the busiest burst of movement in the clip, which is the
 * swing or the pitch. It finds the single busiest moment (contact or release), grows the
 * window outward while the frame is still clearly moving, keeps the window between 0.8 and
 * 2.4 seconds, and spaces the frames evenly across it with one frame on the busiest moment.
 * Returns null when the clip has no clear motion, so the caller can fall back.
 */
export function pickMotionTimestamps(profile: MotionProfile, count: number): number[] | null {
  const { times, scores } = profile
  const n = scores.length
  if (n < count + 2 || Math.max(...scores) < MIN_CLIP_MOTION) return null

  const duration = times[n - 1]
  const step = duration / (n - 1)

  // Smooth lightly so one noisy sample doesn't win.
  const smooth = scores.map((_, i) => {
    const a = scores[Math.max(0, i - 1)]
    const b = scores[i]
    const c = scores[Math.min(n - 1, i + 1)]
    return (a + 2 * b + c) / 4
  })

  // The busiest moment: the sample whose neighborhood (about half a second) has the most movement.
  const half = Math.max(1, Math.round(0.25 / step))
  let peak = 0
  let peakSum = -1
  for (let i = 0; i < n; i++) {
    let sum = 0
    for (let j = Math.max(0, i - half); j <= Math.min(n - 1, i + half); j++) sum += smooth[j]
    if (sum > peakSum) { peakSum = sum; peak = i }
  }

  // Grow outward while the frame is still clearly moving (a one-sample gap is allowed).
  const floor = smooth[peak] * 0.25
  let lo = peak
  let hi = peak
  // The walk stops after two quiet samples in a row; step back over them so the window
  // ends on the last moving sample instead of padding it with stillness.
  let gap = 0
  for (; lo > 0 && gap < 2;) { lo--; gap = smooth[lo] >= floor ? 0 : gap + 1 }
  lo = Math.min(peak, lo + gap)
  gap = 0
  for (; hi < n - 1 && gap < 2;) { hi++; gap = smooth[hi] >= floor ? 0 : gap + 1 }
  hi = Math.max(peak, hi - gap)

  let t0 = times[lo]
  let t1 = times[hi]
  const MIN_W = Math.min(0.8, duration)
  const MAX_W = 2.4
  if (t1 - t0 < MIN_W) {
    const mid = (t0 + t1) / 2
    t0 = mid - MIN_W / 2
    t1 = mid + MIN_W / 2
  } else if (t1 - t0 > MAX_W) {
    // Too long to be one swing or pitch: keep MAX_W around the peak, leaning toward the lead-up.
    t0 = times[peak] - MAX_W * 0.6
    t1 = times[peak] + MAX_W * 0.4
  }
  // Keep the window inside the clip without changing its length.
  const width = t1 - t0
  t0 = Math.max(0, Math.min(t0, duration - width))
  t1 = Math.min(duration, t0 + width)

  const picks = Array.from({ length: count }, (_, i) => t0 + ((t1 - t0) * i) / (count - 1))
  let nearest = 0
  for (let i = 1; i < count; i++) {
    if (Math.abs(picks[i] - times[peak]) < Math.abs(picks[nearest] - times[peak])) nearest = i
  }
  picks[nearest] = Math.min(duration, times[peak])
  return picks.sort((a, b) => a - b)
}
