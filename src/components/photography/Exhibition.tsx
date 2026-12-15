'use client'

import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { prints, details } from './prints'
import type { mountRoom } from './room'
import './exhibition.css'

const savedKey = 'still-hours:found:collection-1'
const hidden = prints.filter((p) => p.detail)
const icons = {
  room: 'M3 6.5 12 2l9 4.5v11L12 22l-9-4.5z M3 6.5 12 11l9-4.5M12 11v11',
  index: 'M3 3h7v7H3z M14 3h7v7h-7z M3 14h7v7H3z M14 14h7v7h-7z',
  full: 'M3 9V3h6 M15 3h6v6 M21 15v6h-6 M9 21H3v-6',
  shrink: 'M9 3v6H3 M15 3v6h6 M15 21v-6h6 M9 21v-6H3',
  left: 'M20 12H4m7-7-7 7 7 7',
  right: 'M4 12h16m-7-7 7 7-7 7',
  close: 'M5 5l14 14M5 19 19 5',
  help: 'M21.5 12a9.5 9.5 0 1 1-19 0 9.5 9.5 0 1 1 19 0M9.2 9a2.8 2.8 0 0 1 5.6 0c0 2-2.8 2.5-2.8 4.6M12 16.7v.2',
  reset: 'M3 10a9 9 0 1 1 1.2 7M3 4v6h6',
  zoom: 'M17 10a7 7 0 1 1-14 0 7 7 0 1 1 14 0 M15 15l6 6M10 7v6M7 10h6',
}
function Icon({ name }: { name: keyof typeof icons }) {
  return (
    <svg
      aria-hidden="true"
      width="20"
      height="20"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.55"
      strokeLinecap="round"
      strokeLinejoin="round"
      viewBox="0 0 24 24"
    >
      <path d={icons[name]} />
    </svg>
  )
}

export default function Exhibition() {
  const [index, setIndex] = useState(false)
  const [failed, setFailed] = useState(false)
  const [ready, setReady] = useState(false)
  const [active, setActive] = useState<number | null>(null)
  const [modal, setModal] = useState<'print' | 'help' | 'clues' | null>(null)
  const [found, setFound] = useState<string[]>([])
  const [area, setArea] = useState<number | null>(null)
  const visible = prints.filter((p) => failed || !p.detail || found.includes(p.id))
  const inspected = area === null ? null : prints[area].detail
  const label = found.length === hidden.length ? 'All hidden prints found' : 'Hidden prints'
  function select(i: number | null) {
    setActive(i)
    if (i === null || !prints[i].detail) return
    const id = prints[i].id
    setFound((old) => (old.includes(id) ? old : [...old, id]))
  }
  useEffect(() => {
    try {
      const ids = JSON.parse(localStorage.getItem(savedKey) || '[]')
      if (Array.isArray(ids)) setFound(hidden.filter((p) => ids.includes(p.id)).map((p) => p.id))
    } catch {}
  }, [])
  useEffect(() => {
    if (found.length)
      try {
        localStorage.setItem(savedKey, JSON.stringify(found))
      } catch {}
  }, [found])
  function reset() {
    setFound([])
    try {
      localStorage.removeItem(savedKey)
    } catch {}
    choose(null)
    close()
  }
  const [full, setFull] = useState(false)
  const [zoom, setZoom] = useState(false)
  const host = useRef<HTMLDivElement>(null)
  const canvas = useRef<HTMLCanvasElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  const room = useRef<Awaited<ReturnType<typeof mountRoom>>>(null)
  const filmstrip = useRef<HTMLDivElement>(null)
  useEffect(() => {
    const strip = filmstrip.current
    if (!strip || active === null) return
    const selected = strip.querySelector<HTMLButtonElement>('button[aria-pressed="true"]')
    if (selected)
      strip.scrollLeft = selected.offsetLeft - (strip.clientWidth - selected.offsetWidth) / 2
  }, [active, index, full])
  const touch = useRef<[number, number] | null>(null)
  const photo = active === null ? null : prints[active]
  useEffect(() => {
    const update = () => setFull(document.fullscreenElement === host.current)
    document.addEventListener('fullscreenchange', update)
    let live = true
    function fallback() {
      if (live) {
        setIndex(true)
        setFailed(true)
      }
    }
    import('./room')
      .then(async ({ mountRoom }) => {
        if (!live) return
        const mounted = await mountRoom(
          canvas.current!,
          setArea,
          select,
          (i) => {
            setActive(i)
            setModal('print')
          },
          fallback,
          () => live,
        )
        if (!live) {
          mounted?.dispose()
          return
        }
        room.current = mounted
        setReady(true)
      })
      .catch(fallback)
    return () => {
      live = false
      room.current?.dispose()
      room.current = null
      document.removeEventListener('fullscreenchange', update)
    }
  }, [])
  useEffect(() => {
    if (modal) {
      room.current?.cancel()
      dialog.current?.showModal()
    } else dialog.current?.close()
  }, [modal])
  function choose(i: number | null) {
    setZoom(false)
    if (failed) setActive(i)
    else select(i)
    if (!index) room.current?.focus(i)
  }
  function next(step: number) {
    if (!ready && !failed) return
    const pos = visible.findIndex((p) => p.index === active)
    const nextIndex =
      pos < 0 ? (step > 0 ? 0 : visible.length - 1) : (pos + step + visible.length) % visible.length
    choose(visible[nextIndex].index)
  }
  // Fullscreen removes the room from the page flow and can shorten the document.
  const returnPosition = useRef<{ top: number; index: boolean } | null>(null)
  useLayoutEffect(() => {
    const previous = returnPosition.current
    if (full || !previous) return
    returnPosition.current = null
    if (previous.index === index) window.scrollTo({ top: previous.top, behavior: 'instant' })
    else host.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
  }, [full, index])
  async function toggleFullscreen() {
    if (!full) returnPosition.current = { top: window.scrollY, index }
    if (document.fullscreenElement) {
      await document.exitFullscreen()
    } else if (full) {
      setFull(false)
    } else if (document.fullscreenEnabled && host.current) {
      await host.current.requestFullscreen().catch(() => setFull(true))
    } else {
      // Some mobile browsers only support native fullscreen for video.
      setFull(true)
    }
  }
  function switchMode(toIndex: boolean) {
    if (toIndex === index) return
    if (!full) host.current?.scrollIntoView({ block: 'start', behavior: 'instant' })
    room.current?.cancel()
    setIndex(toIndex)
    if (!toIndex) room.current?.focus(active, true)
  }
  function close() {
    setModal(null)
    setZoom(false)
  }
  useEffect(() => {
    const keyboard = (e: KeyboardEvent) => {
      if (e.metaKey || e.ctrlKey || e.altKey || modal === 'help' || modal === 'clues') return
      if (e.key === 'Escape' && !modal && full) {
        if (!document.fullscreenElement) setFull(false)
        return
      }
      if (e.key === 'Escape' && !modal && !index) {
        choose(null)
        return
      }
      if (index && !modal) return
      if (e.key === 'ArrowLeft' || e.key === 'ArrowRight') {
        e.preventDefault()
        next(e.key === 'ArrowLeft' ? -1 : 1)
      }
      if (
        e.key === 'Enter' &&
        !modal &&
        photo &&
        !(e.target instanceof HTMLButtonElement) &&
        !(e.target instanceof HTMLAnchorElement)
      )
        setModal('print')
    }
    window.addEventListener('keydown', keyboard)
    return () => window.removeEventListener('keydown', keyboard)
  })
  function arrow(step: number) {
    const label = step === 1 ? 'Next photograph' : 'Previous photograph'
    return (
      <button className="sh-arrow" aria-label={label} title={label} onClick={() => next(step)}>
        <Icon name={step === 1 ? 'right' : 'left'} />
      </button>
    )
  }
  return (
    <div className="sh-gallery" data-full={full} data-index={index} ref={host}>
      <div className="sh-toolbar" role="group" aria-label="Exhibition views">
        {!failed && (
          <button aria-pressed={!index} onClick={() => switchMode(false)}>
            <Icon name="room" />
            Gallery
          </button>
        )}
        <button aria-pressed={index} onClick={() => switchMode(true)}>
          <Icon name="index" />
          Index
        </button>
        <button
          className="sh-fs"
          title={full ? 'Exit full screen' : 'Full screen'}
          aria-label={full ? 'Exit full screen' : 'Full screen'}
          onClick={toggleFullscreen}
        >
          <Icon name={full ? 'shrink' : 'full'} />
          <span>{full ? 'Exit full screen' : 'Full screen'}</span>
        </button>
      </div>
      <section className="sh-stage" aria-label="Still Hours">
        <canvas
          ref={canvas}
          hidden={index}
          aria-label="Gallery room. Drag to look around, click the floor to move, or use the arrow keys to visit each print."
        />
        {!index && !ready && (
          <div className="sh-arrival">
            <p className="sh-loading" role="status">
              Hanging the prints…
            </p>
          </div>
        )}
        {index && (
          <div className="sh-index">
            <h2>Still Hours</h2>
            <p>
              {failed || visible.length === prints.length
                ? prints.length + ' photographs'
                : visible.length +
                  ' photographs on view · ' +
                  (prints.length - visible.length) +
                  ' hidden in the room'}
            </p>
            {failed && <p>The 3D room is unavailable here. Select any photograph to view it.</p>}
            <div>
              {visible.map((p) => (
                <button
                  key={p.id}
                  onClick={() => {
                    choose(p.index)
                    setModal('print')
                  }}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img
                    loading="lazy"
                    decoding="async"
                    crossOrigin="anonymous"
                    src={p.small}
                    alt={p.alt}
                  />
                  <span>
                    {p.number} &nbsp; {p.title}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
        {!index && inspected && area !== null && (
          <button className="sh-view sh-inspect" onClick={() => choose(area)}>
            <Icon name="zoom" />
            Look closer
          </button>
        )}
        {!index && photo && (
          <button className="sh-view" onClick={() => setModal('print')}>
            <Icon name="zoom" />
            View print
          </button>
        )}
      </section>
      {!index && (
        <div className="sh-bottom">
          <div className="sh-caption" aria-live="polite">
            <h2>{photo?.title || (inspected ? details[inspected].name : 'Still Hours')}</h2>
            {photo ? (
              <span>
                {photo.detail
                  ? 'Hidden print · ' + found.length + ' of ' + hidden.length + ' found'
                  : photo.number + ' / ' + prints.length}
              </span>
            ) : (
              <button
                className="sh-found"
                aria-label={label + ', ' + found.length + ' of ' + hidden.length + '. Show hints'}
                onClick={() => setModal('clues')}
              >
                {label}
                <i aria-hidden="true">
                  {hidden.map((p) => (
                    <b key={p.id} data-found={found.includes(p.id)} />
                  ))}
                </i>
              </button>
            )}
          </div>
          <div className="sh-sequence">
            {arrow(-1)}
            <div className="sh-strip" ref={filmstrip}>
              {visible.map((p) => (
                <button
                  key={p.id}
                  aria-label={'Visit ' + p.title}
                  disabled={!ready}
                  title={p.title}
                  aria-pressed={p.index === active}
                  onClick={() => choose(p.index)}
                >
                  <span aria-hidden="true" style={p.thumbnail} />
                </button>
              ))}
            </div>
            {arrow(1)}
          </div>
          <div className="sh-tools">
            {photo || inspected ? (
              <button aria-label="Room view" onClick={() => choose(null)}>
                <Icon name="reset" />
                <span>Room view</span>
              </button>
            ) : (
              <span>Drag to look around</span>
            )}
            <button
              aria-label="How to explore"
              title="How to explore"
              onClick={() => setModal('help')}
            >
              <Icon name="help" />
            </button>
          </div>
        </div>
      )}
      <dialog
        ref={dialog}
        className={'sh-dialog ' + (modal !== 'print' ? 'sh-help' : '')}
        onCancel={close}
        aria-label={
          modal === 'clues'
            ? 'Hidden prints'
            : modal === 'help'
              ? 'How to explore'
              : 'Photograph viewer'
        }
      >
        <button className="sh-close" onClick={close} aria-label="Close">
          <Icon name="close" />
        </button>
        {modal === 'clues' ? (
          <article>
            <h2>Hidden prints</h2>
            <p>
              {found.length === hidden.length
                ? 'You found all three. Revisit them from the index or the filmstrip.'
                : 'Three photographs are tucked into the room. Choose a hint to walk over, then select the small print.'}
            </p>
            {hidden.map((p) => (
              <button
                key={p.id}
                className="sh-clue"
                disabled={!ready}
                onClick={() => {
                  close()
                  if (found.includes(p.id)) choose(p.index)
                  else room.current?.inspect(p.index)
                }}
              >
                <span>{found.includes(p.id) ? '✓  ' + p.title : details[p.detail!].clue}</span>
                <Icon name="right" />
              </button>
            ))}
            {found.length > 0 && (
              <button className="sh-reset" onClick={reset}>
                Hide the prints again
              </button>
            )}
          </article>
        ) : modal === 'help' ? (
          <article>
            <h2>How to explore</h2>
            <p>
              Drag to look around. On a phone, use full screen to look up or down. Tap the floor to
              walk there, or use W, A, S and D.
            </p>
            <p>
              Tap a frame or hanging print to approach it. Tap again to see the full photograph.
            </p>
            <p>
              Swipe the filmstrip or use the arrows to visit each print. Press Escape to step back.
            </p>
            <p>
              Explore the furniture to find three more photographs. Each discovery joins your index
              and filmstrip.
            </p>
            <button onClick={() => setModal('clues')}>
              Hidden prints · {found.length} of {hidden.length} found <Icon name="right" />
            </button>
            <button
              onClick={() => {
                close()
                choose(null)
              }}
            >
              <Icon name="reset" />
              Return to the entrance
            </button>
          </article>
        ) : (
          modal &&
          photo && (
            <>
              <div
                className={'sh-print' + (zoom ? ' sh-zoom' : '')}
                key={photo.id}
                onTouchStart={(e) => {
                  touch.current =
                    e.touches.length === 1 ? [e.touches[0].clientX, e.touches[0].clientY] : null
                }}
                onTouchEnd={(e) => {
                  if (!touch.current || zoom) return
                  const [x, y] = touch.current,
                    dx = e.changedTouches[0].clientX - x
                  if (Math.abs(dx) > Math.max(48, 1.4 * Math.abs(e.changedTouches[0].clientY - y)))
                    next(dx > 0 ? -1 : 1)
                  touch.current = null
                }}
              >
                <button
                  aria-label={zoom ? 'Fit photograph' : 'Zoom in'}
                  onClick={() => setZoom(!zoom)}
                >
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={photo.large} alt={photo.alt} />
                </button>
              </div>
              <div className="sh-controls">
                {arrow(-1)}
                <div aria-live="polite">
                  <h2>{photo.title}</h2>
                  <span>
                    {photo.number} / {prints.length}
                  </span>
                </div>
                {arrow(1)}
              </div>
            </>
          )
        )}
      </dialog>
    </div>
  )
}
