import axios from 'axios';

/**
 * Sends an SMS OTP using Gupshup Enterprise API (GET Method)
 * @param {string} phoneNumber - Recipient's phone number with country code (e.g., "918726600653")
 * @param {string} otpCode - The 4 or 6 digit OTP to send
 */
export const sendSMSOTP = async (phoneNumber, otpCode) => {
  const isEnabled = process.env.SMS_ENABLED === 'true';
  
  if (!isEnabled) {
    console.log(`[SMS_DISABLED] OTP for ${phoneNumber}: ${otpCode}`);
    return;
  }

  const userId = process.env.GUPSHUP_USER_ID;
  const password = process.env.GUPSHUP_PASSWORD;
  const senderMask = process.env.GUPSHUP_SENDER_MASK || 'MOBISL';
  const principalEntityId = process.env.GUPSHUP_PRINCIPAL_ENTITY_ID;
  const baseUrl = process.env.GUPSHUP_API_URL || 'https://enterprise.smsgupshup.com/GatewayAPI/rest';
  const dltTemplateId = process.env.GUPSHUP_DLT_TEMPLATE_ID; // Optional but recommended for DLT

  if (!userId || !password) {
    console.error('Gupshup SMS credentials missing in .env');
    throw new Error('Gupshup SMS configuration missing');
  }

  // Double check phone format: Gupshup expects country code (91) + number.
  let formattedPhone = phoneNumber.replace(/\D/g, '');
  if (formattedPhone.length === 10) {
    formattedPhone = '91' + formattedPhone;
  }

  // Template message (Ensure this matches your DLT approved template)
  const message = `Your OTP for login is ${otpCode}. - ${senderMask}`;

  try {
    const params = {
      method: 'sendMessage',
      send_to: formattedPhone,
      msg: message,
      msg_type: 'TEXT',
      userid: userId,
      password: password,
      auth_scheme: 'plain',
      v: '1.1',
      format: 'text',
      principal_entity_id: principalEntityId, // DLT Requirement
    };

    // If DLT Template ID is available, add it.
    if (dltTemplateId) {
      params.dlt_template_id = dltTemplateId;
    }

    const response = await axios.get(baseUrl, { params });

    // Gupshup usually returns "success | 919876543210 | msgId" or "error | ID | msg"
    if (response.data && response.data.toLowerCase().includes('success')) {
      console.log(`Gupshup SMS sent successfully to ${formattedPhone}`);
      return response.data;
    } else {
      console.error('Gupshup API Response Error:', response.data);
      throw new Error(`Gupshup API returned: ${response.data}`);
    }
  } catch (error) {
    const errorMessage = error.response?.data || error.message;
    console.error('Gupshup SMS Error:', errorMessage);
    throw new Error(`SMS Send Failed: ${errorMessage}`);
  }
};
