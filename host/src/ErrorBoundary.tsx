import { Component, type ErrorInfo, type ReactNode } from 'react';

type Props = {
  /** Rendered instead of the children when they throw (e.g. a remote failed to load). */
  fallback: ReactNode;
  /** Used only for logging, so a failure can be traced to its remote. */
  name: string;
  children: ReactNode;
};

type State = { hasError: boolean };

/**
 * Catches render/load errors of one section so the rest of the page keeps working
 * (Constitution III, research R5). React only supports error boundaries as class components.
 */
export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false };

  static getDerivedStateFromError(): State {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error(`[print3d_host] Remote "${this.props.name}" failed`, error, info.componentStack);
  }

  render() {
    return this.state.hasError ? this.props.fallback : this.props.children;
  }
}
