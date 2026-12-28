import Link from 'next/link'

export default function NotFound() {
  return (
    <main className="lost">
      <h1>Nothing is lit here</h1>
      <p>This page does not exist, or it has moved.</p>
      <Link className="go" href="/">Go to the home page</Link>
    </main>
  )
}
