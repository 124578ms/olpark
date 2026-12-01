import { useEffect, useState, type ReactNode } from 'react'

type ScreenSnapshot = { screen: string; content: ReactNode }
type TransitionState = { screen: string; content: ReactNode; previous: ScreenSnapshot | null }

export function PageTransition({ screen, children }: { screen: string; children: ReactNode }) {
  const [state, setState] = useState<TransitionState>({ screen, content: children, previous: null })

  // 이전 화면의 DOM과 애니메이션 상태를 재생성 없이 퇴장할 때까지 유지한다.
  if (state.screen !== screen) {
    const reduced = typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches
    setState({ screen, content: children, previous: reduced ? null : { screen: state.screen, content: state.content } })
  } else if (state.content !== children) {
    setState({ ...state, content: children })
  }

  useEffect(() => {
    if (!state.previous) return
    const active = state.screen
    const timer = window.setTimeout(() => {
      setState((current) => current.screen === active ? { ...current, previous: null } : current)
    }, 500)
    return () => window.clearTimeout(timer)
  }, [state.screen, state.previous])

  const frames: ScreenSnapshot[] = state.previous
    ? [state.previous, { screen: state.screen, content: state.content }]
    : [{ screen: state.screen, content: state.content }]

  return (
    <div className="relative min-h-[100dvh] overflow-clip">
      {frames.map((frame) => {
        const leaving = frame.screen !== state.screen
        return (
          <div
            key={frame.screen}
            inert={leaving}
            aria-hidden={leaving}
            className={leaving ? 'page-transition-leave absolute left-0 top-0 w-full' : state.previous ? 'page-transition-enter w-full' : 'w-full'}
            onAnimationEnd={leaving ? (event) => {
              if (event.target === event.currentTarget) {
                setState((current) => current.previous?.screen === frame.screen ? { ...current, previous: null } : current)
              }
            } : undefined}
          >
            {frame.content}
          </div>
        )
      })}
    </div>
  )
}
