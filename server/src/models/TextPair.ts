import mongoose, { Schema, Document } from 'mongoose';

export interface ITextPairDocument extends Document {
  aiTextId: mongoose.Types.ObjectId;
  humanTextId: mongoose.Types.ObjectId;
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

const TextPairSchema = new Schema<ITextPairDocument>({
  aiTextId: {
    type: Schema.Types.ObjectId,
    ref: 'TextEntry',
    required: true
  },
  humanTextId: {
    type: Schema.Types.ObjectId,
    ref: 'TextEntry',
    required: true
  },
  category: {
    type: String,
    required: true,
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
TextPairSchema.index({ category: 1 });
TextPairSchema.index({ createdAt: -1 });

export const TextPairModel = mongoose.model<ITextPairDocument>('TextPair', TextPairSchema);