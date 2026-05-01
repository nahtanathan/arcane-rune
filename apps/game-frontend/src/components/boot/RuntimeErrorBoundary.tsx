import { Component, type ErrorInfo, type ReactNode } from 'react';

interface RuntimeErrorBoundaryProps {
  readonly children: ReactNode;
}

interface RuntimeErrorBoundaryState {
  readonly hasError: boolean;
}

export class RuntimeErrorBoundary extends Component<
  RuntimeErrorBoundaryProps,
  RuntimeErrorBoundaryState
> {
  public constructor(props: RuntimeErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  public static getDerivedStateFromError(): RuntimeErrorBoundaryState {
    return { hasError: true };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    // eslint-disable-next-line no-console
    console.error('Runtime error boundary caught error', error, info);
  }

  public render(): ReactNode {
    if (this.state.hasError) {
      return (
        <div style={{ minHeight: '100vh', display: 'grid', placeItems: 'center', color: '#f9fafb' }}>
          <div>
            <h1>Unexpected Runtime Error</h1>
            <p>The game encountered an unrecoverable error. Please refresh and try again.</p>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
