import { Suspense, type ComponentType, type LazyExoticComponent } from 'react';
import { ErrorBoundary } from './ErrorBoundary';

type Props = {
  /** Human-readable section name, e.g. "Catalog". */
  title: string;
  /** The remote module, loaded with React.lazy(() => import('<remote>/<Module>')). */
  remote: LazyExoticComponent<ComponentType>;
};

/**
 * One area of the page backed by one remote.
 * - Suspense: shows a loading state while the remote's code is downloaded.
 * - ErrorBoundary: if the remote is unreachable or crashes, only this area shows a message.
 */
export function RemoteSection({ title, remote: Remote }: Props) {
  const unavailable = (
    <div className="p3d-host-section-message" role="alert">
      <strong>{title} is temporarily unavailable.</strong>
      <span>The rest of the page still works. Please try again in a moment.</span>
    </div>
  );

  const loading = (
    <div className="p3d-host-section-message" aria-busy="true">
      Loading {title.toLowerCase()}…
    </div>
  );

  return (
    <section className="p3d-host-section" aria-label={title}>
      <ErrorBoundary name={title} fallback={unavailable}>
        <Suspense fallback={loading}>
          <Remote />
        </Suspense>
      </ErrorBoundary>
    </section>
  );
}
