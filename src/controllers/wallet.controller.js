import CreditPlan from '../models/creditPlan.model.js';
import UserCredit from '../models/userCredit.model.js';
import PlanPurchase from '../models/planPurchase.model.js';
import Client from '../models/client.model.js';
import User from '../models/user.model.js';
import Cashfree from '../utils/cashfree.js';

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
      { new: true }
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

    // Create a unique order ID for Cashfree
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
      order_note: `Purchase of ${plan.name} (${plan.credits} credits)`
    };

    const cfResponse = await Cashfree.PGCreateOrder(cashfreeOrderRequest);
    const cfData = cfResponse.data;

    // Create plan purchase record
    const purchase = await PlanPurchase.create({
      userId: req.user.id,
      clientId: req.clientId,
      planId: plan._id,
      amount: plan.price,
      creditsAdded: plan.credits,
      paymentStatus: 'pending',
      transactionId: cfData.order_id
    });

    res.json({
      success: true,
      paymentSessionId: cfData.payment_session_id,
      orderId: cfData.order_id
    });
  } catch (err) {
    console.error('Plan Purchase Error:', err.response?.data || err.message);
    res.status(500).json({ success: false, message: err.response?.data?.message || err.message });
  }
};

export const verifyPlanPayment = async (req, res) => {
  try {
    const { order_id } = req.body;
    const response = await Cashfree.PGOrderFetchPayments(order_id);
    const payments = response.data;

    const successfulPayment = payments.find(p => p.payment_status === 'SUCCESS');

    if (successfulPayment) {
      // Only update if current status is 'pending' to avoid duplicate credits
      const purchase = await PlanPurchase.findOneAndUpdate(
        { transactionId: order_id, paymentStatus: 'pending' },
        { paymentStatus: 'completed' },
        { new: true }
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
          { upsert: true, new: true }
        );
        return res.json({ success: true, message: 'Payment verified and credits added' });
      } else {
        // If purchase not found with 'pending' status, check if it's already 'completed'
        const alreadyCompleted = await PlanPurchase.findOne({ transactionId: order_id, paymentStatus: 'completed' });
        if (alreadyCompleted) {
          return res.json({ success: true, message: 'Payment already verified' });
        }
      }
    } else {
      await PlanPurchase.findOneAndUpdate(
        { transactionId: order_id, paymentStatus: 'pending' },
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
    const history = await PlanPurchase.find({ 
      userId: req.user.id, 
      clientId: req.clientId,
      paymentStatus: { $in: ['completed', 'failed'] }
    })
    .populate('planId', 'name')
    .sort({ createdAt: -1 });

    res.json({ 
      success: true, 
      balance: balance?.availableCredits || 0,
      history 
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};
