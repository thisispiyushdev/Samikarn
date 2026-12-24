import { supabase } from '../config/supabase.js';
import nodemailer from 'nodemailer';

export const submitContactForm = async (req, res) => {
  try {
    const { firstName, lastName, email, phone, message } = req.body;
    const fullName = `${firstName} ${lastName}`;

    // 1. Save to Database (Supabase)
    const { error: dbError } = await supabase.from('contacts').insert([{
      name: fullName,
      email,
      subject: 'Contact Form Submission',
      message: phone ? `Phone: ${phone}\n\n${message}` : message,
    }]);

    if (dbError) {
      console.error('Supabase Error:', dbError);
      return res.status(500).json({ success: false, message: 'Database Error. Please try again later.' });
    }

    // 2. Configure Email Transporter
    const transporter = nodemailer.createTransport({
      service: 'gmail',
      auth: {
        user: process.env.EMAIL_USER, 
        pass: process.env.EMAIL_PASS, 
      },
    });

    // 3. Email to Admin
    const adminMailOptions = {
      from: process.env.EMAIL_USER,
      to: process.env.ADMIN_EMAIL || process.env.EMAIL_USER,
      subject: `New Contact Request from ${fullName}`,
      text: `
        You have received a new message from the contact form.
        
        Name: ${fullName}
        Email: ${email}
        Phone: ${phone}
        
        Message:
        ${message}
      `,
    };

    // 4. Email to User (Auto-reply)
    const userMailOptions = {
      from: process.env.EMAIL_USER,
      to: email,
      subject: 'Thank you for contacting Samikaran',
      text: `
        Dear ${firstName},
        
        Thank you for reaching out to Samikaran. We have received your message and will get back to you shortly.
        
        Best Regards,
        Team Samikaran
      `,
    };

    try {
      if (process.env.EMAIL_USER && process.env.EMAIL_PASS) {
        // Fire and forget email sending to not block the API response
        Promise.all([
          transporter.sendMail(adminMailOptions),
          transporter.sendMail(userMailOptions)
        ])
        .then(() => console.log('Emails sent successfully in the background'))
        .catch(emailError => console.error('Email sending failed in background:', emailError));
      } else {
        console.log('Skipping email sending: Missing EMAIL_USER or EMAIL_PASS in .env');
      }
    } catch (error) {
      console.error('Error dispatching emails:', error);
    }

    res.status(201).json({ success: true, message: 'Message sent successfully!' });

  } catch (error) {
    console.error('Contact Form Error:', error);
    res.status(500).json({ success: false, message: 'Server Error. Please try again later.' });
  }
};

// @desc    Get all contact messages
// @route   GET /api/contact
// @access  Private
export const getContacts = async (req, res) => {
  try {
    const { data, error } = await supabase
      .from('contacts')
      .select('*')
      .order('created_at', { ascending: false });

    if (error) {
      console.error('Error fetching contacts:', error);
      return res.status(500).json({ success: false, message: 'Failed to fetch contacts' });
    }

    res.status(200).json({ success: true, contacts: data });
  } catch (error) {
    console.error('Error fetching contacts:', error);
    res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

// @desc    Add automated test contact data
// @route   POST /api/contact/test-cron
// @access  Public
export const addTestContact = async (req, res) => {
  try {
    const { error: dbError } = await supabase.from('contacts').insert([{
      name: 'System Test User',
      email: 'test@system.local',
      subject: 'Automated 5-day Test',
      message: 'This is an automatically generated test data for monitoring purposes.',
    }]);

    if (dbError) {
      console.error('Supabase Error:', dbError);
      return res.status(500).json({ success: false, message: 'Database Error. Please try again later.' });
    }

    res.status(201).json({ success: true, message: 'Test contact data added successfully!' });
  } catch (error) {
    console.error('Test Contact Error:', error);
    res.status(500).json({ success: false, message: 'Server Error. Please try again later.' });
  }
};

// @desc    Test submission from browser using GET request
// @route   GET /api/contact/test-submit
// @access  Public
export const testSubmitFromBrowser = async (req, res) => {
  req.body = {
    firstName: req.query.firstName || 'Browser',
    lastName: req.query.lastName || 'Test',
    email: req.query.email || 'test@browser.com',
    phone: req.query.phone || '0000000000',
    message: req.query.message || 'This is an automated test message from the browser URL.'
  };
  
  // Call the actual submit function
  return submitContactForm(req, res);
};

// @desc    Delete a contact message
// @route   DELETE /api/contact/:id
// @access  Private (Admin)
export const deleteContact = async (req, res) => {
  try {
    const { id } = req.params;
    const { error } = await supabase.from('contacts').delete().eq('id', id);
    if (error) {
      console.error('Error deleting contact:', error);
      return res.status(500).json({ success: false, message: 'Failed to delete message' });
    }
    return res.status(200).json({ success: true, message: 'Message deleted successfully' });
  } catch (error) {
    console.error('Error deleting contact:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};

// @desc    Bulk delete contact messages
// @route   POST /api/contact/bulk-delete
// @access  Private (Admin)
export const bulkDeleteContacts = async (req, res) => {
  try {
    const ids = Array.isArray(req.body?.ids) ? req.body.ids.filter(Boolean) : [];
    if (ids.length === 0) {
      return res.status(400).json({ success: false, message: 'No messages selected' });
    }
    const { error } = await supabase.from('contacts').delete().in('id', ids);
    if (error) {
      console.error('Error bulk deleting contacts:', error);
      return res.status(500).json({ success: false, message: 'Failed to delete selected messages' });
    }
    return res.status(200).json({ success: true, deletedCount: ids.length, message: `${ids.length} message(s) deleted` });
  } catch (error) {
    console.error('Error bulk deleting contacts:', error);
    return res.status(500).json({ success: false, message: 'Internal Server Error' });
  }
};
