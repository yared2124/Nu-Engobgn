import React from 'react';
import type { BookingStatus, ContentStatus, ReviewStatus, Role, UserStatus } from '@nu/shared';

type Variant = 'green' | 'amber' | 'orange' | 'red' | 'navy' | 'gray';

const VARIANT_CLASSES: Record<Variant, string> = {
  green: 'bg-brand-50 text-brand-700 border-brand-100',
  amber: 'bg-amberBrand-50 text-amberBrand-800 border-amberBrand-300/50',
  orange: 'bg-accent-50 text-accent-700 border-accent-300/50',
  red: 'bg-danger-50 text-danger-700 border-danger-400/40',
  navy: 'bg-navy-50 text-navy-700 border-navy-300/50',
  gray: 'bg-subtle text-muted border-line',
};

export function Pill({
  children,
  variant = 'gray',
  className = '',
}: {
  children: React.ReactNode;
  variant?: Variant;
  className?: string;
}) {
  return (
    <span
      className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-xs font-semibold tracking-tight ${VARIANT_CLASSES[variant]} ${className}`}
    >
      {children}
    </span>
  );
}

const BOOKING_META: Record<BookingStatus, { label: string; variant: Variant }> = {
  PENDING: { label: 'Pending review', variant: 'amber' },
  CONFIRMED: { label: 'Confirmed', variant: 'green' },
  REJECTED: { label: 'Rejected', variant: 'red' },
  CANCELLED: { label: 'Cancelled', variant: 'gray' },
  EXPIRED: { label: 'Expired', variant: 'gray' },
  COMPLETED: { label: 'Completed', variant: 'navy' },
};

export function BookingStatusBadge({ status }: { status: BookingStatus }) {
  const m = BOOKING_META[status];
  return <Pill variant={m.variant}>{m.label}</Pill>;
}

const CONTENT_META: Record<ContentStatus, { label: string; variant: Variant }> = {
  PUBLISHED: { label: 'PUBLISHED', variant: 'green' },
  DRAFT: { label: 'DRAFT', variant: 'amber' },
  IN_REVIEW: { label: 'IN REVIEW', variant: 'navy' },
  UNPUBLISHED: { label: 'UNPUBLISHED', variant: 'orange' },
  ARCHIVED: { label: 'ARCHIVED', variant: 'gray' },
};

export function ContentStatusBadge({ status }: { status: ContentStatus }) {
  const m = CONTENT_META[status];
  return <Pill variant={m.variant}>{m.label}</Pill>;
}

const REVIEW_META: Record<ReviewStatus, { label: string; variant: Variant }> = {
  PENDING: { label: 'PENDING', variant: 'amber' },
  PUBLISHED: { label: 'PUBLISHED', variant: 'green' },
  HIDDEN: { label: 'HIDDEN', variant: 'orange' },
  REMOVED: { label: 'REMOVED', variant: 'red' },
};

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  const m = REVIEW_META[status];
  return <Pill variant={m.variant}>{m.label}</Pill>;
}

const USER_STATUS_META: Record<UserStatus, { label: string; variant: Variant }> = {
  ACTIVE: { label: 'ACTIVE', variant: 'green' },
  UNVERIFIED: { label: 'UNVERIFIED', variant: 'amber' },
  SUSPENDED: { label: 'SUSPENDED', variant: 'red' },
  DELETED: { label: 'DELETED', variant: 'gray' },
};

export function UserStatusBadge({ status }: { status: UserStatus }) {
  const m = USER_STATUS_META[status];
  return <Pill variant={m.variant}>{m.label}</Pill>;
}

const ROLE_META: Record<Role, { label: string; variant: Variant }> = {
  SUPER_ADMIN: { label: 'Super Admin', variant: 'navy' },
  ADMIN: { label: 'Admin', variant: 'green' },
  CONTENT_EDITOR: { label: 'Content Editor', variant: 'amber' },
  TOURIST: { label: 'Tourist', variant: 'gray' },
};

export function RoleBadge({ role }: { role: Role }) {
  const m = ROLE_META[role];
  return <Pill variant={m.variant}>{m.label}</Pill>;
}

