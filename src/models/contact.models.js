import mongoose from "mongoose";

const contactSchema = new mongoose.Schema({
  name: {
    type: String,
    required: [true, 'Name is required'],
    trim: true,
    minlength: [2, 'Name must be at least 2 characters long'],
    maxlength: [50, 'Name cannot exceed 50 characters'],
    match: [/^[a-zA-Z\s]+$/, 'Name should only contain letters and spaces']
  },
  email: {
    type: String,
    required: [true, 'Email is required'],
    trim: true,
    lowercase: true,
    match: [
      /^\w+([.-]?\w+)*@\w+([.-]?\w+)*(\.\w{2,3})+$/,
      'Please enter a valid email address'
    ],
    index: true
  },
  subject: {
    type: String,
    required: [true, 'Subject is required'],
    trim: true,
    minlength: [5, 'Subject must be at least 5 characters long'],
    maxlength: [100, 'Subject cannot exceed 100 characters']
  },
  message: {
    type: String,
    required: [true, 'Message is required'],
    trim: true,
    minlength: [10, 'Message must be at least 10 characters long'],
    maxlength: [1000, 'Message cannot exceed 1000 characters']
  },
  status: {
    type: String,
    enum: {
      values: ['new', 'read', 'replied', 'archived'],
      message: '{VALUE} is not a valid status'
    },
    default: 'new'
  },
  priority: {
    type: String,
    enum: {
      values: ['low', 'medium', 'high', 'urgent'],
      message: '{VALUE} is not a valid priority'
    },
    default: 'medium'
  },
  category: {
    type: String,
    enum: {
      values: ['project', 'job', 'collaboration', 'mentoring', 'general', 'support'],
      message: '{VALUE} is not a valid category'
    },
    default: 'general'
  },
  isRead: {
    type: Boolean,
    default: false
  },
  repliedAt: {
    type: Date
  },
  ipAddress: {
    type: String,
    trim: true
  },
  userAgent: {
    type: String,
    trim: true
  },
  source: {
    type: String,
    enum: ['website', 'mobile', 'api'],
    default: 'website'
  }
}, {
  timestamps: true,
  toJSON: { virtuals: true },
  toObject: { virtuals: true }
});

// Indexes for better performance
contactSchema.index({ status: 1, createdAt: -1 });
contactSchema.index({ category: 1 });
contactSchema.index({ priority: 1 });
contactSchema.index({ email: 1, createdAt: -1 });

// Virtual for formatted date
contactSchema.virtual('formattedDate').get(function() {
  return this.createdAt.toLocaleDateString('en-IN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true
  });
});

// Virtual for time ago
contactSchema.virtual('timeAgo').get(function() {
  const now = new Date();
  const diff = now - this.createdAt;
  const minutes = Math.floor(diff / 60000);
  const hours = Math.floor(minutes / 60);
  const days = Math.floor(hours / 24);
  
  if (days > 0) return `${days} day${days > 1 ? 's' : ''} ago`;
  if (hours > 0) return `${hours} hour${hours > 1 ? 's' : ''} ago`;
  if (minutes > 0) return `${minutes} minute${minutes > 1 ? 's' : ''} ago`;
  return 'Just now';
});

// Instance methods
contactSchema.methods.markAsRead = function() {
  this.isRead = true;
  if (this.status === 'new') {
    this.status = 'read';
  }
  return this.save();
};

contactSchema.methods.markAsReplied = function() {
  this.status = 'replied';
  this.repliedAt = new Date();
  this.isRead = true;
  return this.save();
};

contactSchema.methods.archive = function() {
  this.status = 'archived';
  return this.save();
};

// Static methods
contactSchema.statics.getUnreadCount = function() {
  return this.countDocuments({ isRead: false, status: { $ne: 'archived' } });
};

contactSchema.statics.getRecentMessages = function(limit = 5) {
  return this.find({ status: { $ne: 'archived' } })
    .sort({ createdAt: -1 })
    .limit(limit)
    .select('name email subject category status priority createdAt isRead');
};

contactSchema.statics.getMessagesByPriority = function(priority) {
  return this.find({ priority, status: { $ne: 'archived' } })
    .sort({ createdAt: -1 });
};

// Pre-save middleware for auto-categorization and spam detection
contactSchema.pre('save', function(next) {
  if (this.isNew) {
    const subjectLower = this.subject.toLowerCase();
    const messageLower = this.message.toLowerCase();
    
    // Auto-categorize based on keywords
    if (subjectLower.includes('job') || subjectLower.includes('hiring') || 
        messageLower.includes('position') || messageLower.includes('opportunity') ||
        messageLower.includes('employment')) {
      this.category = 'job';
      this.priority = 'high';
    } else if (subjectLower.includes('project') || subjectLower.includes('collaboration') ||
               messageLower.includes('work together') || messageLower.includes('collaborate') ||
               messageLower.includes('partnership')) {
      this.category = 'project';
      this.priority = 'high';
    } else if (subjectLower.includes('mentor') || subjectLower.includes('guidance') ||
               subjectLower.includes('tutor') || messageLower.includes('learn') || 
               messageLower.includes('help') || messageLower.includes('teach')) {
      this.category = 'mentoring';
      this.priority = 'medium';
    } else if (subjectLower.includes('support') || subjectLower.includes('issue') ||
               subjectLower.includes('problem') || subjectLower.includes('bug')) {
      this.category = 'support';
      this.priority = 'high';
    }
    
    // Simple spam detection
    const spamKeywords = [
      'casino', 'lottery', 'winner', 'congratulations', 'claim now',
      'free money', 'bitcoin', 'investment opportunity', 'make money fast',
      'click here now', 'limited time', 'act now'
    ];
    
    const fullText = (this.name + ' ' + this.email + ' ' + this.subject + ' ' + this.message).toLowerCase();
    const hasSpamKeywords = spamKeywords.some(keyword => fullText.includes(keyword));
    
    if (hasSpamKeywords) {
      this.status = 'archived';
      this.priority = 'low';
      this.category = 'general';
    }
  }
  next();
});

// Pre-save middleware for data sanitization
contactSchema.pre('save', function(next) {
  // Remove extra spaces and sanitize input
  if (this.name) this.name = this.name.replace(/\s+/g, ' ');
  if (this.subject) this.subject = this.subject.replace(/\s+/g, ' ');
  if (this.message) this.message = this.message.replace(/\s+/g, ' ');
  
  next();
});
 
export const Contact = mongoose.model("Contact", contactSchema);
