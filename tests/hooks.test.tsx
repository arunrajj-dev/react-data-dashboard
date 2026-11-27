import { act, renderHook } from '@testing-library/react'
import { afterEach, expect, it, vi } from 'vitest'
import { useDebounce, useBookingFilters } from '../src/hooks'
afterEach(() => {
  vi.useRealTimers()
  history.replaceState(null, '', '/')
})
it('delays updates, clears replaced timers and cleans up on unmount', () => {
  vi.useFakeTimers()
  const { result, rerender, unmount } = renderHook(
    ({ value }) => useDebounce(value, 350),
    { initialProps: { value: '' } },
  )
  rerender({ value: 'A' })
  act(() => vi.advanceTimersByTime(349))
  expect(result.current).toBe('')
  rerender({ value: 'Ax' })
  act(() => vi.advanceTimersByTime(350))
  expect(result.current).toBe('Ax')
  rerender({ value: '' })
  unmount()
  expect(vi.getTimerCount()).toBe(0)
})
it('resets page on filter changes and reads browser navigation changes', () => {
  history.replaceState(null, '', '/?page=4')
  const { result } = renderHook(useBookingFilters)
  act(() => result.current.change({ status: 'confirmed' }))
  expect(location.search).toBe('?status=confirmed')
  expect(result.current.params.page).toBe(1)
  act(() => {
    history.replaceState(null, '', '/?page=4')
    window.dispatchEvent(new PopStateEvent('popstate'))
  })
  expect(result.current.params.page).toBe(4)
})
