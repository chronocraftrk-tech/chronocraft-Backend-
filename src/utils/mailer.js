'use strict';

const nodemailer = require('nodemailer');

// ── Transporter ───────────────────────────────────────────────────────────────

function createTransporter() {
  return nodemailer.createTransport({
    host: process.env.MAIL_HOST || 'smtp.gmail.com',
    port: Number(process.env.MAIL_PORT) || 587,
    secure: process.env.MAIL_SECURE === 'true', // true for 465, false for 587
    auth: {
      user: process.env.MAIL_USER,
      pass: process.env.MAIL_PASS,
    },
  });
}

const FROM = `"Chrono Craft" <${process.env.MAIL_USER || 'noreply@chrono-craft.com'}>`;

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
  <body style="margin:0;padding:0;background:#0A0A0A;font-family:'Helvetica Neue',Helvetica,Arial,sans-serif;">
    <table width="100%" cellpadding="0" cellspacing="0" style="background:#0A0A0A;min-height:100vh;">
      <tr>
        <td align="center" style="padding:40px 16px;">
          <table width="560" cellpadding="0" cellspacing="0" style="max-width:560px;width:100%;background:#111111;border:1px solid rgba(255,255,255,0.06);">
            <!-- Header -->
            <tr>
              <td style="padding:32px 40px 24px;border-bottom:1px solid rgba(255,255,255,0.06);text-align:center;">
                <p style="margin:0 0 4px;color:#C9A84C;font-size:10px;letter-spacing:0.3em;text-transform:uppercase;">Chrono Craft</p>
                <h1 style="margin:0;color:#ffffff;font-size:22px;font-weight:700;letter-spacing:0.05em;text-transform:uppercase;">${title}</h1>
                <div style="margin:16px auto 0;width:40px;height:1px;background:#C9A84C;"></div>
              </td>
            </tr>
            <!-- Body -->
            <tr>
              <td style="padding:32px 40px;">
                ${bodyHtml}
              </td>
            </tr>
            <!-- Footer -->
            <tr>
              <td style="padding:20px 40px 28px;border-top:1px solid rgba(255,255,255,0.06);text-align:center;">
                <p style="margin:0;color:rgba(255,255,255,0.2);font-size:11px;line-height:1.6;">
                  Chrono Craft · Authenticated Luxury Timepieces<br/>
                  This is an automated message. Please do not reply.
                </p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
  </html>`;
}

// ── OTP Email ─────────────────────────────────────────────────────────────────

exports.sendOtpEmail = async ({ to, name, otp }) => {
  const transporter = createTransporter();
  const body = `
    <p style="color:rgba(255,255,255,0.6);font-size:14px;line-height:1.7;margin:0 0 24px;">
      Hello <strong style="color:#ffffff;">${name || 'Valued Customer'}</strong>,<br/>
      You requested a password reset. Use the OTP below to proceed.
      This code is valid for <strong style="color:#C9A84C;">10 minutes</strong>.
    </p>
    <div style="text-align:center;margin:0 0 28px;">
      <div style="display:inline-block;background:#1A1A1A;border:1px solid rgba(201,168,76,0.4);padding:20px 48px;">
        <span style="font-size:36px;font-weight:700;letter-spacing:12px;color:#C9A84C;">${otp}</span>
      </div>
    </div>
    <p style="color:rgba(255,255,255,0.3);font-size:12px;line-height:1.6;margin:0;text-align:center;">
      If you didn't request this, you can safely ignore this email.
    </p>`;

  await transporter.sendMail({
    from: FROM,
    to,
    subject: 'Your Chrono Craft Password Reset OTP',
    html: wrapHtml('Password Reset', body),
  });
};

// ── Order Confirmation Email ──────────────────────────────────────────────────

exports.sendOrderConfirmationEmail = async ({ to, name, order }) => {
  const transporter = createTransporter();

  const itemsHtml = (order.items || []).map((item) => `
    <tr>
      <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.05);color:rgba(255,255,255,0.7);font-size:13px;">
        ${item.name} <span style="color:rgba(255,255,255,0.3);">×${item.quantity}</span>
      </td>
      <td style="padding:10px 0;border-bottom:1px solid rgba(255,255,255,0.05);color:#C9A84C;font-size:13px;text-align:right;">
        ₹${Number(item.price * item.quantity).toLocaleString('en-IN')}
      </td>
    </tr>`).join('');

  const body = `
    <p style="color:rgba(255,255,255,0.6);font-size:14px;line-height:1.7;margin:0 0 24px;">
      Hello <strong style="color:#ffffff;">${name || 'Valued Customer'}</strong>,<br/>
      Thank you for your purchase. Your order has been placed successfully.
    </p>

    <div style="background:#1A1A1A;padding:16px 20px;margin-bottom:24px;border-left:3px solid #C9A84C;">
      <p style="margin:0;color:rgba(255,255,255,0.4);font-size:11px;text-transform:uppercase;letter-spacing:0.2em;">Order Number</p>
      <p style="margin:4px 0 0;color:#C9A84C;font-size:18px;font-weight:700;letter-spacing:0.1em;">${order.orderNumber}</p>
    </div>

    <table width="100%" cellpadding="0" cellspacing="0" style="margin-bottom:20px;">
      ${itemsHtml}
      <tr>
        <td style="padding:12px 0 4px;color:rgba(255,255,255,0.4);font-size:12px;">Subtotal</td>
        <td style="padding:12px 0 4px;color:rgba(255,255,255,0.6);font-size:12px;text-align:right;">₹${Number(order.subtotal).toLocaleString('en-IN')}</td>
      </tr>
      ${order.discount > 0 ? `<tr><td style="padding:4px 0;color:rgba(255,255,255,0.4);font-size:12px;">Discount</td><td style="padding:4px 0;color:#4ade80;font-size:12px;text-align:right;">-₹${Number(order.discount).toLocaleString('en-IN')}</td></tr>` : ''}
      <tr>
        <td style="padding:12px 0 0;color:#ffffff;font-size:14px;font-weight:700;border-top:1px solid rgba(255,255,255,0.1);">Total</td>
        <td style="padding:12px 0 0;color:#C9A84C;font-size:16px;font-weight:700;text-align:right;border-top:1px solid rgba(255,255,255,0.1);">₹${Number(order.total).toLocaleString('en-IN')}</td>
      </tr>
    </table>

    <p style="color:rgba(255,255,255,0.3);font-size:12px;line-height:1.6;margin:24px 0 0;text-align:center;">
      We will notify you as your order progresses. For any queries, contact our support team.
    </p>`;

  await transporter.sendMail({
    from: FROM,
    to,
    subject: `Order Confirmed — ${order.orderNumber} | Chrono Craft`,
    html: wrapHtml('Order Confirmed', body),
  });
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
  const transporter = createTransporter();
  const info = STATUS_COPY[status] || { label: status, color: '#C9A84C', msg: `Your order status has been updated to ${status}.` };

  const body = `
    <p style="color:rgba(255,255,255,0.6);font-size:14px;line-height:1.7;margin:0 0 24px;">
      Hello <strong style="color:#ffffff;">${name || 'Valued Customer'}</strong>,
    </p>

    <div style="text-align:center;margin-bottom:28px;">
      <div style="display:inline-block;background:#1A1A1A;border:1px solid ${info.color}40;padding:16px 32px;">
        <p style="margin:0;color:rgba(255,255,255,0.4);font-size:11px;text-transform:uppercase;letter-spacing:0.2em;">Order Status</p>
        <p style="margin:6px 0 0;color:${info.color};font-size:20px;font-weight:700;text-transform:uppercase;letter-spacing:0.1em;">${info.label}</p>
      </div>
    </div>

    <div style="background:#1A1A1A;padding:16px 20px;margin-bottom:24px;border-left:3px solid ${info.color};">
      <p style="margin:0;color:rgba(255,255,255,0.4);font-size:11px;text-transform:uppercase;letter-spacing:0.2em;">Order Number</p>
      <p style="margin:4px 0 0;color:${info.color};font-size:16px;font-weight:700;">${order.orderNumber}</p>
    </div>

    <p style="color:rgba(255,255,255,0.6);font-size:14px;line-height:1.7;margin:0 0 24px;">${info.msg}</p>

    <p style="color:rgba(255,255,255,0.3);font-size:12px;line-height:1.6;margin:24px 0 0;text-align:center;">
      Thank you for choosing Chrono Craft.
    </p>`;

  await transporter.sendMail({
    from: FROM,
    to,
    subject: `${info.label} — ${order.orderNumber} | Chrono Craft`,
    html: wrapHtml(info.label, body),
  });
};
