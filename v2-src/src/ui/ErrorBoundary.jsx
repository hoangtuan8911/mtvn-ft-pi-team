import { Component } from 'react'

/** Một tab lỗi thì chỉ tab đó hiện thông báo, phần còn lại của app vẫn chạy. */
export default class ErrorBoundary extends Component {
  state = { error: null }
  static getDerivedStateFromError(error) {
    return { error }
  }
  render() {
    if (!this.state.error) return this.props.children
    return (
      <div className="m-4 p-5 bg-red-50 border border-red-200 rounded-xl">
        <div className="text-red-700 font-semibold text-sm mb-1">Lỗi hiển thị</div>
        <div className="text-red-600 text-xs mb-3 font-mono">{String(this.state.error.message || this.state.error)}</div>
        <button type="button" className="px-3 py-1.5 bg-red-600 text-white text-xs rounded-lg" onClick={() => this.setState({ error: null })}>
          Thử lại
        </button>
      </div>
    )
  }
}
