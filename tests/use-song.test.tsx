import { act, cleanup, renderHook } from '@testing-library/react'
import { StrictMode } from 'react'
import { afterEach, beforeEach, expect, it, vi } from 'vitest'
import { useSong } from '../src/hooks/use-song'

const FIRST = 'https://example.com/a.m4a'
const SECOND = 'https://example.com/b.m4a'

class FakeAudio extends EventTarget {
  static instances: Array<FakeAudio> = []
  src = ''
  paused = true
  duration = 30
  currentTime = 0
  constructor() {
    super()
    FakeAudio.instances.push(this)
  }
  play() {
    this.paused = false
    this.dispatchEvent(new Event('playing'))
    return Promise.resolve()
  }
  pause() {
    this.paused = true
    this.dispatchEvent(new Event('pause'))
  }
  removeAttribute() {
    this.src = ''
  }
}

const renderSong = (url?: string) =>
  renderHook((props: { url?: string }) => useSong(props.url), {
    initialProps: { url },
    wrapper: StrictMode,
  })

const getAudio = () => {
  const audio = FakeAudio.instances.at(-1)
  if (!audio) throw new Error('No audio element')
  return audio
}

beforeEach(() => {
  FakeAudio.instances = []
  vi.stubGlobal('Audio', FakeAudio)
})
afterEach(() => {
  cleanup()
  vi.unstubAllGlobals()
})

it('plays each new song on the same audio element, and stops at the end', () => {
  const { result, rerender, unmount } = renderSong(FIRST)
  const audio = getAudio()
  expect(audio.src).toBe(FIRST)
  expect(result.current.status).toBe('playing')

  rerender({ url: SECOND })
  expect(getAudio()).toBe(audio)
  expect(audio.src).toBe(SECOND)
  expect(audio.paused).toBe(false)

  unmount()
  expect(audio.paused).toBe(true)
})

it('pauses, plays again and reports the progress', () => {
  const { result } = renderSong(FIRST)
  const audio = getAudio()

  act(() => result.current.toggle())
  expect(result.current.status).toBe('paused')
  act(() => result.current.toggle())
  expect(result.current.status).toBe('playing')

  act(() => {
    audio.currentTime = 15
    audio.dispatchEvent(new Event('timeupdate'))
  })
  expect(result.current.progress).toBe(0.5)
})

it('waits for a tap when the browser blocks sound', async () => {
  const { result, rerender } = renderSong()
  expect(result.current.status).toBe('loading')
  vi.spyOn(FakeAudio.prototype, 'play').mockRejectedValueOnce(
    new DOMException('Tap first', 'NotAllowedError'),
  )
  await act(() => Promise.resolve(rerender({ url: FIRST })))
  expect(result.current.status).toBe('blocked')

  await act(() => Promise.resolve(result.current.toggle()))
  expect(result.current.status).toBe('playing')
})

it('reports a song that cannot load', () => {
  const { result } = renderSong(FIRST)
  act(() => {
    getAudio().dispatchEvent(new Event('error'))
  })
  expect(result.current.status).toBe('failed')
})
