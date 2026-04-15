import nodemailer from 'nodemailer';
import axios from 'axios';

const buildOTPEmailHtml = (otp, userName, context = 'login') => `
  <div style="font-family: Arial, sans-serif; max-width: 480px; margin: 0 auto; background: #0f172a; color: #f1f5f9; padding: 32px; border-radius: 12px;">
    <h2 style="color: #ec4899; margin-bottom: 8px;">TryoAI</h2>
    <p style="color: #94a3b8; margin-bottom: 24px;">Hello ${userName},</p>
    <p style="color: #f1f5f9; margin-bottom: 16px;">Your ${context} OTP is:</p>
    <div style="background: #1e293b; border: 1px solid #334155; border-radius: 8px; padding: 20px; text-align: center; margin-bottom: 24px;">
      <span style="font-size: 36px; font-weight: bold; letter-spacing: 12px; color: #ec4899;">${otp}</span>
    </div>
    <p style="color: #94a3b8; font-size: 13px;">This OTP is valid for <strong style="color: #f1f5f9;">10 minutes</strong>. Do not share it with anyone.</p>
    <p style="color: #475569; font-size: 12px; margin-top: 24px;">If you didn't request this, please ignore this email.</p>
  </div>
`;

export const sendOTPEmail = async (toEmail, otp, userName = 'User', context = 'Login') => {
  const emailEnabled = process.env.EMAIL_ENABLED === 'true';
  if (!emailEnabled) {
    console.log(`[EMAIL_DISABLED] OTP for ${toEmail} (${context}): ${otp}`);
    return;
  }

  const fromEmail = process.env.BREVO_FROM_EMAIL || process.env.EMAIL_FROM || process.env.EMAIL_USER;
  const fromName = process.env.BREVO_FROM_NAME || process.env.EMAIL_FROM_NAME || 'TryoAI';

  if (!fromEmail) throw new Error('Missing EMAIL_FROM / BREVO_FROM_EMAIL env var');

  const subject = `TryoAI - Your ${context} OTP`;
  const htmlContent = buildOTPEmailHtml(otp, userName, context.toLowerCase());

  // Prefer Brevo when enabled.
  const useBrevo = process.env.USE_BREVO === 'true' && !!process.env.BREVO_API_KEY;
  if (useBrevo) {
    await axios.post(
      'https://api.brevo.com/v3/smtp/email',
      {
        sender: { email: fromEmail, name: fromName },
        to: [{ email: toEmail }],
        subject,
        htmlContent,
      },
      {
        headers: {
          'api-key': process.env.BREVO_API_KEY,
          'content-type': 'application/json',
        },
      }
    );
    return;
  }

  // Fallback to nodemailer (gmail).
  const transporter = nodemailer.createTransport({
    service: 'gmail',
    auth: {
      user: process.env.EMAIL_USER,
      pass: process.env.EMAIL_PASS,
    },
  });

  await transporter.sendMail({
    from: fromEmail,
    to: toEmail,
    subject,
    html: htmlContent,
  });
};