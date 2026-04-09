import { connectToDatabase } from "./mongodb";
import Service, { IService } from "@/models/Service";
import Review, { IReview } from "@/models/Review";
import { Types, HydratedDocument } from "mongoose";

// Default max distance: 10km in metres
const DEFAULT_MAX_DISTANCE = 10_000;

interface ServiceDoc extends IService {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

interface ReviewDoc extends IReview {
  _id: Types.ObjectId;
  createdAt: Date;
  updatedAt: Date;
}

interface ServiceInput {
  name: string;
  type: "hospital" | "police" | "fire";
  phone: string;
  address: string;
  lng: number;
  lat: number;
  isOpen24h?: boolean;
  status?: "active" | "inactive" | "temporarily_closed";
  category: string;
}

// Shape the Mongoose document into the GraphQL Service type
function serializeService(doc: ServiceDoc) {
  const [lng, lat] = doc.location.coordinates;
  return {
    id: doc._id.toString(),
    name: doc.name,
    type: doc.type,
    phone: doc.phone,
    address: doc.address,
    location: {
      type: doc.location.type,
      coordinates: { lng, lat },
    },
    isOpen24h: doc.isOpen24h,
    status: doc.status,
    category: doc.category,
    createdAt: doc.createdAt.toISOString(),
    updatedAt: doc.updatedAt.toISOString(),
  };
}

function serializeReview(doc: ReviewDoc) {
  return {
    id: doc._id.toString(),
    serviceId: doc.serviceId.toString(),
    userId: doc.userId.toString(),
    rating: doc.rating,
    comment: doc.comment ?? "",
    createdAt: doc.createdAt.toISOString(),
  };
}

export const resolvers = {
  Query: {
    nearbyServices: async (
      _: unknown,
      {
        lat,
        lng,
        maxDistance = DEFAULT_MAX_DISTANCE,
        type,
      }: { lat: number; lng: number; maxDistance?: number; type?: string }
    ) => {
      await connectToDatabase();

      const filter: Record<string, unknown> = {
        location: {
          $near: {
            $geometry: { type: "Point", coordinates: [lng, lat] },
            $maxDistance: maxDistance,
          },
        },
      };

      if (type) filter.type = type;

      const services = await Service.find(filter).lean<ServiceDoc[]>();
      return services.map(serializeService);
    },

    getService: async (_: unknown, { id }: { id: string }) => {
      await connectToDatabase();

      if (!Types.ObjectId.isValid(id)) return null;

      const service = await Service.findById(id).lean<ServiceDoc>();
      return service ? serializeService(service) : null;
    },

    searchServices: async (_: unknown, { keyword }: { keyword: string }) => {
      await connectToDatabase();

      const regex = new RegExp(keyword, "i");
      const services = await Service.find({
        $or: [{ name: regex }, { address: regex }, { category: regex }],
      }).lean<ServiceDoc[]>();

      return services.map(serializeService);
    },

    getAllServices: async (_: unknown, { type }: { type?: string }) => {
      await connectToDatabase();
      const filter = type ? { type } : {};
      const services = await Service.find(filter).lean<ServiceDoc[]>();
      return services.map(serializeService);
    },
  },

  Mutation: {
    addService: async (_: unknown, { input }: { input: ServiceInput }) => {
      await connectToDatabase();

      const { lng, lat, ...rest } = input;
      const service = await Service.create({
        ...rest,
        location: {
          type: "Point",
          coordinates: [lng, lat],
        },
      });

      return serializeService(service.toObject() as ServiceDoc);
    },

    addReview: async (
      _: unknown,
      {
        serviceId,
        rating,
        comment,
      }: { serviceId: string; rating: number; comment?: string },
      context: { userId?: string }
    ) => {
      await connectToDatabase();

      if (!context.userId) {
        throw new Error("Authentication required to submit a review");
      }

      if (!Types.ObjectId.isValid(serviceId)) {
        throw new Error("Invalid serviceId");
      }

      const serviceExists = await Service.exists({ _id: serviceId });
      if (!serviceExists) {
        throw new Error("Service not found");
      }

      const review: HydratedDocument<IReview> = await Review.create({
        serviceId: new Types.ObjectId(serviceId),
        userId: new Types.ObjectId(context.userId),
        rating: rating as 1 | 2 | 3 | 4 | 5,
        comment: comment ?? "",
      });

      return serializeReview(review.toObject() as ReviewDoc);
    },
  },

  // Field resolver: fetch reviews for a service
  Service: {
    reviews: async (parent: { id: string }) => {
      await connectToDatabase();
      const reviews = await Review.find({ serviceId: new Types.ObjectId(parent.id) }).lean<ReviewDoc[]>();
      return reviews.map(serializeReview);
    },
  },
};
