import axios from 'axios';

/**
 * Sends a WhatsApp OTP using Meta Graph API (Facebook Business API)
 * @param {string} phoneNumber - Recipient's phone number with country code (e.g., "919876543210")
 * @param {string} otpCode - The 4 or 6 digit OTP to send
 */
export const sendWhatsAppOTP = async (phoneNumber, otpCode) => {
  const isEnabled = process.env.WHATSAPP_ENABLED === 'true' && process.env.USE_WHATSAPP === 'true';
  
  if (!isEnabled) {
    console.log(`[WHATSAPP_DISABLED] OTP for ${phoneNumber}: ${otpCode}`);
    return;
  }

  const phoneId = process.env.WHATSAPP_PHONE_NUMBER_ID;
  const accessToken = process.env.WHATSAPP_ACCESS_TOKEN;
  const templateName = process.env.WHATSAPP_TEMPLATE_NAME || 'otp_verification';
  const languageCode = process.env.WHATSAPP_TEMPLATE_LANGUAGE || 'en_US';
  const apiVersion = process.env.WHATSAPP_GRAPH_VERSION || 'v19.0';

  if (!phoneId || !accessToken) {
    console.error('WhatsApp API credentials missing in .env');
    throw new Error('WhatsApp API configuration missing');
  }

  const url = `https://graph.facebook.com/${apiVersion}/${phoneId}/messages`;

  // Standard Meta Template Payload for OTP
  const payload = {
    messaging_product: 'whatsapp',
    recipient_type: 'individual',
    to: phoneNumber,
    type: 'template',
    template: {
      name: templateName,
      language: {
        code: languageCode,
      },
      components: [
        {
          type: 'body',
          parameters: [
            {
              type: 'text',
              text: otpCode,
            },
          ],
        },
        {
          type: 'button',
          sub_type: 'url',
          index: '0',
          parameters: [
            {
              type: 'text',
              text: otpCode,
            },
          ],
        },
      ],
    },
  };

  try {
    const response = await axios.post(url, payload, {
      headers: {
        Authorization: `Bearer ${accessToken}`,
        'Content-Type': 'application/json',
      },
    });

    if (response.data && response.data.messages) {
      console.log(`WhatsApp OTP sent successfully to ${phoneNumber}`);
      return response.data;
    } else {
      throw new Error('Unexpected response format from WhatsApp API');
    }
  } catch (error) {
    const errorMessage = error.response?.data?.error?.message || error.message;
    console.error('WhatsApp API Error:', errorMessage);
    throw new Error(`WhatsApp Send Failed: ${errorMessage}`);
  }
};
