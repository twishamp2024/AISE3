import { Component, type ReactNode } from 'react';

interface ContainedProps {
  /** Told once, after what broke has gone. */
  onBreak: () => void;
  children: ReactNode;
}

/** Leaves out something from a mod if it breaks, so that the rest of the game carries on. */
export class Contained extends Component<ContainedProps, { broken: boolean }> {
  override state = { broken: false };

  static getDerivedStateFromError() {
    return { broken: true };
  }

  override componentDidCatch() {
    this.props.onBreak();
  }

  override render() {
    return this.state.broken ? null : this.props.children;
  }
}
