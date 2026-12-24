import { Component } from 'react';
import Icon from '../components/Icon';

/** If one admin page breaks, show a friendly message instead of a blank screen (the menu keeps working). */
export default class AdminErrorBoundary extends Component {
  constructor(props) {
    super(props);
    this.state = { error: null };
  }

  static getDerivedStateFromError(error) {
    return { error };
  }

  componentDidUpdate(prev) {
    if (prev.resetKey !== this.props.resetKey && this.state.error) this.setState({ error: null });
  }

  render() {
    if (!this.state.error) return this.props.children;
    return (
      <div className="ac ac-pad" style={{ maxWidth: 560, margin: '40px auto', textAlign: 'center', display: 'grid', gap: 12, justifyItems: 'center' }}>
        <span className="stat-ic tone-red" style={{ display: 'grid', width: 48, height: 48 }}><Icon name="alert" size={22} /></span>
        <h2 style={{ fontSize: 18 }}>This page couldn't load</h2>
        <p className="muted">Something went wrong while showing this page. Your data is safe. Try again, or open another page from the menu.</p>
        <code className="small muted" style={{ wordBreak: 'break-word' }}>{String(this.state.error?.message || this.state.error)}</code>
        <button className="ab ab-primary" onClick={() => this.setState({ error: null })}><Icon name="refresh" size={14} /> Try again</button>
      </div>
    );
  }
}
