import mongoose from 'mongoose';

const mediaSchema = new mongoose.Schema({ url: String, public_id: String, kind: { type: String, enum: ['youtube', 'file', 'image'] } }, { _id: false });

const testimonialSchema = new mongoose.Schema(
  {
    name: { type: String, required: [true, 'Customer name is required'], trim: true, maxlength: 80 },
    location: { type: String, trim: true, maxlength: 80 }, // e.g. "Malviya Nagar, Jaipur"
    rating: { type: Number, min: 1, max: 5, default: 5 },
    text: { type: String, trim: true, maxlength: 800 },
    type: { type: String, enum: ['text', 'video'], default: 'text' },
    video: mediaSchema, // YouTube link or uploaded file
    photo: mediaSchema, // customer photo / video poster
    active: { type: Boolean, default: true },
    order: { type: Number, default: 0 },
    isSample: { type: Boolean, default: false }, // demo content — shown with a "Sample" tag until replaced
  },
  { timestamps: true }
);

testimonialSchema.pre('validate', function check(next) {
  if (this.type === 'text' && !this.text) this.invalidate('text', 'Write the testimonial text');
  if (this.type === 'video' && !this.video?.url) this.invalidate('video', 'Add a video (YouTube link or upload)');
  next();
});

export default mongoose.model('Testimonial', testimonialSchema);
