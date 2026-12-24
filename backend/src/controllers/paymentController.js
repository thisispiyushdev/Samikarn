import Razorpay from 'razorpay';
import crypto from 'crypto';
import dotenv from 'dotenv';
import { supabase } from '../config/supabase.js';

dotenv.config();

let razorpayInstance;

const getRazorpayInstance = () => {
  if (!razorpayInstance) {
    if (!process.env.RAZORPAY_KEY_ID || !process.env.RAZORPAY_KEY_SECRET) {
      throw new Error('Razorpay keys are missing in .env');
    }
    razorpayInstance = new Razorpay({
      key_id: process.env.RAZORPAY_KEY_ID,
      key_secret: process.env.RAZORPAY_KEY_SECRET,
    });
  }
  return razorpayInstance;
};

// @desc    Create a new order & initial donation record
// @route   POST /api/payment/order
// @access  Public
export const createOrder = async (req, res) => {
  try {
    const { amount, name, email, contact, pan_number } = req.body;

    if (!amount || !name || !email || !contact || !pan_number) {
      return res.status(400).json({ success: false, message: 'Missing required fields' });
    }

    const numericAmount = Number(amount);
    if (isNaN(numericAmount) || numericAmount < 1) {
      return res.status(400).json({ success: false, message: 'Invalid donation amount' });
    }

    const options = {
      amount: Math.round(numericAmount * 100), // Amount in paise
      currency: 'INR',
      receipt: `receipt_${Date.now()}`,
    };

    const razorpay = getRazorpayInstance();
    const order = await razorpay.orders.create(options);

    // Save pending donation securely to database
    const { error: dbError } = await supabase.from('donations').insert([{
      razorpay_order_id: order.id,
      name,
      email,
      contact,
      amount: numericAmount,
      pan_number
    }]);

    if (dbError) {
      console.error('Database Error:', dbError);
      return res.status(500).json({ success: false, message: `Database Error: ${dbError.message || 'Failed to save donation'}` });
    }

    res.status(200).json({
      success: true,
      order,
    });
  } catch (error) {
    console.error('Error creating order:', error);
    res.status(500).json({ success: false, message: error.message || 'Something went wrong', error: error.message });
  }
};

// @desc    Get Razorpay Key ID
// @route   GET /api/payment/key
// @access  Public
export const getRazorpayKey = async (req, res) => {
  res.status(200).json({ key: process.env.RAZORPAY_KEY_ID });
};

// @desc    Verify payment signature
// @route   POST /api/payment/verify
// @access  Public
export const verifyPayment = async (req, res) => {
  try {
    const { razorpay_order_id, razorpay_payment_id, razorpay_signature } = req.body;

    const body = razorpay_order_id + '|' + razorpay_payment_id;

    const expectedSignature = crypto
      .createHmac('sha256', process.env.RAZORPAY_KEY_SECRET)
      .update(body.toString())
      .digest('hex');

    const isAuthentic = expectedSignature === razorpay_signature;

    if (isAuthentic) {
      // Payment is verified legally by Razorpay via signature
      // Now securely mark it successful in our database so it cannot be spoofed later!
      const { error: updateError } = await supabase.from('donations')
        .update({ status: 'Successful', razorpay_payment_id })
        .eq('razorpay_order_id', razorpay_order_id);

      if (updateError) {
        console.error('Error updating donation record:', updateError);
        // We still respond OK because user DID pay, our DB just failed to update.
      }

      res.status(200).json({
        success: true,
        message: 'Payment verified successfully',
        paymentId: razorpay_payment_id,
      });
    } else {
      // If signature is invalid, fetch from donations
      const { data: donationData } = await supabase.from('donations')
        .select('*')
        .eq('razorpay_order_id', razorpay_order_id)
        .single();
        
      if (donationData) {
        // Insert into failed_donations
        await supabase.from('failed_donations').insert([{
          razorpay_order_id: donationData.razorpay_order_id,
          name: donationData.name,
          email: donationData.email,
          contact: donationData.contact,
          amount: donationData.amount,
          pan_number: donationData.pan_number,
          reason: 'Invalid signature',
        }]);
        // Delete from donations
        await supabase.from('donations').delete().eq('razorpay_order_id', razorpay_order_id);
      }

      res.status(400).json({
        success: false,
        message: 'Invalid signature',
      });
    }
  } catch (error) {
    console.error('Error verifying payment:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

// @desc    Get all donations
// @route   GET /api/payment/donations
// @access  Private
export const getDonations = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('donations')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching donations:', error);
      return res.status(500).json({ success: false, message: 'Failed to fetch donations' });
    }

    res.status(200).json({ success: true, donations: data });
  } catch (error) {
    console.error('Error fetching donations:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

// @desc    Record failed payment
// @route   POST /api/payment/failure
// @access  Public
export const recordPaymentFailure = async (req, res) => {
  try {
    const { razorpay_order_id, reason } = req.body;
    
    if (!razorpay_order_id) {
      return res.status(400).json({ success: false, message: 'Order ID is required' });
    }

    const { data: donationData } = await supabase.from('donations')
      .select('*')
      .eq('razorpay_order_id', razorpay_order_id)
      .single();

    if (donationData) {
      // Insert into failed_donations
      await supabase.from('failed_donations').insert([{
        razorpay_order_id: donationData.razorpay_order_id,
        name: donationData.name,
        email: donationData.email,
        contact: donationData.contact,
        amount: donationData.amount,
        pan_number: donationData.pan_number,
        reason: reason || 'User closed checkout or payment failed',
      }]);
      // Delete from donations
      await supabase.from('donations').delete().eq('razorpay_order_id', razorpay_order_id);
    }

    res.status(200).json({ success: true, message: 'Failure recorded' });
  } catch (error) {
    console.error('Error recording failure:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

// @desc    Delete a donation record
// @route   DELETE /api/payment/donations/:id
// @access  Private (Admin)
export const deleteDonation = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('donations').delete().eq('id', id);
    if (error) {
      console.error('Error deleting donation:', error);
      return res.status(500).json({ success: false, message: 'Failed to delete donation record' });
    }
    return res.status(200).json({ success: true, message: 'Donation record deleted successfully' });
  } catch (error) {
    console.error('Error deleting donation:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

// @desc    Bulk delete donation records
// @route   POST /api/payment/donations/bulk-delete
// @access  Private (Admin)
export const bulkDeleteDonations = async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(Boolean) : [];
    if (ids.length === 0) {
      return res.status(400).json({ success: false, message: 'No donation records selected' });
    }
    const { error } = await supabase.from('donations').delete().in('id', ids);
    if (error) {
      console.error('Error bulk deleting donations:', error);
      return res.status(500).json({ success: false, message: 'Failed to delete selected records' });
    }
    return res.status(200).json({ success: true, deletedCount: ids.length, message: `${ids.length} donation record(s) deleted` });
  } catch (error) {
    console.error('Error bulk deleting donations:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};
