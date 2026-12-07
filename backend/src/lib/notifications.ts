import { sendEmail } from './mailer';
import { prisma } from './prisma';
import { getPropertySettings } from './settings';

export async function notifyBookingEvent(params: {
  bookingId: string;
  userId?: string | null;
  guestEmail: string;
  guestName: string;
  bookingCode: string;
  event: string;
  subject: string;
  summaryText: string;
}): Promise<void> {
  const settings = await getPropertySettings();
  const recipients = Array.from(
    new Set([params.guestEmail.toLowerCase(), ...settings.notificationEmails.map((e) => e.toLowerCase()), 'trivoraleisure@gmail.com'])
  );

  const html = `
    <div style="font-family: sans-serif; color: #1A1A1A; max-width: 600px;">
      <h2 style="margin-bottom: 8px;">${settings.propertyName} — ${settings.brandName}</h2>
      <p style="margin: 4px 0;"><strong>Booking ID:</strong> ${params.bookingCode}</p>
      <p style="margin: 4px 0;"><strong>Guest:</strong> ${params.guestName}</p>
      <p style="margin: 12px 0; line-height: 1.5;">${params.summaryText.replace(/\n/g, '<br/>')}</p>
      <hr style="border: none; border-top: 1px solid #E5E7EB; margin: 16px 0;" />
      <p style="font-size: 12px; color: #6B7280;">
        ${settings.address}<br/>
        Bookings: ${settings.bookingsPhone} | Other: ${settings.otherPhone} | Email: ${settings.email}
      </p>
    </div>
  `;

  for (const to of recipients) {
    let status = 'SENT';
    let errorMessage: string | null = null;
    try {
      await sendEmail({
        to,
        subject: params.subject,
        text: `${settings.propertyName} (${params.bookingCode})\n${params.summaryText}`,
        html,
      });
    } catch (err) {
      status = 'FAILED';
      errorMessage = err instanceof Error ? err.message : 'Mail delivery error';
    }

    await prisma.notification
      .create({
        data: {
          bookingId: params.bookingId,
          userId: params.userId ?? null,
          recipientEmail: to,
          channel: 'EMAIL',
          event: params.event,
          subject: params.subject,
          status,
          errorMessage,
        },
      })
      .catch(() => {});
  }
}
