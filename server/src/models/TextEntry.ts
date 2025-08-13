import mongoose, { Schema, Document } from 'mongoose';

export interface ITextEntryDocument extends Document {
  content: string;
  isAI: boolean;
  category?: string;
  createdAt: Date;
  updatedAt: Date;
}

const TextEntrySchema = new Schema<ITextEntryDocument>({
  content: {
    type: String,
    required: true,
    trim: true,
    minlength: 1,
    maxlength: 5000
  },
  isAI: {
    type: Boolean,
    required: true
  },
  category: {
    type: String,
    trim: true,
    maxlength: 100
  }
}, {
  timestamps: true,
  toJSON: {
    transform: function(_doc: any, ret: any) {
      ret.id = ret._id;
      delete ret._id;
      delete ret.__v;
      return ret;
    }
  }
});

// Indexes for better query performance
TextEntrySchema.index({ isAI: 1 });
TextEntrySchema.index({ category: 1 });
TextEntrySchema.index({ isAI: 1, category: 1 });
TextEntrySchema.index({ createdAt: -1 });

export const TextEntryModel = mongoose.model<ITextEntryDocument>('TextEntry', TextEntrySchema);