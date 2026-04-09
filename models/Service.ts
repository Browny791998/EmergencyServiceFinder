import mongoose, { Document, Model, Schema } from "mongoose";

export interface IService extends Document {
  name: string;
  type: "hospital" | "police" | "fire";
  phone: string;
  address: string;
  location: {
    type: "Point";
    coordinates: [number, number]; // [longitude, latitude]
  };
  isOpen24h: boolean;
  status: "active" | "inactive" | "temporarily_closed";
  category: string;
  createdAt: Date;
  updatedAt: Date;
}

const ServiceSchema = new Schema<IService>(
  {
    name: { type: String, required: true, trim: true },
    type: { type: String, enum: ["hospital", "police", "fire"], required: true },
    phone: { type: String, required: true, trim: true },
    address: { type: String, required: true, trim: true },
    location: {
      type: {
        type: String,
        enum: ["Point"],
        required: true,
        default: "Point",
      },
      coordinates: {
        type: [Number], // [longitude, latitude]
        required: true,
      },
    },
    isOpen24h: { type: Boolean, default: false },
    status: {
      type: String,
      enum: ["active", "inactive", "temporarily_closed"],
      default: "active",
    },
    category: { type: String, required: true, trim: true },
  },
  { timestamps: true }
);

ServiceSchema.index({ location: "2dsphere" });

const Service: Model<IService> =
  mongoose.models.Service ?? mongoose.model<IService>("Service", ServiceSchema);

export default Service;
