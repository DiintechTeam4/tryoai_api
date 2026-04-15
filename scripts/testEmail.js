import dotenv from 'dotenv';
dotenv.config();
import nodemailer from 'nodemailer';

const TO_EMAIL = 'krishanrovji@gmail.com';

console.log('\n📧 Email Config Check');
console.log('─────────────────────────────');
console.log('EMAIL_USER  :', process.env.EMAIL_USER);
console.log('EMAIL_PASS  :', process.env.EMAIL_PASS ? `${'*'.repeat(process.env.EMAIL_PASS.length)} (${process.env.EMAIL_PASS.length} chars)` : '❌ NOT SET');
console.log('EMAIL_FROM  :', process.env.EMAIL_FROM);
console.log('─────────────────────────────\n');

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: {
    user: process.env.EMAIL_USER,
    pass: process.env.EMAIL_PASS,
  },
});

// Step 1: SMTP verify
console.log('🔄 SMTP connection check...');
try {
  await transporter.verify();
  console.log('✅ SMTP connection OK\n');
} catch (err) {
  console.log('❌ SMTP Failed:', err.message);
  console.log('\n💡 Fix: Gmail App Password generate karo');
  console.log('   👉 https://myaccount.google.com/apppasswords');
  console.log('   → App name: TryoAI → Create → 16-char password .env mein daalo\n');
  process.exit(1);
}

// Step 2: Send test email
console.log(`🔄 Sending test email to ${TO_EMAIL}...`);
try {
  const otp = Math.floor(100000 + Math.random() * 900000).toString();
  const info = await transporter.sendMail({
    from: process.env.EMAIL_FROM,
    to: TO_EMAIL,
    subject: 'TryoAI - Email Test',
    html: `
      <div style="font-family:Arial,sans-serif;max-width:480px;margin:0 auto;background:#0f172a;color:#f1f5f9;padding:32px;border-radius:12px;">
        <h2 style="color:#ec4899;margin-bottom:8px;">TryoAI</h2>
        <p style="color:#94a3b8;margin-bottom:24px;">Email service is working correctly!</p>
        <p style="color:#f1f5f9;margin-bottom:16px;">Sample OTP:</p>
        <div style="background:#1e293b;border:1px solid #334155;border-radius:8px;padding:20px;text-align:center;margin-bottom:24px;">
          <span style="font-size:36px;font-weight:bold;letter-spacing:12px;color:#ec4899;">${otp}</span>
        </div>
        <p style="color:#94a3b8;font-size:13px;">This is a test email. OTP valid for 10 minutes.</p>
      </div>
    `,
  });
  console.log('✅ Email sent successfully!');
  console.log('   Message ID:', info.messageId);
  console.log(`   To: ${TO_EMAIL}`);
  console.log(`   Sample OTP was: ${otp}`);
} catch (err) {
  console.log('❌ Send failed:', err.message);
}
