'use strict';

const nodemailer = require('nodemailer');
const { google } = require('googleapis');

// ── Environment Variable Validation ───────────────────────────────────────────

/**
 * Validates that required Gmail OAuth2 environment variables are configured.
 * @throws {Error} If any required Gmail OAuth2 variable is missing
 */
function validateMailerConfig() {
  const required = [
    'GMAIL_CLIENT_ID',
    'GMAIL_CLIENT_SECRET',
    'GMAIL_REFRESH_TOKEN',
    'GMAIL_FROM_EMAIL',
  ];
  for (const key of required) {
    if (!process.env[key]) {
      throw new Error(`${key} environment variable is required`);
    }
  }
}

// Validate configuration at module initialization
validateMailerConfig();

// ── OAuth2 Transporter ────────────────────────────────────────────────────────

let transporter = null;

/**
 * Returns a singleton Nodemailer transporter authenticated via Gmail OAuth2.
 * @returns {import('nodemailer').Transporter}
 */
function getTransporter() {
  if (transporter) return transporter;

  const oAuth2Client = new google.auth.OAuth2(
    process.env.GMAIL_CLIENT_ID,
    process.env.GMAIL_CLIENT_SECRET,
    'https://developers.google.com/oauthplayground'
  );

  oAuth2Client.setCredentials({
    refresh_token: process.env.GMAIL_REFRESH_TOKEN,
  });

  transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      type: 'OAuth2',
      user: process.env.GMAIL_FROM_EMAIL,
      clientId: process.env.GMAIL_CLIENT_ID,
      clientSecret: process.env.GMAIL_CLIENT_SECRET,
      refreshToken: process.env.GMAIL_REFRESH_TOKEN,
    },
  });

  return transporter;
}

const FROM = process.env.GMAIL_FROM_EMAIL;

// ── Shared template wrapper ───────────────────────────────────────────────────

function wrapHtml(title, bodyHtml) {
  return `
  <!DOCTYPE html>
  <html lang="en">
  <head>
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <title>${title}</title>
  </head>
  <body style="margin:0;padding:0;background:#F2F0EB;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#F2F0EB;min-height:100vh;">
      <tr>
        <td align="center" style="padding:48px 16px;">

          <!-- Brand wordmark above card -->
          <p style="margin:0 0 20px;color:#B8902A;font-size:10px;letter-spacing:0.35em;text-transform:uppercase;font-weight:600;">Chrono Craft</p>

          <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#ffffff;border-radius:2px;box-shadow:0 4px 24px rgba(0,0,0,0.08);overflow:hidden;">

            <!-- Gold top bar -->
            <tr>
              <td style="height:4px;background:linear-gradient(90deg,#B8902A 0%,#E4C46A 50%,#B8902A 100%);"></td>
            </tr>

            <!-- Header -->
            <tr>
              <td style="padding:36px 48px 28px;border-bottom:1px solid #F0EDE6;text-align:center;">
                <h1 style="margin:0;color:#1A1208;font-size:20px;font-weight:700;letter-spacing:0.12em;text-transform:uppercase;">${title}</h1>
                <div style="margin:14px auto 0;width:36px;height:2px;background:#C9A84C;"></div>
              </td>
            </tr>

            <!-- Body -->
            <tr>
              <td style="padding:36px 48px;">
                ${bodyHtml}
              </td>
            </tr>

            <!-- Footer -->
            <tr>
              <td style="padding:20px 48px 28px;border-top:1px solid #F0EDE6;text-align:center;background:#FAFAF8;">
                <p style="margin:0 0 6px;color:#B8902A;font-size:10px;letter-spacing:0.25em;text-transform:uppercase;font-weight:600;">Chrono Craft</p>
                <p style="margin:0;color:#9E9488;font-size:11px;line-height:1.7;">
                  Authenticated Luxury Timepieces<br/>
                  This is an automated message. Please do not reply.
                </p>
              </td>
            </tr>

          </table>

          <p style="margin:20px 0 0;color:#B0A898;font-size:10px;letter-spacing:0.05em;">© 2026 Chrono Craft. All rights reserved.</p>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
}

// ── OTP Email ─────────────────────────────────────────────────────────────────

exports.sendOtpEmail = async ({ to, name, otp }) => {
  const mail = getTransporter();
  const body = `
    <p style="color:#4A3F2F;font-size:14px;line-height:1.8;margin:0 0 24px;">
      Hello <strong style="color:#1A1208;">${name || 'Valued Customer'}</strong>,<br/>
      You requested a password reset. Use the OTP below to proceed.
      This code is valid for <strong style="color:#B8902A;">10 minutes</strong>.
    </p>
    <div style="text-align:center;margin:0 0 28px;">
      <div style="display:inline-block;background:#FBF8F2;border:1px solid #D4A843;border-radius:2px;padding:20px 48px;">
        <p style="margin:0 0 4px;color:#9E8A6A;font-size:10px;letter-spacing:0.25em;text-transform:uppercase;">One-Time Password</p>
        <span style="font-size:38px;font-weight:700;letter-spacing:14px;color:#B8902A;">${otp}</span>
      </div>
    </div>
    <p style="color:#9E9488;font-size:12px;line-height:1.6;margin:0;text-align:center;">
      If you didn't request this, you can safely ignore this email.
    </p>`;

  try {
    const result = await mail.sendMail({
      from: `"Chrono Craft" <${FROM}>`,
      to,
      subject: 'Your Chrono Craft Password Reset OTP',
      html: wrapHtml('Password Reset', body),
    });
    console.log(`[Mailer] ✓ OTP email sent to ${to}`);
    return result;
  } catch (error) {
    console.error(`[Mailer] ✗ OTP email failed for ${to}:`, error.message);
    throw error;
  }
};

// ── Order Confirmation Email ──────────────────────────────────────────────────

exports.sendOrderConfirmationEmail = async ({ to, name, order }) => {
  const mail = getTransporter();

  const itemsHtml = (order.items || []).map((item) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid #EDE8DF;color:#4A3F2F;font-size:13px;">
        ${item.name} <span style="color:#9E8A6A;">×${item.quantity}</span>
      </td>
      <td style="padding:10px 0;border-bottom:1px solid #EDE8DF;color:#B8902A;font-size:13px;text-align:right;">
        ₹${Number(item.price * item.quantity).toLocaleString('en-IN')}
      </td>
    </tr>`).join('');

  const body = `
    <p style="color:#4A3F2F;font-size:14px;line-height:1.8;margin:0 0 24px;">
      Hello <strong style="color:#1A1208;">${name || 'Valued Customer'}</strong>,<br/>
      Thank you for your purchase. Your order has been placed successfully.
    </p>

    <div style="background:#FBF8F2;padding:16px 20px;margin-bottom:24px;border-left:3px solid #C9A84C;border-radius:0 2px 2px 0;">
      <p style="margin:0;color:#9E8A6A;font-size:10px;text-transform:uppercase;letter-spacing:0.2em;">Order Number</p>
      <p style="margin:4px 0 0;color:#B8902A;font-size:18px;font-weight:700;letter-spacing:0.1em;">${order.orderNumber}</p>
    </div>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
      ${itemsHtml}
      <tr>
        <td style="padding:12px 0 4px;color:#9E8A6A;font-size:12px;">Subtotal</td>
        <td style="padding:12px 0 4px;color:#4A3F2F;font-size:12px;text-align:right;">₹${Number(order.subtotal).toLocaleString('en-IN')}</td>
      </tr>
      ${order.discount > 0 ? `<tr><td style="padding:4px 0;color:#9E8A6A;font-size:12px;">Discount</td><td style="padding:4px 0;color:#2D7A4F;font-size:12px;text-align:right;">-₹${Number(order.discount).toLocaleString('en-IN')}</td></tr>` : ''}
      <tr>
        <td style="padding:12px 0 0;color:#1A1208;font-size:14px;font-weight:700;border-top:1px solid #EDE8DF;">Total</td>
        <td style="padding:12px 0 0;color:#B8902A;font-size:16px;font-weight:700;text-align:right;border-top:1px solid #EDE8DF;">₹${Number(order.total).toLocaleString('en-IN')}</td>
      </tr>
    </table>

    <p style="color:#9E9488;font-size:12px;line-height:1.6;margin:24px 0 0;text-align:center;">
      We will notify you as your order progresses. For any queries, contact our support team.
    </p>`;

  try {
    const result = await mail.sendMail({
      from: `"Chrono Craft" <${FROM}>`,
      to,
      subject: `Order Confirmed — ${order.orderNumber} | Chrono Craft`,
      html: wrapHtml('Order Confirmed', body),
    });
    console.log(`[Mailer] ✓ Order confirmation email sent to ${to} (Order: ${order.orderNumber})`);
    return result;
  } catch (error) {
    console.error(`[Mailer] ✗ Order confirmation email failed for ${to} (Order: ${order.orderNumber}):`, error.message);
    throw error;
  }
};

// ── Order Status Update Email ─────────────────────────────────────────────────

const STATUS_COPY = {
  confirmed:   { label: 'Order Confirmed',   color: '#C9A84C', msg: 'Your order has been confirmed and is being prepared.' },
  processing:  { label: 'Processing',         color: '#60a5fa', msg: 'Your timepiece is being carefully packaged and quality-checked.' },
  shipped:     { label: 'Shipped',            color: '#a78bfa', msg: 'Your order is on its way to you. Track with the details below.' },
  delivered:   { label: 'Delivered',          color: '#4ade80', msg: 'Your timepiece has been delivered. We hope you love it!' },
  cancelled:   { label: 'Cancelled',          color: '#f87171', msg: 'Your order has been cancelled. A refund will be processed if applicable.' },
};

exports.sendOrderStatusEmail = async ({ to, name, order, status }) => {
  const mail = getTransporter();
  const info = STATUS_COPY[status] || { label: status, color: '#C9A84C', msg: `Your order status has been updated to ${status}.` };

  const body = `
    <p style="color:#4A3F2F;font-size:14px;line-height:1.8;margin:0 0 24px;">
      Hello <strong style="color:#1A1208;">${name || 'Valued Customer'}</strong>,
    </p>

    <div style="text-align:center;margin-bottom:28px;">
      <div style="display:inline-block;background:#FBF8F2;border:1px solid ${info.color};border-radius:2px;padding:16px 40px;">
        <p style="margin:0;color:#9E8A6A;font-size:10px;text-transform:uppercase;letter-spacing:0.2em;">Order Status</p>
        <p style="margin:6px 0 0;color:${info.color};font-size:20px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;">${info.label}</p>
      </div>
    </div>

    <div style="background:#FBF8F2;padding:16px 20px;margin-bottom:24px;border-left:3px solid ${info.color};border-radius:0 2px 2px 0;">
      <p style="margin:0;color:#9E8A6A;font-size:10px;text-transform:uppercase;letter-spacing:0.2em;">Order Number</p>
      <p style="margin:4px 0 0;color:#1A1208;font-size:16px;font-weight:700;">${order.orderNumber}</p>
    </div>

    <p style="color:#4A3F2F;font-size:14px;line-height:1.8;margin:0 0 24px;">${info.msg}</p>

    <p style="color:#9E9488;font-size:12px;line-height:1.6;margin:24px 0 0;text-align:center;">
      Thank you for choosing Chrono Craft.
    </p>`;

  try {
    const result = await mail.sendMail({
      from: `"Chrono Craft" <${FROM}>`,
      to,
      subject: `${info.label} — ${order.orderNumber} | Chrono Craft`,
      html: wrapHtml(info.label, body),
    });
    console.log(`[Mailer] ✓ Order status email sent to ${to} (Order: ${order.orderNumber}, Status: ${status})`);
    return result;
  } catch (error) {
    console.error(`[Mailer] ✗ Order status email failed for ${to} (Order: ${order.orderNumber}, Status: ${status}):`, error.message);
    throw error;
  }
};
