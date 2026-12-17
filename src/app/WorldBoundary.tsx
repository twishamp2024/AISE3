import { Component, type ReactNode } from 'react';
import { useSessionStore } from '@/systems/session/sessionStore';

/**
 * Keeps the screens around the world alive if the world itself breaks, so that
 * whoever is playing can still switch off the mod that broke it.
 */
export class WorldBoundary extends Component<{ children: ReactNode }, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override componentDidCatch() {
    const session = useSessionStore.getState();
    session.setStopped('crash');
    session.setPhase('title');
  }

  override render() {
    return this.state.broken ? null : this.props.children;
  }
}
