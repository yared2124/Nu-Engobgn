import React from 'react';
import { isOfflineError } from '../api/client';
import { StateView } from './StateView';

interface QueryLike {
  isPending: boolean;
  isError: boolean;
  error: unknown;
  data: unknown;
  refetch: () => unknown;
}

/**
 * Renders the loading, error, offline and empty states for a query (GR-4) and the children when there is data.
 * Cached data keeps showing even if a background refresh fails.
 */
export function QueryBoundary({
  query,
  isEmpty,
  emptyTitle,
  emptyBody,
  emptyAction,
  children,
}: {
  query: QueryLike;
  isEmpty?: boolean;
  emptyTitle?: string;
  emptyBody?: string;
  emptyAction?: { label: string; onPress: () => void };
  children: React.ReactNode;
}) {
  if (query.data === undefined && query.isPending) return <StateView kind="loading" />;
  if (query.data === undefined && query.isError) {
    return (
      <StateView
        kind={isOfflineError(query.error) ? 'offline' : 'error'}
        onAction={() => void query.refetch()}
        body={isOfflineError(query.error) ? undefined : (query.error as Error)?.message}
      />
    );
  }
  if (isEmpty)
    return (
      <StateView
        kind="empty"
        title={emptyTitle}
        body={emptyBody}
        actionLabel={emptyAction?.label}
        onAction={emptyAction?.onPress}
      />
    );
  return <>{children}</>;
}
