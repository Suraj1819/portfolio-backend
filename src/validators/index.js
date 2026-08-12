import { Contact } from "../models/contact.models.js";
import mongoose from "mongoose";

// ============================================
// PUBLIC - Submit Contact Form
// ============================================
// @desc    Submit contact form
// @route   POST /api/v1/contact/send
// @access  Public
export const sendMessage = async (req, res) => {
  try {
    const { name, phone, email, company, service, budget, studio, message } = req.body;

    // Validation - Check if all fields exist
    if (!name || !phone || !email || !company || !service || !budget || !studio || !message) {
      return res.status(400).json({
        success: false,
        message: "All fields are required"
      });
    }

    // Check for duplicate submission (same email in last 5 minutes)
    const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
    const duplicateCheck = await Contact.findOne({
      email: email.toLowerCase().trim(),
      createdAt: { $gte: fiveMinutesAgo }
    });

    if (duplicateCheck) {
      return res.status(429).json({
        success: false,
        message: "Duplicate submission detected. Please wait 5 minutes before trying again."
      });
    }

    // Save to MongoDB
    const newContact = new Contact({
      name: name.trim(),
      phone: phone.trim(),
      email: email.toLowerCase().trim(),
      company: company.trim(),
      service: service.trim(),
      budget: budget.trim(),
      studio: studio.trim(),
      message: message.trim(),
      status: 'new'
    });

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

    // Handle duplicate key error (email unique)
    if (error.code === 11000) {
      return res.status(400).json({
        success: false,
        message: "This email has already been submitted"
      });
    }

    // Handle validation errors
    if (error.name === 'ValidationError') {
      const errors = Object.values(error.errors).map(err => err.message);
      return res.status(400).json({
        success: false,
        message: "Validation failed",
        errors: errors
      });
    }

    // Generic error
    return res.status(500).json({
      success: false,
      message: "Something went wrong. Please try again later."
    });
  }
};

// ============================================
// ADMIN - Get All Messages
// ============================================
// @desc    Get all messages (Admin)
// @route   GET /api/v1/contact/messages
// @access  Private/Admin
export const getAllMessages = async (req, res) => {
  try {
    const { page = 1, limit = 10, status, search } = req.query;
    
    const query = {};
    if (status) query.status = status;
    
    if (search) {
      query.$or = [
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { company: { $regex: search, $options: 'i' } }
      ];
    }

    const skip = (parseInt(page) - 1) * parseInt(limit);
    const limitNum = parseInt(limit);

    const [messages, total] = await Promise.all([
      Contact.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limitNum),
      Contact.countDocuments(query)
    ]);

    return res.json({
      success: true,
      data: messages,
      pagination: {
        page: parseInt(page),
        limit: limitNum,
        total,
        pages: Math.ceil(total / limitNum)
      }
    });

  } catch (error) {
    console.error("❌ Get All Messages Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to fetch messages"
    });
  }
};

// ============================================
// ADMIN - Get Single Message
// ============================================
// @desc    Get single message (Admin)
// @route   GET /api/v1/contact/messages/:id
// @access  Private/Admin
export const getMessage = async (req, res) => {
  try {
    const { id } = req.params;

    // Check if ID is valid
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID format"
      });
    }

    const message = await Contact.findById(id);
    
    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found"
      });
    }

    // Auto-mark as read when viewed
    if (message.status === 'new') {
      message.status = 'read';
      await message.save();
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

// ============================================
// ADMIN - Update Message Status
// ============================================
// @desc    Update message status (Admin)
// @route   PUT /api/v1/contact/messages/:id/status
// @access  Private/Admin
export const updateMessageStatus = async (req, res) => {
  try {
    const { id } = req.params;
    const { status } = req.body;

    // Validate ID
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID format"
      });
    }

    // Validate status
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

    console.log(`✅ Message ${id} status updated to ${status}`);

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

// ============================================
// ADMIN - Delete Message
// ============================================
// @desc    Delete message (Admin)
// @route   DELETE /api/v1/contact/messages/:id
// @access  Private/Admin
export const deleteMessage = async (req, res) => {
  try {
    const { id } = req.params;

    // Validate ID
    if (!id || !mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: "Invalid message ID format"
      });
    }

    const message = await Contact.findByIdAndDelete(id);

    if (!message) {
      return res.status(404).json({
        success: false,
        message: "Message not found"
      });
    }

    console.log(`🗑️ Message ${id} deleted`);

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

// ============================================
// ADMIN - Dashboard Stats
// ============================================
// @desc    Dashboard stats (Admin)
// @route   GET /api/v1/contact/stats
// @access  Private/Admin
export const getDashboardStats = async (req, res) => {
  try {
    const [total, newMessages, read, replied, archived] = await Promise.all([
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
        new: newMessages,
        read,
        replied,
        archived,
        unread: newMessages // Alias for new messages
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

// ============================================
// ADMIN - Bulk Operations
// ============================================
// @desc    Bulk operations (Admin)
// @route   POST /api/v1/contact/messages/bulk
// @access  Private/Admin
export const bulkOperations = async (req, res) => {
  try {
    const { action, ids } = req.body;

    // Validate action
    const validActions = ['delete', 'archive', 'mark-read', 'mark-replied'];
    if (!action || !validActions.includes(action)) {
      return res.status(400).json({
        success: false,
        message: `Invalid action. Allowed: ${validActions.join(', ')}`
      });
    }

    // Validate ids
    if (!ids || !Array.isArray(ids) || ids.length === 0) {
      return res.status(400).json({
        success: false,
        message: "Please provide at least one valid ID"
      });
    }

    // Validate all IDs
    const validIds = ids.every(id => mongoose.Types.ObjectId.isValid(id));
    if (!validIds) {
      return res.status(400).json({
        success: false,
        message: "Invalid ID format in the array"
      });
    }

    let result;
    switch (action) {
      case 'delete':
        result = await Contact.deleteMany({ _id: { $in: ids } });
        break;
      
      case 'archive':
        result = await Contact.updateMany(
          { _id: { $in: ids } },
          { status: 'archived' }
        );
        break;
      
      case 'mark-read':
        result = await Contact.updateMany(
          { _id: { $in: ids } },
          { status: 'read' }
        );
        break;
      
      case 'mark-replied':
        result = await Contact.updateMany(
          { _id: { $in: ids } },
          { status: 'replied' }
        );
        break;
      
      default:
        return res.status(400).json({
          success: false,
          message: "Invalid action"
        });
    }

    const affectedCount = result.deletedCount || result.modifiedCount || 0;
    
    console.log(`✅ Bulk ${action}: ${affectedCount} messages`);

    return res.json({
      success: true,
      message: `Bulk ${action} completed successfully`,
      data: {
        action,
        affectedCount
      }
    });

  } catch (error) {
    console.error("❌ Bulk Operation Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to perform bulk operation"
    });
  }
};

// ============================================
// ADMIN - Delete All Messages (Dangerous!)
// ============================================
// @desc    Delete all messages (Admin - Use with caution)
// @route   DELETE /api/v1/contact/messages/all
// @access  Private/Admin
export const deleteAllMessages = async (req, res) => {
  try {
    const { confirm } = req.query;
    
    if (confirm !== 'yes') {
      return res.status(400).json({
        success: false,
        message: 'Please confirm with ?confirm=yes query parameter'
      });
    }

    const result = await Contact.deleteMany({});
    
    console.log(`🗑️ All ${result.deletedCount} messages deleted`);

    return res.json({
      success: true,
      message: `All ${result.deletedCount} messages deleted successfully`
    });

  } catch (error) {
    console.error("❌ Delete All Messages Error:", error);
    return res.status(500).json({
      success: false,
      message: "Failed to delete all messages"
    });
  }
};