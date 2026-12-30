import { Component, type ReactNode } from 'react';
import { useRouteError } from 'react-router';
import { Button, EmptyState } from '.';

function Crash() {
  return (
    <EmptyState title="Something went wrong">
      <p>Reload the app to try again.</p>
      <Button onClick={() => window.location.assign('/')}>Reload</Button>
    </EmptyState>
  );
}

export function RouteError() {
  console.error(useRouteError());
  return <Crash />;
}

export class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };

  static getDerivedStateFromError() {
    return { failed: true };
  }

  componentDidCatch(error: unknown) {
    console.error(error);
  }

  render() {
    return this.state.failed ? <Crash /> : this.props.children;
  }
}
