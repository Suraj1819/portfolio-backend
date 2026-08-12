import { Contact } from "../models/contact.models.js";

// ✅ Submit Contact Form
export const sendMessage = async (req, res) => {
  try {
    console.log('📩 Request Body:', req.body);
    
    const { name, phone, email, company, service, budget, studio, message } = req.body;

    // ✅ Detailed Validation with specific errors
    const errors = [];
    
    if (!name?.trim()) errors.push({ field: 'name', message: 'Name is required' });
    if (!phone?.trim()) errors.push({ field: 'phone', message: 'Phone is required' });
    if (!email?.trim()) errors.push({ field: 'email', message: 'Email is required' });
    if (!company?.trim()) errors.push({ field: 'company', message: 'Company is required' });
    if (!service?.trim()) errors.push({ field: 'service', message: 'Service is required' });
    if (!budget?.trim()) errors.push({ field: 'budget', message: 'Budget is required' });
    if (!studio?.trim()) errors.push({ field: 'studio', message: 'Studio is required' });
    if (!message?.trim()) errors.push({ field: 'message', message: 'Message is required' });

    if (errors.length > 0) {
      return res.status(400).json({
        success: false,
        message: 'Validation failed',
        errors: errors
      });
    }

    // ✅ Check duplicate email
    const existingContact = await Contact.findOne({ 
      email: email.toLowerCase().trim() 
    });
    
    if (existingContact) {
      return res.status(400).json({
        success: false,
        message: 'This email has already been submitted',
        errors: [{ field: 'email', message: 'Email already exists' }]
      });
    }

    // ✅ Clean data
    const cleanData = {
      name: name.trim(),
      phone: phone.trim(),
      email: email.toLowerCase().trim(),
      company: company.trim(),
      service: service.trim(),
      budget: budget.trim(),
      studio: studio.trim(),
      message: message.trim(),
    };

    // ✅ Save
    const newContact = new Contact(cleanData);
    await newContact.save();

    console.log(`✅ New enquiry saved: ${newContact.name} - ${newContact.email}`);

    return res.status(201).json({
      success: true,
      message: "Thank you! We'll get back to you within 24 hours.",
      data: {
        id: newContact._id,
        name: newContact.name,
        email: newContact.email,
        createdAt: newContact.createdAt
      }
    });

  } catch (error) {
    console.error("❌ Contact Form Error:", error);
    
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "This email has already been submitted",
        errors: [{ field: 'email', message: 'Email already exists' }]
      });
    }

    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => ({
        field: err.path,
        message: err.message
      }));
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: errors
      });
    }

    return res.status(500).json({
      success: false,
      message: error.message || "Something went wrong. Please try again later."
    });
  }
};

// ✅ Get all messages
export const getAllMessages = async (req, res) => {
  try {
    const messages = await Contact.find().sort({ createdAt: -1 });
    return res.json({
      success: true,
      count: messages.length,
      data: messages
    });
  } catch (error) {
    console.error("❌ Get All Messages Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch messages"
    });
  }
};

// ✅ Get single message
export const getMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const message = await Contact.findById(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found"
      });
    }
    return res.json({
      success: true,
      data: message
    });
  } catch (error) {
    console.error("❌ Get Message Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch message"
    });
  }
};

// ✅ Update status
export const updateMessageStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    const validStatuses = ['new', 'read', 'replied', 'archived'];
    if (!status || !validStatuses.includes(status)) {
      return res.status(400).json({
        success: false,
        message: `Invalid status. Allowed: ${validStatuses.join(', ')}`
      });
    }

    const message = await Contact.findByIdAndUpdate(
      id, 
      { status }, 
      { new: true, runValidators: true }
    );
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found"
      });
    }

    return res.json({
      success: true,
      message: "Status updated successfully",
      data: message
    });
  } catch (error) {
    console.error("❌ Update Status Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to update status"
    });
  }
};

// ✅ Delete message
export const deleteMessage = async (req, res) => {
  try {
    const { id } = req.params;
    const message = await Contact.findByIdAndDelete(id);
    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found"
      });
    }
    return res.json({
      success: true,
      message: "Message deleted successfully"
    });
  } catch (error) {
    console.error("❌ Delete Message Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete message"
    });
  }
};

// ✅ Dashboard stats
export const getDashboardStats = async (req, res) => {
  try {
    const [total, unread, read, replied, archived] = await Promise.all([
      Contact.countDocuments(),
      Contact.countDocuments({ status: 'new' }),
      Contact.countDocuments({ status: 'read' }),
      Contact.countDocuments({ status: 'replied' }),
      Contact.countDocuments({ status: 'archived' })
    ]);

    return res.json({
      success: true,
      data: {
        total,
        unread,
        read,
        replied,
        archived
      }
    });
  } catch (error) {
    console.error("❌ Dashboard Stats Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch stats"
    });
  }
};