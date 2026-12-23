import React from 'react';
import { View, Text } from 'react-native';
import { inr } from '../utils/stayForm';
import { SPACING } from '../../../theme';
import { Row, Divider } from './stayBookingParts';
import { refundLine } from '../utils/stayPolicy';

const bookedOn = (iso) =>
  iso
    ? new Date(iso).toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
      })
    : '—';

/** The invoice for one stay booking: ids, billed to / hosted by, price breakdown with GST. */
export default function StayInvoiceCard({
  b,
  user,
  status,
  units,
  nights,
  invoiceNo,
  styles,
  colors,
}) {
  return (
    <View style={styles.sheet}>
      <View style={styles.titleRow}>
        <View>
          <Text style={styles.brand}>TRIPTAPE</Text>
          <Text style={styles.muted}>Stay invoice</Text>
        </View>
      </View>
      <Row label="Invoice no." value={invoiceNo} styles={styles} />
      <Row label="Booking ID" value={String(b._id)} styles={styles} />
      {b.agencyCode ? <Row label="Partner ID" value={b.agencyCode} styles={styles} /> : null}
      <Row label="Booked on" value={bookedOn(b.createdAt)} styles={styles} />
      {b.payment?.provider === 'razorpay' ? (
        <Row
          label="Payment"
          value={
            b.payment.status === 'paid'
              ? `Paid online${b.payment.paymentId ? ` · ${b.payment.paymentId}` : ''}`
              : b.status === 'pending'
                ? 'Awaiting payment'
                : 'Not paid'
          }
          styles={styles}
        />
      ) : null}

      <Divider styles={styles} />
      <Text style={styles.sectionLabel}>BILLED TO</Text>
      <Text style={styles.strong}>{user?.name || 'You'}</Text>
      {[user?.email, b.phone].filter(Boolean).map((line) => (
        <Text key={line} style={styles.muted}>
          {line}
        </Text>
      ))}
      {b.host?.name ? (
        <>
          <Text style={[styles.sectionLabel, { marginTop: SPACING.md }]}>HOSTED BY</Text>
          <Text style={styles.strong}>{b.host.name}</Text>
        </>
      ) : null}

      <Divider styles={styles} />
      <Row
        label={`${inr(b.pricePerNight)} × ${units} × ${nights}`}
        value={inr(b.baseAmount)}
        styles={styles}
      />
      <Row label={`GST (${b.gstPercent || 0}%)`} value={inr(b.taxAmount)} styles={styles} />
      <View style={styles.totalRow}>
        <Text style={styles.totalLabel}>Total</Text>
        <Text style={styles.totalLabel}>{inr(b.totalAmount)}</Text>
      </View>
      {status === 'Cancelled' ? (
        <>
          {b.refund?.status && b.refund.status !== 'none' ? (
            <>
              <Row
                label={`Refund (${b.refund.percent}%)`}
                value={`− ${inr(b.refund.amount)}`}
                styles={styles}
              />
              <Row
                label="Net paid"
                value={inr((b.totalAmount || 0) - (b.refund.amount || 0))}
                styles={styles}
              />
            </>
          ) : null}
          <Text style={[styles.muted, { marginTop: SPACING.sm, color: colors.error }]}>
            {[
              b.cancelledBy === 'host'
                ? 'Cancelled by the host.'
                : b.cancelledBy === 'system'
                  ? 'Released: payment not completed.'
                  : 'You cancelled this stay.',
              refundLine(b.refund, b) && `${refundLine(b.refund, b)}.`,
            ]
              .filter(Boolean)
              .join(' ')}
          </Text>
        </>
      ) : null}
    </View>
  );
}
