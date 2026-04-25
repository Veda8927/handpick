import { Resend } from "resend";
import { APP_CONFIG } from "@/config/app";

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

const resend = new Resend(process.env.RESEND_API_KEY);

const FROM_EMAIL = `${APP_CONFIG.name} <notifications@${APP_CONFIG.url.replace("https://", "").replace("http://", "")}>`;
// For development, Resend requires using onboarding@resend.dev
const DEV_FROM = `${APP_CONFIG.name} <onboarding@resend.dev>`;
const from = process.env.NODE_ENV === "production" ? FROM_EMAIL : DEV_FROM;

interface EmailResult {
  success: boolean;
  error?: string;
}

// 1. New booking request received → Provider
export async function sendBookingReceivedEmail(params: {
  providerEmail: string;
  providerName: string;
  customerName: string;
  serviceName: string;
  bookingDate: string;
  locationType: "salon_visit" | "home_visit";
  customerNote: string | null;
  dashboardUrl: string;
}): Promise<EmailResult> {
  try {
    await resend.emails.send({
      from,
      to: params.providerEmail,
      subject: `New booking request from ${escapeHtml(params.customerName)}`,
      html: `
        <h2>New booking request</h2>
        <p>Hi ${escapeHtml(params.providerName)},</p>
        <p><strong>${escapeHtml(params.customerName)}</strong> wants to book with you.</p>
        <table style="border-collapse:collapse;margin:16px 0">
          <tr><td style="padding:4px 16px 4px 0;color:#666">Service</td><td style="padding:4px 0"><strong>${escapeHtml(params.serviceName)}</strong></td></tr>
          <tr><td style="padding:4px 16px 4px 0;color:#666">Date</td><td style="padding:4px 0"><strong>${escapeHtml(params.bookingDate)}</strong></td></tr>
          <tr><td style="padding:4px 16px 4px 0;color:#666">Location</td><td style="padding:4px 0"><strong>${params.locationType === "salon_visit" ? "At provider's location" : "Home visit"}</strong></td></tr>
        </table>
        ${params.customerNote ? `<p style="background:#f9fafb;padding:12px;border-radius:8px;font-style:italic">"${escapeHtml(params.customerNote)}"</p>` : ""}
        <p>You have <strong>24 hours</strong> to respond before this booking is auto-cancelled.</p>
        <a href="${params.dashboardUrl}" style="display:inline-block;padding:12px 24px;background:#1B6CA8;color:#fff;text-decoration:none;border-radius:8px;font-weight:500;margin-top:8px">View in dashboard</a>
        <p style="color:#999;font-size:12px;margin-top:24px">${APP_CONFIG.name}</p>
      `,
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// 2. Booking confirmed (provider accepted) → Customer
export async function sendBookingConfirmedEmail(params: {
  customerEmail: string;
  customerName: string;
  providerName: string;
  serviceName: string;
  bookingDate: string;
  location: string;
  providerPhone: string | null;
  providerEmail: string;
}): Promise<EmailResult> {
  try {
    await resend.emails.send({
      from,
      to: params.customerEmail,
      subject: `Booking confirmed with ${escapeHtml(params.providerName)}`,
      html: `
        <h2>Your booking is confirmed!</h2>
        <p>Hi ${escapeHtml(params.customerName)},</p>
        <p><strong>${escapeHtml(params.providerName)}</strong> has accepted your booking.</p>
        <table style="border-collapse:collapse;margin:16px 0">
          <tr><td style="padding:4px 16px 4px 0;color:#666">Service</td><td style="padding:4px 0"><strong>${escapeHtml(params.serviceName)}</strong></td></tr>
          <tr><td style="padding:4px 16px 4px 0;color:#666">Date</td><td style="padding:4px 0"><strong>${escapeHtml(params.bookingDate)}</strong></td></tr>
          <tr><td style="padding:4px 16px 4px 0;color:#666">Location</td><td style="padding:4px 0"><strong>${escapeHtml(params.location)}</strong></td></tr>
        </table>
        <h3>Professional contact</h3>
        <p>Phone: ${escapeHtml(params.providerPhone ?? "Not provided")}<br/>Email: ${escapeHtml(params.providerEmail)}</p>
        <p style="color:#666">Payment is handled directly with your professional at the appointment.</p>
        <p style="color:#999;font-size:12px;margin-top:24px">${APP_CONFIG.name}</p>
      `,
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// 3. Booking auto-cancelled (no provider response in 24hr) → Customer
export async function sendBookingAutoCancelledEmail(params: {
  customerEmail: string;
  customerName: string;
  providerName: string;
  serviceName: string;
  browseUrl: string;
}): Promise<EmailResult> {
  try {
    await resend.emails.send({
      from,
      to: params.customerEmail,
      subject: `Booking update - ${escapeHtml(params.providerName)} didn't respond in time`,
      html: `
        <h2>Booking auto-cancelled</h2>
        <p>Hi ${escapeHtml(params.customerName)},</p>
        <p>Unfortunately, your booking for <strong>${escapeHtml(params.serviceName)}</strong> wasn't confirmed in time and was automatically cancelled. We're sorry about that. You can find another professional right away:</p>
        <a href="${params.browseUrl}" style="display:inline-block;padding:12px 24px;background:#1B6CA8;color:#fff;text-decoration:none;border-radius:8px;font-weight:500;margin-top:8px">Browse professionals</a>
        <p style="color:#999;font-size:12px;margin-top:24px">${APP_CONFIG.name}</p>
      `,
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// 4. Rating reminder → Customer (2 hours after booked service time)
export async function sendRatingReminderEmail(params: {
  customerEmail: string;
  customerName: string;
  providerName: string;
  serviceName: string;
  rateUrl: string;
}): Promise<EmailResult> {
  try {
    await resend.emails.send({
      from,
      to: params.customerEmail,
      subject: `How was your appointment with ${escapeHtml(params.providerName)}?`,
      html: `
        <h2>How was your experience?</h2>
        <p>Hi ${escapeHtml(params.customerName)},</p>
        <p>We hope you enjoyed your <strong>${escapeHtml(params.serviceName)}</strong> with <strong>${escapeHtml(params.providerName)}</strong>!</p>
        <p>Your review helps other customers find the right professional - and it helps ${escapeHtml(params.providerName)} grow their business.</p>
        <a href="${params.rateUrl}" style="display:inline-block;padding:12px 24px;background:#1B6CA8;color:#fff;text-decoration:none;border-radius:8px;font-weight:500;margin-top:8px">Rate your experience</a>
        <p style="color:#999;font-size:12px;margin-top:16px">You have 7 days to leave your review.</p>
        <p style="color:#999;font-size:12px">${APP_CONFIG.name}</p>
      `,
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// 5. New review received → Provider
export async function sendReviewReceivedEmail(params: {
  providerEmail: string;
  providerName: string;
  customerFirstName: string;
  stars: number;
  reviewText: string | null;
  dashboardUrl: string;
}): Promise<EmailResult> {
  try {
    const starStr = "\u2605".repeat(params.stars) + "\u2606".repeat(5 - params.stars);
    await resend.emails.send({
      from,
      to: params.providerEmail,
      subject: `New ${params.stars}-star review from ${escapeHtml(params.customerFirstName)}`,
      html: `
        <h2>New review</h2>
        <p>Hi ${escapeHtml(params.providerName)},</p>
        <p><strong>${escapeHtml(params.customerFirstName)}</strong> left you a review:</p>
        <div style="background:#f9fafb;padding:16px;border-radius:8px;margin:16px 0">
          <p style="font-size:20px;margin:0 0 8px">${starStr}</p>
          ${params.reviewText ? `<p style="font-style:italic;margin:0">"${escapeHtml(params.reviewText)}"</p>` : ""}
        </div>
        <a href="${params.dashboardUrl}" style="display:inline-block;padding:12px 24px;background:#1B6CA8;color:#fff;text-decoration:none;border-radius:8px;font-weight:500">Respond publicly</a>
        <p style="color:#999;font-size:12px;margin-top:24px">${APP_CONFIG.name}</p>
      `,
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// 6. Badge approved → Provider
// Admin approved a pending provider application → Provider
export async function sendProviderApplicationApprovedEmail(params: {
  providerEmail: string;
  providerName: string;
  dashboardUrl: string;
}): Promise<EmailResult> {
  try {
    await resend.emails.send({
      from,
      to: params.providerEmail,
      subject: `Welcome to ${APP_CONFIG.name} — your application was approved`,
      html: `
        <h2>You're in!</h2>
        <p>Hi ${escapeHtml(params.providerName)},</p>
        <p>Great news — our review team approved your ${APP_CONFIG.name} application. You can now accept bookings and your public profile is live.</p>
        <p><strong>What to do next:</strong></p>
        <ul>
          <li>Open your dashboard to see your inbox and availability calendar.</li>
          <li>Double-check your services and pricing.</li>
          <li>Make sure your availability is set for the next few weeks.</li>
        </ul>
        <a href="${params.dashboardUrl}" style="display:inline-block;padding:12px 24px;background:#1B6CA8;color:#fff;text-decoration:none;border-radius:8px;font-weight:500;margin-top:8px">Open your dashboard</a>
        <p style="color:#999;font-size:12px;margin-top:24px">${APP_CONFIG.name}</p>
      `,
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// Admin requested changes on a pending provider application → Provider
export async function sendProviderApplicationChangesRequestedEmail(params: {
  providerEmail: string;
  providerName: string;
  feedback: string;
  dashboardUrl: string;
}): Promise<EmailResult> {
  try {
    await resend.emails.send({
      from,
      to: params.providerEmail,
      subject: `Changes requested on your ${APP_CONFIG.name} application`,
      html: `
        <h2>We need a few changes</h2>
        <p>Hi ${escapeHtml(params.providerName)},</p>
        <p>Our review team took a look at your application and asked for some updates before we can approve it.</p>
        <p style="background:#FFF8EB;border-left:3px solid #D97706;padding:12px 16px;border-radius:4px;margin:16px 0"><strong>Reviewer notes:</strong><br/>${escapeHtml(params.feedback)}</p>
        <p>Sign back in to your dashboard to update your profile and resubmit. You do not need to start over.</p>
        <a href="${params.dashboardUrl}" style="display:inline-block;padding:12px 24px;background:#1B6CA8;color:#fff;text-decoration:none;border-radius:8px;font-weight:500;margin-top:8px">Update your application</a>
        <p style="color:#999;font-size:12px;margin-top:24px">${APP_CONFIG.name}</p>
      `,
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

// Admin declined a provider application → Provider
export async function sendProviderApplicationDeclinedEmail(params: {
  providerEmail: string;
  providerName: string;
  reason: string;
}): Promise<EmailResult> {
  try {
    await resend.emails.send({
      from,
      to: params.providerEmail,
      subject: `Your ${APP_CONFIG.name} application was not approved`,
      html: `
        <h2>Application update</h2>
        <p>Hi ${escapeHtml(params.providerName)},</p>
        <p>Thanks for applying to ${APP_CONFIG.name}. After review, we were unable to approve your application at this time.</p>
        <p style="background:#FFF5F1;border-left:3px solid #C75B39;padding:12px 16px;border-radius:4px;margin:16px 0"><strong>Reason:</strong><br/>${escapeHtml(params.reason)}</p>
        <p>If you believe this was a mistake or would like to appeal the decision, please reply to this email and our team will follow up.</p>
        <p style="color:#999;font-size:12px;margin-top:24px">${APP_CONFIG.name}</p>
      `,
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}

export async function sendBadgeApprovedEmail(params: {
  providerEmail: string;
  providerName: string;
  badgeName: string;
  badgeDescription: string;
}): Promise<EmailResult> {
  try {
    await resend.emails.send({
      from,
      to: params.providerEmail,
      subject: `You earned the ${escapeHtml(params.badgeName)} badge!`,
      html: `
        <h2>Badge unlocked!</h2>
        <p>Hi ${escapeHtml(params.providerName)},</p>
        <p>Great news - you've been awarded the <strong>${escapeHtml(params.badgeName)}</strong> badge!</p>
        <p>${escapeHtml(params.badgeDescription)}</p>
        <p>This badge is now visible on your profile and in search results, helping customers find and trust you.</p>
        <p style="color:#999;font-size:12px;margin-top:24px">${APP_CONFIG.name}</p>
      `,
    });
    return { success: true };
  } catch (error) {
    return { success: false, error: String(error) };
  }
}
