import CreditPlan from '../models/creditPlan.model.js';
import UserCredit from '../models/userCredit.model.js';
import PlanPurchase from '../models/planPurchase.model.js';
import Client from '../models/client.model.js';
import User from '../models/user.model.js';
import Cashfree from '../utils/cashfree.js';
import CreditCharge from '../models/creditCharge.model.js';
import CreditUsage from '../models/creditUsage.model.js';
import axios from 'axios';
// --- Credit Plans CRUD ---
export const getCreditPlans = async (req, res) => {
  try {
    const plans = await CreditPlan.find({ clientId: req.clientId });
    res.json({ success: true, data: plans });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createCreditPlan = async (req, res) => {
  try {
    const { name, credits, price, description } = req.body;
    const plan = await CreditPlan.create({
      clientId: req.clientId,
      name, credits, price, description
    });
    res.json({ success: true, data: plan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateCreditPlan = async (req, res) => {
  try {
    const { id } = req.params;
    const plan = await CreditPlan.findOneAndUpdate(
      { _id: id, clientId: req.clientId },
      req.body,
      { returnDocument: 'after' }
    );
    res.json({ success: true, data: plan });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deleteCreditPlan = async (req, res) => {
  try {
    const { id } = req.params;
    await CreditPlan.findOneAndDelete({ _id: id, clientId: req.clientId });
    res.json({ success: true, message: 'Plan deleted' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// --- User Balances ---
export const getUserBalances = async (req, res) => {
  try {
    const balances = await UserCredit.find({ clientId: req.clientId })
      .populate('userId', 'name email mobileNumber');
    res.json({ success: true, data: balances });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

// --- Purchase History ---
export const getPurchaseHistory = async (req, res) => {
  try {
    const { status, search } = req.query;
    let query = { clientId: req.clientId };

    if (status && status !== 'all') {
      query.paymentStatus = status;
    }

    if (search) {
      // Find users matching the search string
      const matchingUsers = await User.find({ 
        clientId: req.clientId,
        name: { $regex: search, $options: 'i' } 
      }).select('_id');
      const userIds = matchingUsers.map(u => u._id);
      query.userId = { $in: userIds };
    }

    const history = await PlanPurchase.find(query)
      .populate('userId', 'name email')
      .populate('planId', 'name')
      .sort({ createdAt: -1 });
    res.json({ success: true, data: history });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
// --- Plan Purchases ---
export const purchaseCreditPlan = async (req, res) => {
  try {
    const { planId } = req.body;
    const plan = await CreditPlan.findById(planId);
    if (!plan) return res.status(404).json({ success: false, message: 'Plan not found' });

    const user = await User.findById(req.user.id);
    if (!user) return res.status(404).json({ success: false, message: 'User not found' });

    const isProduction = process.env.CASHFREE_ENVIRONMENT === 'PROD';
    const cfClientId = isProduction ? process.env.CASHFREE_CLIENT_ID : process.env.CASHFREE_CLIENT_ID_TEST;
    const cfSecretKey = isProduction ? process.env.CASHFREE_SECRET_KEY : process.env.CASHFREE_SECRET_KEY_TEST;
    const cfBaseUrl = isProduction ? "https://api.cashfree.com/pg" : "https://sandbox.cashfree.com/pg";
    const paymentOrderId = `plan_${Date.now()}_${req.user.id.toString().slice(-4)}`;

    const cashfreeOrderRequest = {
      order_amount: plan.price,
      order_currency: "INR",
      order_id: paymentOrderId,
      customer_details: {
        customer_id: req.user.id.toString(),
        customer_name: user.name || 'Customer',
        customer_email: user.email || 'customer@example.com',
        customer_phone: user.mobileNo ? user.mobileNo.replace(/\D/g, '').slice(-10) : '9999999999'
      },
      order_meta: {
        return_url: `${process.env.FRONTEND_URL}/user/dashboard/payment-status?order_id={order_id}&type=plan`,
      },
      order_note: `Purchase of ${plan.name} (${plan.credits} credits)`,
      payment_link: true
    };

    const cfResponse = await axios.post(`${cfBaseUrl}/orders`, cashfreeOrderRequest, {
      headers: {
        'x-client-id': cfClientId,
        'x-client-secret': cfSecretKey,
        'x-api-version': '2023-08-01',
        'Content-Type': 'application/json'
      }
    });

    const cfData = cfResponse.data;

    // Create plan purchase record
    const purchase = await PlanPurchase.create({
      userId: req.user.id,
      clientId: req.clientId,
      planId: plan._id,
      amount: plan.price,
      creditsAdded: plan.credits,
      paymentStatus: 'pending',
      transactionId: cfData.order_id,
      cfOrderId: cfData.cf_order_id
    });

    res.json({
      success: true,
      paymentSessionId: cfData.payment_session_id,
      orderId: cfData.order_id,
      cfOrderId: cfData.cf_order_id,
      paymentUrl: `${process.env.BACKEND_URL}/api/clients/${req.clientId}/wallet-mgmt/pay/${cfData.payment_session_id}`
    });
  } catch (err) {
    console.error('Plan Purchase Error:', err.response?.data || err.message);
    res.status(500).json({ success: false, message: err.response?.data?.message || err.message });
  }
};

export const verifyPlanPayment = async (req, res) => {
  try {
    const { order_id, orderId, cfOrderId } = req.body;
    const targetOrderId = orderId || order_id || cfOrderId;

    if (!targetOrderId) {
      return res.status(400).json({ success: false, message: 'Order ID is required' });
    }

    const response = await Cashfree.PGOrderFetchPayments(targetOrderId);
    const payments = response.data;

    const successfulPayment = payments.find(p => p.payment_status === 'SUCCESS');

    if (successfulPayment) {
      // Only update if current status is 'pending' to avoid duplicate credits
      const purchase = await PlanPurchase.findOneAndUpdate(
        { 
          $or: [{ transactionId: targetOrderId }, { cfOrderId: targetOrderId }], 
          paymentStatus: 'pending' 
        },
        { paymentStatus: 'completed' },
        { returnDocument: 'after' }
      );

      if (purchase) {
        // Add credits to user's wallet
        await UserCredit.findOneAndUpdate(
          { userId: purchase.userId, clientId: purchase.clientId },
          { 
            $inc: { 
              availableCredits: purchase.creditsAdded,
              totalPurchased: purchase.creditsAdded
            } 
          },
          { upsert: true, returnDocument: 'after' }
        );
        return res.json({ success: true, message: 'Payment verified and credits added' });
      } else {
        // If purchase not found with 'pending' status, check if it's already 'completed'
        const alreadyCompleted = await PlanPurchase.findOne({ 
          $or: [{ transactionId: targetOrderId }, { cfOrderId: targetOrderId }], 
          paymentStatus: 'completed' 
        });
        if (alreadyCompleted) {
          return res.json({ success: true, message: 'Payment already verified' });
        }
      }
    } else {
      await PlanPurchase.findOneAndUpdate(
        { 
          $or: [{ transactionId: targetOrderId }, { cfOrderId: targetOrderId }], 
          paymentStatus: 'pending' 
        },
        { paymentStatus: 'failed' }
      );
      return res.status(400).json({ success: false, message: 'Payment failed' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
export const getUserWallet = async (req, res) => {
  try {
    const balance = await UserCredit.findOne({ userId: req.user.id, clientId: req.clientId });
    
    const purchases = await PlanPurchase.find({ 
      userId: req.user.id, 
      clientId: req.clientId,
      paymentStatus: { $in: ['completed', 'failed'] }
    }).populate('planId', 'name');

    const usage = await CreditUsage.find({
      userId: req.user.id,
      clientId: req.clientId
    }).populate('details.productId', 'name');

    // Combine and sort by date
    const history = [
      ...purchases.map(p => ({
        _id: p._id,
        type: 'purchase',
        name: p.planId?.name || 'Credit Purchase',
        amount: p.amount,
        credits: p.creditsAdded,
        status: p.paymentStatus,
        createdAt: p.createdAt
      })),
      ...usage.map(u => ({
        _id: u._id,
        type: 'usage',
        name: u.type === 'image_generation' ? 'Image Generation' : 'Video Generation',
        amount: 0,
        credits: -u.creditsSpent,
        status: 'completed',
        createdAt: u.createdAt,
        details: u.details
      }))
    ].sort((a, b) => new Date(b.createdAt) - new Date(a.createdAt));

    res.json({ 
      success: true, 
      balance: balance?.availableCredits || 0,
      history 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const deductUserCreditsInternal = async ({ type, duration, productId, userId, clientId }) => {
  // 1. Get client charges
  let charges = await CreditCharge.findOne({ clientId });
  if (!charges) charges = { imageCharge: 10, videoCharge: 50 }; // defaults

  let cost = 0;
  if (type === 'image') {
    cost = charges.imageCharge;
  } else if (type === 'video') {
    const sec = duration || 1;
    cost = charges.videoCharge * sec;
  } else {
    throw new Error('Invalid generation type');
  }

  // 2. Check user balance
  const userCredit = await UserCredit.findOne({ userId, clientId });
  if (!userCredit || userCredit.availableCredits < cost) {
    throw new Error('Insufficient credits');
  }

  // 3. Deduct credits
  userCredit.availableCredits -= cost;
  await userCredit.save();

  // 4. Record usage
  await CreditUsage.create({
    userId,
    clientId,
    type: type === 'image' ? 'image_generation' : 'video_generation',
    creditsSpent: cost,
    details: {
      productId,
      videoDuration: type === 'video' ? duration : undefined
    }
  });

  return { cost, remainingBalance: userCredit.availableCredits };
};

export const deductCredits = async (req, res) => {
  try {
    const { type, duration, productId } = req.body;
    const userId = req.user.id;
    const clientId = req.clientId;

    const result = await deductUserCreditsInternal({ type, duration, productId, userId, clientId });

    res.json({ 
      success: true, 
      message: `${result.cost} credits deducted`,
      remainingBalance: result.remainingBalance
    });
  } catch (err) {
    res.status(err.message === 'Insufficient credits' ? 400 : 500).json({ success: false, message: err.message });
  }
};

export const getCreditCharges = async (req, res) => {
  try {
    let charges = await CreditCharge.findOne({ clientId: req.clientId });
    if (!charges) {
      charges = await CreditCharge.create({ clientId: req.clientId });
    }
    res.json({ success: true, data: charges });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateCreditCharges = async (req, res) => {
  try {
    const { imageCharge, videoCharge } = req.body;
    const charges = await CreditCharge.findOneAndUpdate(
      { clientId: req.clientId },
      { imageCharge, videoCharge },
      { returnDocument: 'after', upsert: true }
    );
    res.json({ success: true, data: charges });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
export const renderCheckoutPage = async (req, res) => {
  try {
    const { sessionId } = req.params;
    const isProduction = process.env.CASHFREE_ENVIRONMENT === 'PROD';
    const mode = isProduction ? 'production' : 'sandbox';

    const html = `
    <!DOCTYPE html>
    <html lang="en">
    <head>
        <meta charset="UTF-8">
        <meta name="viewport" content="width=device-width, initial-scale=1.0">
        <title>Cashfree Checkout</title>
        <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
        <style>
            body { font-family: sans-serif; display: flex; justify-content: center; align-items: center; height: 100vh; margin: 0; background-color: #f4f7f6; }
            .loader { border: 4px solid #f3f3f3; border-top: 4px solid #3498db; border-radius: 50%; width: 40px; height: 40px; animation: spin 2s linear infinite; }
            @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
            .container { text-align: center; }
        </style>
    </head>
    <body>
        <div class="container">
            <div class="loader"></div>
            <p>Redirecting to secure payment gateway...</p>
        </div>
        <script>
            const cashfree = Cashfree({ mode: "${mode}" });
            cashfree.checkout({
                paymentSessionId: "${sessionId}",
                redirectTarget: "_self"
            });
        </script>
    </body>
    </html>
    `;

    res.send(html);
  } catch (err) {
    res.status(500).send("Error loading checkout page: " + err.message);
  }
};
