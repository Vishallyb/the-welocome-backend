import mongoose from 'mongoose';

export const PRODUCT_CATEGORIES = [
  'Core Liquid Amenities',
  'Bath Soap',
  'Dry Guest Amenities',
  'Bulk & Refill Solutions',
  'Amenity Kits',
  'Amenity Pouch',
];

const productSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true },
    category: { type: String, enum: PRODUCT_CATEGORIES, required: true },
    description: { type: String, default: '', trim: true },
    imageUrl: { type: String, default: '' },
    featured: { type: Boolean, default: false },
    sortOrder: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('Product', productSchema);
