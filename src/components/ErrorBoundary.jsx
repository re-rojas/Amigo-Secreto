import { Component } from 'react'

// Último recurso: si algo inesperado falla al renderizar, se muestra un mensaje
// con salida en vez de una página en blanco.
export default class ErrorBoundary extends Component {
  state = { failed: false }

  static getDerivedStateFromError() {
    return { failed: true }
  }

  render() {
    if (!this.state.failed) return this.props.children
    return (
      <main className="mx-auto flex min-h-dvh max-w-md flex-col justify-center px-5 py-16 min-[380px]:px-6">
        <h1 className="text-3xl font-extrabold tracking-tight">Algo se atascó</h1>
        <p className="mt-4 text-ink/80">
          Recarga la página. Si eres quien organiza, tu grupo sigue guardado en este navegador.
        </p>
        <button type="button" className="btn-ink mt-6 self-start" onClick={() => window.location.reload()}>
          Recargar
        </button>
      </main>
    )
  }
}
