import 'dotenv/config';
import { sendWhatsAppOTP } from '../src/utils/whatsappService.js';

const test = async () => {
  const phoneNumber = '918726600653'; // Country code included as required by Meta API
  const otpCode = Math.floor(100000 + Math.random() * 900000).toString(); // Random 6 digit OTP

  console.log(`Sending WhatsApp OTP to ${phoneNumber}...`);
  console.log(`OTP Code: ${otpCode}`);

  try {
    const result = await sendWhatsAppOTP(phoneNumber, otpCode);
    console.log('--- SUCCESS ---');
    console.log('Result:', JSON.stringify(result, null, 2));
    console.log('Check your WhatsApp!');
  } catch (error) {
    console.error('--- FAILED ---');
    console.error('Error Message:', error.message);
    process.exit(1);
  }
};

test();
