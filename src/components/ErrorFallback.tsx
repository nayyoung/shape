import { Frame } from './ui/Frame'

export function ErrorFallback({ message }: { message: string }) {
  return (
    <Frame marker="ERROR">
      <h1 className="upper" style={{ fontSize: 22, letterSpacing: '-0.3px' }}>Something went wrong</h1>
      <p>{message}</p>
      <p className="muted upper" style={{ fontSize: 12, letterSpacing: 1 }}>Your day is safe — try reopening the app.</p>
    </Frame>
  )
}
