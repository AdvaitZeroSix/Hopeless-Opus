import { Component } from 'react'

export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) { return { error } }
  render() {
    if (this.state.error) return <main className="grid min-h-screen place-items-center bg-admin-bg p-8 text-admin-ink"><section><h1 className="text-xl font-semibold">This page could not load</h1><p className="my-3">Reload to try again.</p><button onClick={() => window.location.reload()} className="rounded-lg bg-admin-sidebar px-5 py-3 text-white">Reload page</button></section></main>
    return this.props.children
  }
}
