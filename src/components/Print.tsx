'use client'

export default function Print() {
  return <button type="button" className="go plain" onClick={() => print()}>Print or save as PDF</button>
}
