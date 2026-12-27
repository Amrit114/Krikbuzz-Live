import React from 'react';

/**
 * Isolates EffectsStage failures so a visual effect bug can never crash the scoreboard.
 */
export default class EffectsErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError() {
    return { hasError: true };
  }

  componentDidCatch() {
    // Intentionally swallowed: score display stays uninterrupted.
  }

  render() {
    if (this.state.hasError) {
      return null;
    }
    return this.props.children;
  }
}
