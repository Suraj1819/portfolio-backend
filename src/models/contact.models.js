import mongoose from "mongoose";

const contactSchema = new mongoose.Schema({
  name: { 
    type: String, 
    required: true, 
    trim: true 
  },
  phone: { 
    type: String, 
    required: true, 
    trim: true 
  },
  email: { 
    type: String, 
    required: true, 
    trim: true, 
    lowercase: true 
  },
  company: { 
    type: String, 
    required: true, 
    trim: true 
  },
  service: { 
    type: String, 
    required: true 
  },
  budget: { 
    type: String, 
    required: true 
  },
  studio: { 
    type: String, 
    required: true 
  },
  message: { 
    type: String, 
    required: true, 
    trim: true 
  },
  status: {
    type: String,
    enum: ['new', 'read', 'replied', 'archived'],
    default: 'new'
  }
}, { timestamps: true });

export const Contact = mongoose.model("Contact", contactSchema);