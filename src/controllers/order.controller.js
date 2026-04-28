import Order from '../models/order.model.js';
import { Dress } from '../models/product.model.js';
import Address from '../models/address.model.js';
import Client from '../models/client.model.js';
import Cashfree from '../utils/cashfree.js';

export const getCashfreeConfig = async (req, res) => {
  try {
    const isProduction = process.env.CASHFREE_ENVIRONMENT === 'PROD';
    res.json({
      success: true,
      data: {
        environment: isProduction ? "PRODUCTION" : "SANDBOX",
        clientId: isProduction ? process.env.CASHFREE_CLIENT_ID : process.env.CASHFREE_CLIENT_ID_TEST
      }
    });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const createOrder = async (req, res) => {
  try {
    const { items, totalAmount, addressId } = req.body;
    
    const order = new Order({
      userId: req.user.id,
      clientId: req.clientId,
      items,
      totalAmount,
      shippingAddress: addressId,
      status: 'pending',
      paymentStatus: 'pending'
    });

    const address = await Address.findById(addressId);
    if (!address) return res.status(404).json({ success: false, message: 'Address not found' });

    // 2. Create Cashfree Order
    const cashfreeOrderRequest = {
      order_amount: totalAmount,
      order_currency: "INR",
      customer_details: {
        customer_id: req.user.id.toString(),
        customer_name: address.fullName,
        customer_email: address.email || 'customer@example.com',
        customer_phone: address.mobileNumber
      },
      order_meta: {
        return_url: `${process.env.FRONTEND_URL}/user/dashboard/payment-status?order_id={order_id}`,
        notify_url: `${process.env.BACKEND_URL}/api/clients/${req.clientId}/orders/webhook/cashfree`
      },
      order_note: `Order for ${address.fullName}`
    };

    const cfResponse = await Cashfree.PGCreateOrder(cashfreeOrderRequest);
    const cfData = cfResponse.data;

    order.cashfreeOrderId = cfData.cf_order_id;
    order.paymentSessionId = cfData.payment_session_id;
    order.paymentOrderId = cfData.order_id;

    await order.save();
    
    const backendUrl = process.env.BACKEND_URL || `${req.protocol}://${req.get('host')}`;
    const paymentUrl = `${backendUrl}/api/clients/${req.clientId}/orders/pay/${cfData.payment_session_id}`;

    res.status(201).json({ 
      success: true, 
      data: order,
      paymentSessionId: cfData.payment_session_id,
      orderId: cfData.order_id,
      cfOrderId: cfData.cf_order_id,
      paymentUrl: paymentUrl
    });
  } catch (err) {
    console.error('Cashfree Error:', err.response?.data || err.message);
    res.status(500).json({ success: false, message: err.response?.data?.message || err.message });
  }
};

export const verifyPayment = async (req, res) => {
  try {
    const { order_id } = req.body;
    const response = await Cashfree.PGOrderFetchPayments(order_id);
    const payments = response.data;

    const successfulPayment = payments.find(p => p.payment_status === 'SUCCESS');

    if (successfulPayment) {
      const order = await Order.findOneAndUpdate(
        { paymentOrderId: order_id },
        { paymentStatus: 'paid', status: 'processing' },
        { returnDocument: 'after' }
      );

      if (order) {
        // Reduce quantity for each item
        for (const item of order.items) {
          const product = await Dress.findById(item.productId);
          if (product) {
            const newQty = Math.max(0, product.stockQuantity - item.quantity);
            product.stockQuantity = newQty;
            if (newQty === 0) {
              product.stockStatus = 'out_of_stock';
            }
            await product.save();
          }
        }
      }

      res.json({ success: true, message: 'Payment verified and inventory updated' });
    } else {
      await Order.findOneAndUpdate(
        { paymentOrderId: order_id },
        { paymentStatus: 'failed', status: 'cancelled' }
      );
      res.status(400).json({ success: false, message: 'Payment failed' });
    }
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getMyOrders = async (req, res) => {
  try {
    const orders = await Order.find({ userId: req.user.id, clientId: req.clientId })
      .populate('items.productId')
      .populate('shippingAddress')
      .sort({ createdAt: -1 });
    res.status(200).json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getOrderById = async (req, res) => {
  try {
    const order = await Order.findOne({ _id: req.params.id, userId: req.user.id })
      .populate('items.productId')
      .populate('shippingAddress');
    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }
    res.status(200).json({ success: true, data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const getAllClientOrders = async (req, res) => {
  try {
    const { clientId } = req; // From clientMiddleware
    
    // Safety check: If role is client, ensure they only see their own orders
    if (req.user.role === 'client') {
      const client = await Client.findById(req.user.id);
      if (!client || client.clientId !== clientId) {
        return res.status(403).json({ success: false, message: 'Access denied: You can only view your own orders' });
      }
    }

    const orders = await Order.find({ clientId })
      .populate('userId', 'name email mobileNumber')
      .populate('items.productId')
      .populate('shippingAddress')
      .sort({ createdAt: -1 });
      
    res.status(200).json({ success: true, data: orders });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const updateOrderStatus = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { status, paymentStatus } = req.body;
    
    const updateData = {};
    if (status) updateData.status = status;
    if (paymentStatus) updateData.paymentStatus = paymentStatus;

    const order = await Order.findOneAndUpdate(
      { _id: orderId, clientId: req.clientId },
      updateData,
      { returnDocument: 'after' }
    );

    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });
    
    res.json({ success: true, data: order, message: 'Order updated successfully' });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const cancelOrder = async (req, res) => {
  try {
    const { orderId } = req.params;
    const { reason, message } = req.body;

    const order = await Order.findOne({ _id: orderId, userId: req.user.id });

    if (!order) {
      return res.status(404).json({ success: false, message: 'Order not found' });
    }

    if (order.status === 'cancelled') {
      return res.status(400).json({ success: false, message: 'Order is already cancelled' });
    }

    if (['shipped', 'delivered'].includes(order.status)) {
      return res.status(400).json({ success: false, message: `Cannot cancel order in ${order.status} status` });
    }

    order.status = 'cancelled';
    order.cancellationReason = reason;
    order.cancellationMessage = message;

    // Restore stock
    for (const item of order.items) {
      const product = await Dress.findById(item.productId);
      if (product) {
        product.stockQuantity += item.quantity;
        if (product.stockQuantity > 0) {
          product.stockStatus = 'in_stock';
        }
        await product.save();
      }
    }

    await order.save();

    res.status(200).json({ success: true, message: 'Order cancelled successfully', data: order });
  } catch (err) {
    res.status(500).json({ success: false, message: err.message });
  }
};

export const renderPaymentPage = async (req, res) => {
  const { sessionId } = req.params;
  const isProduction = process.env.CASHFREE_ENVIRONMENT === 'PROD';
  const mode = isProduction ? 'production' : 'sandbox';

  const html = `
    <!DOCTYPE html>
    <html>
      <head>
        <title>Cashfree Payment Checkout</title>
        <script src="https://sdk.cashfree.com/js/v3/cashfree.js"></script>
        <style>
          body { display: flex; flex-direction: column; align-items: center; justify-content: center; height: 100vh; font-family: sans-serif; background: #0f172a; color: white; }
          .loader { border: 4px solid #1e293b; border-top: 4px solid #3b82f6; border-radius: 50%; width: 40px; height: 40px; animate: spin 1s linear infinite; }
          @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
        </style>
      </head>
      <body>
        <div class="loader"></div>
        <p>Initializing Secure Payment Gateway...</p>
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
};
