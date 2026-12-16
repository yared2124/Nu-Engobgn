import React from 'react';
import type { BookingStatus, ContentStatus, ReviewStatus, Role, UserStatus } from '@nu/shared';

type Variant = 'green' | 'amber' | 'orange' | 'red' | 'navy' | 'gray';

const VARIANT_CLASSES: Record<Variant, string> = {
  green: 'bg-mint-50 text-mint-700 border-mint-100',
  amber: 'bg-amberBrand-50 text-amberBrand-800 border-amberBrand-300/40',
  orange: 'bg-blush-50 text-blush-700 border-blush-100',
  red: 'bg-danger-50 text-danger-700 border-danger-400/35',
  navy: 'bg-skyBrand-50 text-skyBrand-700 border-skyBrand-100',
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
      className={`inline-flex items-center gap-1 whitespace-nowrap rounded-lg border px-2.5 py-0.5 text-[11px] font-semibold tracking-tight ${VARIANT_CLASSES[variant]} ${className}`}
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
  PUBLISHED: { label: 'Published', variant: 'green' },
  DRAFT: { label: 'Draft', variant: 'amber' },
  IN_REVIEW: { label: 'In review', variant: 'navy' },
  UNPUBLISHED: { label: 'Unpublished', variant: 'orange' },
  ARCHIVED: { label: 'Archived', variant: 'gray' },
};

export function ContentStatusBadge({ status }: { status: ContentStatus }) {
  const m = CONTENT_META[status];
  return <Pill variant={m.variant}>{m.label}</Pill>;
}

const REVIEW_META: Record<ReviewStatus, { label: string; variant: Variant }> = {
  PENDING: { label: 'Pending', variant: 'amber' },
  PUBLISHED: { label: 'Published', variant: 'green' },
  HIDDEN: { label: 'Hidden', variant: 'orange' },
  REMOVED: { label: 'Removed', variant: 'red' },
};

export function ReviewStatusBadge({ status }: { status: ReviewStatus }) {
  const m = REVIEW_META[status];
  return <Pill variant={m.variant}>{m.label}</Pill>;
}

const USER_STATUS_META: Record<UserStatus, { label: string; variant: Variant }> = {
  ACTIVE: { label: 'Active', variant: 'green' },
  UNVERIFIED: { label: 'Unverified', variant: 'amber' },
  SUSPENDED: { label: 'Suspended', variant: 'red' },
  DELETED: { label: 'Deleted', variant: 'gray' },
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
