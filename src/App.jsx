import { useEffect, useMemo, useState } from 'react'

const API = 'https://api.freeapi.app/api/v1/public/youtube/videos'

/** Each list entry may wrap the video in `items` (YouTube API shape). */
function normalizeVideos(raw) {
  if (!Array.isArray(raw)) return []
  return raw
    .map((entry) => entry?.items ?? entry)
    .filter((v) => v?.id && v?.snippet)
}

function formatDuration(iso) {
  if (!iso || typeof iso !== 'string' || !iso.startsWith('PT')) return ''
  const h = /(\d+)H/.exec(iso)?.[1]
  const m = /(\d+)M/.exec(iso)?.[1]
  const s = /(\d+)S/.exec(iso)?.[1]
  const hh = h ? parseInt(h, 10) : 0
  const mm = m ? parseInt(m, 10) : 0
  const ss = s ? parseInt(s, 10) : 0
  if (hh > 0)
    return `${hh}:${String(mm).padStart(2, '0')}:${String(ss).padStart(2, '0')}`
  return `${mm}:${String(ss).padStart(2, '0')}`
}

function formatViewCount(raw) {
  const n = typeof raw === 'string' ? parseInt(raw, 10) : raw
  if (!Number.isFinite(n)) return ''
  if (n >= 1_000_000) return `${(n / 1_000_000).toFixed(1)}M views`
  if (n >= 1_000) return `${(n / 1_000).toFixed(1)}K views`
  return `${n} views`
}

function formatPublished(iso) {
  if (!iso) return ''
  const d = new Date(iso)
  if (Number.isNaN(d.getTime())) return ''
  return d.toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  })
}

function thumbUrl(snippet) {
  const t = snippet?.thumbnails
  return (
    t?.maxres?.url ??
    t?.standard?.url ??
    t?.high?.url ??
    t?.medium?.url ??
    t?.default?.url ??
    ''
  )
}

function VideoCard({ video }) {
  const id = video.id
  const sn = video.snippet
  const cd = video.contentDetails
  const st = video.statistics
  const title = sn?.localized?.title ?? sn?.title ?? 'Untitled'
  const channel = sn?.channelTitle ?? ''
  const href = `https://www.youtube.com/watch?v=${id}`
  const duration = formatDuration(cd?.duration)
  const views = formatViewCount(st?.viewCount)
  const published = formatPublished(sn?.publishedAt)

  return (
    <li>
      <a
        href={href}
        target="_blank"
        rel="noreferrer"
        className="group block overflow-hidden rounded-xl bg-white shadow-sm ring-1 ring-neutral-200/80 transition hover:shadow-lg hover:ring-neutral-300"
      >
        <div className="relative aspect-video w-full bg-neutral-900/5">
          <img
            src={thumbUrl(sn)}
            alt={title ? `Thumbnail: ${title}` : ''}
            className="size-full object-cover transition duration-200 group-hover:scale-[1.02]"
            loading="lazy"
          />
          {duration && (
            <span className="absolute bottom-2 right-2 rounded bg-black/85 px-1.5 py-0.5 font-mono text-[11px] font-semibold text-white">
              {duration}
            </span>
          )}
        </div>
        <div className="flex gap-3 p-3">
          <div
            className="flex size-9 shrink-0 items-center justify-center rounded-full bg-red-600 text-xs font-bold text-white"
            aria-hidden
          >
            ▶
          </div>
          <div className="min-w-0 flex-1">
            <h2 className="line-clamp-2 text-sm font-semibold leading-snug text-neutral-900 group-hover:text-red-700">
              {title}
            </h2>
            <p className="mt-1 truncate text-xs text-neutral-600">{channel}</p>
            <p className="mt-0.5 text-xs text-neutral-500">
              {[views, published].filter(Boolean).join(' · ')}
            </p>
          </div>
        </div>
      </a>
    </li>
  )
}

export default function App() {
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState(null)
  const [data, setData] = useState(null)

  useEffect(() => {
    let cancelled = false

    ;(async () => {
      setLoading(true)
      setError(null)
      try {
        const res = await fetch(`${API}?page=${page}`)
        if (!res.ok) throw new Error('Could not load videos.')
        const body = await res.json()
        if (cancelled) return
        if (body.statusCode !== 200 || !body.data) {
          throw new Error('Unexpected response from server.')
        }
        setData(body.data)
      } catch (e) {
        if (!cancelled)
          setError(e.message ?? 'Something went wrong.')
      } finally {
        if (!cancelled) setLoading(false)
      }
    })()

    return () => {
      cancelled = true
    }
  }, [page])

  const videos = useMemo(() => normalizeVideos(data?.data), [data])
  const totalPages = data?.totalPages ?? 1

  return (
    <div className="min-h-screen bg-neutral-100 text-neutral-900">
      <header className="sticky top-0 z-10 border-b border-red-900/20 bg-neutral-950 px-4 py-3 shadow-md">
        <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-3">
          <div className="flex items-center gap-2">
            <span
              className="flex size-8 items-center justify-center rounded-lg bg-red-600 text-xs font-black text-white"
              aria-hidden
            >
              ▶
            </span>
            <div>
              <h1 className="text-base font-bold tracking-tight text-white">
                Videos
              </h1>
              <p className="text-[11px] text-neutral-400">
                <a
                  href={API}
                  className="hover:text-white hover:underline"
                  target="_blank"
                  rel="noreferrer"
                >
                  FreeAPI YouTube sample
                </a>
              </p>
            </div>
          </div>
          {data && (
            <p className="ml-auto text-xs text-neutral-400">
              Page {data.page} of {totalPages} · {data.totalItems} videos
            </p>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-7xl px-4 py-6">
        {loading && (
          <p className="text-sm text-neutral-600">Loading videos…</p>
        )}
        {error && (
          <p className="text-sm text-red-600" role="alert">
            {error}
          </p>
        )}

        {!loading && !error && (
          <>
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {videos.map((v) => (
                <VideoCard key={v.id} video={v} />
              ))}
            </ul>

            <nav
              className="mt-10 flex items-center justify-center gap-3 text-sm"
              aria-label="Pages"
            >
              <button
                type="button"
                disabled={!data?.previousPage}
                onClick={() => setPage((n) => Math.max(1, n - 1))}
                className="rounded-full border border-neutral-300 bg-white px-5 py-2 font-medium shadow-sm transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Previous
              </button>
              <span className="tabular-nums text-neutral-600">
                {page} / {totalPages}
              </span>
              <button
                type="button"
                disabled={!data?.nextPage}
                onClick={() => setPage((n) => n + 1)}
                className="rounded-full border border-neutral-300 bg-white px-5 py-2 font-medium shadow-sm transition hover:bg-neutral-50 disabled:cursor-not-allowed disabled:opacity-40"
              >
                Next
              </button>
            </nav>
          </>
        )}
      </main>
    </div>
  )
}
