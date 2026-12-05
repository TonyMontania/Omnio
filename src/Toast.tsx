export default function Toast({ message }: { message: string }) {
  // Read out by screen readers without moving the focus.
  return <div className="toast" role="status" aria-live="polite">{message}</div>
}
