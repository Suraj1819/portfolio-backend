import {Contact} from "../models/contact.models.js";
import { ApiError } from "../utils/api-errors.js";
import { ApiResponse } from "../utils/api-response.js";
import { asyncHandler } from "../utils/async-handler.js";

// Helper function to get client IP
const getClientIP = (req) => {
  return req.ip || 
         req.connection.remoteAddress || 
         req.socket.remoteAddress ||
         (req.connection.socket ? req.connection.socket.remoteAddress : null) ||
         '0.0.0.0';
};

// @desc    Send contact message
// @route   POST /api/v1/contact/send
// @access  Public
const sendMessage = asyncHandler(async (req, res) => {
  const { name, email, subject, message } = req.body;
  
  // Additional validation
  if (!name?.trim() || !email?.trim() || !subject?.trim() || !message?.trim()) {
    throw new ApiError(400, "All fields are required");
  }
  
  // Check for duplicate submission (same email + subject in last 5 minutes)
  const fiveMinutesAgo = new Date(Date.now() - 5 * 60 * 1000);
  const duplicateCheck = await Contact.findOne({
    email: email.toLowerCase().trim(),
    subject: subject.trim(),
    createdAt: { $gte: fiveMinutesAgo }
  });
  
  if (duplicateCheck) {
    throw new ApiError(429, "Duplicate message detected. Please wait before sending another message with the same content.");
  }
  
  // Create new contact with metadata
  const contactData = {
    name: name.trim(),
    email: email.toLowerCase().trim(),
    subject: subject.trim(),
    message: message.trim(),
    ipAddress: getClientIP(req),
    userAgent: req.get('User-Agent') || 'Unknown',
    source: req.get('User-Agent')?.includes('Mobile') ? 'mobile' : 'website'
  };
  
  const contact = new Contact(contactData);
  await contact.save();
  
  // Log successful submission
  console.log(`New contact message received from ${contact.email} - Category: ${contact.category}, Priority: ${contact.priority}`);
  
  return res.status(201).json(
    new ApiResponse(
      201,
      {
        id: contact._id,
        name: contact.name,
        email: contact.email,
        subject: contact.subject,
        category: contact.category,
        priority: contact.priority,
        status: contact.status,
        createdAt: contact.createdAt,
        formattedDate: contact.formattedDate
      },
      contact.status === 'archived' 
        ? "Message received but flagged for review. We'll get back to you if needed."
        : "Thank you for your message! I will get back to you within 24-48 hours."
    )
  );
});

// @desc    Get all messages with advanced filtering
// @route   GET /api/v1/contact/messages
// @access  Public (for portfolio admin)
const getAllMessages = asyncHandler(async (req, res) => {
  const {
    page = 1,
    limit = 10,
    status,
    category,
    priority,
    search,
    sortBy = 'createdAt',
    sortOrder = 'desc',
    dateFrom,
    dateTo,
    unreadOnly
  } = req.query;
  
  const skip = (parseInt(page) - 1) * parseInt(limit);
  
  // Build filter object
  let filter = {};
  
  if (status && status !== 'all') filter.status = status;
  if (category && category !== 'all') filter.category = category;
  if (priority && priority !== 'all') filter.priority = priority;
  if (unreadOnly === 'true') filter.isRead = false;
  
  // Date range filter
  if (dateFrom || dateTo) {
    filter.createdAt = {};
    if (dateFrom) filter.createdAt.$gte = new Date(dateFrom);
    if (dateTo) filter.createdAt.$lte = new Date(dateTo);
  }
  
  // Search functionality
  if (search && search.trim()) {
    const searchRegex = new RegExp(search.trim(), 'i');
    filter.$or = [
      { name: searchRegex },
      { email: searchRegex },
      { subject: searchRegex },
      { message: searchRegex }
    ];
  }
  
  // Build sort object
  const sortObj = {};
  sortObj[sortBy] = sortOrder === 'desc' ? -1 : 1;
  
  try {
    const messages = await Contact.find(filter)
      .sort(sortObj)
      .skip(skip)
      .limit(parseInt(limit))
      .select('-__v');
    
    const totalMessages = await Contact.countDocuments(filter);
    const totalPages = Math.ceil(totalMessages / parseInt(limit));
    
    // Get additional stats
    const unreadCount = await Contact.getUnreadCount();
    const priorityStats = await Contact.aggregate([
      { $match: { status: { $ne: 'archived' } } },
      { $group: { _id: '$priority', count: { $sum: 1 } } }
    ]);
    
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          messages,
          pagination: {
            currentPage: parseInt(page),
            totalPages,
            totalMessages,
            hasNext: parseInt(page) < totalPages,
            hasPrev: parseInt(page) > 1,
            limit: parseInt(limit)
          },
          stats: {
            unreadCount,
            priorityBreakdown: priorityStats
          }
        },
        "Messages fetched successfully"
      )
    );
  } catch (error) {
    console.error('Error fetching messages:', error);
    throw new ApiError(500, "Failed to fetch messages");
  }
});

// @desc    Get single message
// @route   GET /api/v1/contact/messages/:id
// @access  Public
const getMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  if (!id.match(/^[0-9a-fA-F]{24}$/)) {
    throw new ApiError(400, "Invalid message ID format");
  }
  
  const message = await Contact.findById(id).select('-__v');
  
  if (!message) {
    throw new ApiError(404, "Message not found");
  }
  
  // Mark as read when viewed
  if (!message.isRead) {
    await message.markAsRead();
  }
  
  return res.status(200).json(
    new ApiResponse(200, message, "Message fetched successfully")
  );
});

// @desc    Update message status
// @route   PUT /api/v1/contact/messages/:id/status
// @access  Public
const updateMessageStatus = asyncHandler(async (req, res) => {
  const { id } = req.params;
  const { status, priority } = req.body;
  
  if (!id.match(/^[0-9a-fA-F]{24}$/)) {
    throw new ApiError(400, "Invalid message ID format");
  }
  
  const message = await Contact.findById(id);
  
  if (!message) {
    throw new ApiError(404, "Message not found");
  }
  
  // Validate status and priority
  const validStatuses = ['new', 'read', 'replied', 'archived'];
  const validPriorities = ['low', 'medium', 'high', 'urgent'];
  
  if (status && !validStatuses.includes(status)) {
    throw new ApiError(400, "Invalid status value");
  }
  
  if (priority && !validPriorities.includes(priority)) {
    throw new ApiError(400, "Invalid priority value");
  }
  
  // Update fields
  if (status === 'replied') {
    await message.markAsReplied();
  } else if (status === 'archived') {
    await message.archive();
  } else if (status) {
    message.status = status;
    if (status === 'read') {
      message.isRead = true;
    }
  }
  
  if (priority) {
    message.priority = priority;
  }
  
  await message.save();
  
  return res.status(200).json(
    new ApiResponse(200, message, "Message updated successfully")
  );
});

// @desc    Delete message
// @route   DELETE /api/v1/contact/messages/:id
// @access  Public
const deleteMessage = asyncHandler(async (req, res) => {
  const { id } = req.params;
  
  if (!id.match(/^[0-9a-fA-F]{24}$/)) {
    throw new ApiError(400, "Invalid message ID format");
  }
  
  const message = await Contact.findById(id);
  
  if (!message) {
    throw new ApiError(404, "Message not found");
  }
  
  await Contact.findByIdAndDelete(id);
  
  console.log(`Message deleted: ${message.subject} from ${message.email}`);
  
  return res.status(200).json(
    new ApiResponse(200, {}, "Message deleted successfully")
  );
});

// @desc    Get dashboard statistics
// @route   GET /api/v1/contact/stats
// @access  Public
const getDashboardStats = asyncHandler(async (req, res) => {
  try {
    // Basic counts
    const totalMessages = await Contact.countDocuments();
    const unreadMessages = await Contact.getUnreadCount();
    const archivedMessages = await Contact.countDocuments({ status: 'archived' });
    const repliedMessages = await Contact.countDocuments({ status: 'replied' });
    
    // Recent messages
    const recentMessages = await Contact.getRecentMessages(5);
    
    // Status breakdown
    const statusStats = await Contact.aggregate([
      {
        $group: {
          _id: '$status',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Category breakdown
    const categoryStats = await Contact.aggregate([
      {
        $match: { status: { $ne: 'archived' } }
      },
      {
        $group: {
          _id: '$category',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Priority breakdown
    const priorityStats = await Contact.aggregate([
      {
        $match: { status: { $ne: 'archived' } }
      },
      {
        $group: {
          _id: '$priority',
          count: { $sum: 1 }
        }
      }
    ]);
    
    // Messages per day (last 7 days)
    const sevenDaysAgo = new Date();
    sevenDaysAgo.setDate(sevenDaysAgo.getDate() - 7);
    
    const dailyStats = await Contact.aggregate([
      {
        $match: {
          createdAt: { $gte: sevenDaysAgo }
        }
      },
      {
        $group: {
          _id: {
            $dateToString: { format: "%Y-%m-%d", date: "$createdAt" }
          },
          count: { $sum: 1 }
        }
      },
      {
        $sort: { _id: 1 }
      }
    ]);
    
    // High priority unread messages
    const urgentMessages = await Contact.find({
      priority: { $in: ['high', 'urgent'] },
      isRead: false,
      status: { $ne: 'archived' }
    }).sort({ createdAt: -1 }).limit(5);
    
    // Calculate response rate
    const responseRate = totalMessages > 0 ? Math.round((repliedMessages / totalMessages) * 100) : 0;
    
    return res.status(200).json(
      new ApiResponse(
        200,
        {
          overview: {
            totalMessages,
            unreadMessages,
            archivedMessages,
            repliedMessages,
            responseRate,
            urgentCount: urgentMessages.length
          },
          breakdown: {
            status: statusStats,
            category: categoryStats,
            priority: priorityStats
          },
          recent: {
            messages: recentMessages,
            urgent: urgentMessages
          },
          analytics: {
            dailyStats
          }
        },
        "Dashboard statistics fetched successfully"
      )
    );
  } catch (error) {
    console.error('Error fetching dashboard stats:', error);
    throw new ApiError(500, "Failed to fetch dashboard statistics");
  }
});

// @desc    Bulk operations on messages
// @route   POST /api/v1/contact/messages/bulk
// @access  Public
const bulkOperations = asyncHandler(async (req, res) => {
  const { messageIds, operation, value } = req.body;
  
  if (!messageIds || !Array.isArray(messageIds) || messageIds.length === 0) {
    throw new ApiError(400, "Please provide valid message IDs");
  }
  
  if (!operation) {
    throw new ApiError(400, "Please specify operation type");
  }
  
  let updateQuery = {};
  let message = '';
  
  switch (operation) {
    case 'markRead':
      updateQuery = { $set: { isRead: true, status: 'read' } };
      message = 'Messages marked as read';
      break;
    case 'markUnread':
      updateQuery = { $set: { isRead: false, status: 'new' } };
      message = 'Messages marked as unread';
      break;
    case 'archive':
      updateQuery = { $set: { status: 'archived' } };
      message = 'Messages archived';
      break;
    case 'setPriority':
      if (!value || !['low', 'medium', 'high', 'urgent'].includes(value)) {
        throw new ApiError(400, "Invalid priority value");
      }
      updateQuery = { $set: { priority: value } };
      message = `Priority set to ${value}`;
      break;
    case 'delete':
      const result = await Contact.deleteMany({ _id: { $in: messageIds } });
      return res.status(200).json(
        new ApiResponse(
          200,
          { deletedCount: result.deletedCount },
          `${result.deletedCount} messages deleted`
        )
      );
    default:
      throw new ApiError(400, "Invalid operation type");
  }
  
  const result = await Contact.updateMany(
    { _id: { $in: messageIds } },
    updateQuery
  );
  
  return res.status(200).json(
    new ApiResponse(
      200,
      { 
        modifiedCount: result.modifiedCount,
        matchedCount: result.matchedCount
      },
      `${message}: ${result.modifiedCount} messages updated`
    )
  );
});

export {
  sendMessage,
  getAllMessages,
  getMessage,
  updateMessageStatus,
  deleteMessage,
  getDashboardStats,
  bulkOperations
};