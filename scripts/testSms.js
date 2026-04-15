import 'dotenv/config';
import { sendSMSOTP } from '../src/utils/smsService.js';

const test = async () => {
  const phoneNumber = '918726600653'; // Testing number
  const otpCode = Math.floor(1000 + Math.random() * 9000).toString(); // 4-digit OTP for SMS usually

  console.log(`Sending Gupshup SMS OTP to ${phoneNumber}...`);
  console.log(`OTP Code: ${otpCode}`);

  try {
    const result = await sendSMSOTP(phoneNumber, otpCode);
    console.log('--- SUCCESS ---');
    console.log('API Response:', result);
    console.log('Check your phone for SMS!');
  } catch (error) {
    console.error('--- FAILED ---');
    console.error('Error Message:', error.message);
    process.exit(1);
  }
};

test();
