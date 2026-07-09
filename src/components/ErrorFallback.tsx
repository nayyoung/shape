export function ErrorFallback({ message }: { message: string }) {
  return (
    <main style={{ padding: '1.5rem' }}>
      <h1>Something went wrong</h1>
      <p>{message}</p>
      <p>Your day is safe — try reopening the app.</p>
    </main>
  )
}
