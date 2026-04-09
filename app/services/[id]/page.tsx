"use client";

import { useState } from "react";
import { useParams, useRouter } from "next/navigation";
import { gql } from "@apollo/client";
import { useQuery, useMutation } from "@apollo/client/react";
import MapView from "@/components/MapView";

// ─── Queries & Mutations ──────────────────────────────────────────────────────

const GET_SERVICE = gql`
  query GetService($id: ID!) {
    getService(id: $id) {
      id
      name
      type
      phone
      address
      isOpen24h
      status
      location {
        coordinates { lat lng }
      }
      reviews {
        id
        userId
        rating
        comment
        createdAt
      }
    }
  }
`;

const ADD_REVIEW = gql`
  mutation AddReview($serviceId: ID!, $rating: Int!, $comment: String) {
    addReview(serviceId: $serviceId, rating: $rating, comment: $comment) {
      id
      rating
      comment
      createdAt
    }
  }
`;

// ─── Types ────────────────────────────────────────────────────────────────────

interface Review {
  id: string;
  userId: string;
  rating: number;
  comment: string;
  createdAt: string;
}

interface ServiceDetail {
  id: string;
  name: string;
  type: "hospital" | "police" | "fire";
  phone: string;
  address: string;
  isOpen24h: boolean;
  status: string;
  location: { coordinates: { lat: number; lng: number } };
  reviews: Review[];
}

// ─── Constants ────────────────────────────────────────────────────────────────

const TYPE_COLOR: Record<string, string> = {
  hospital: "bg-red-100 text-red-700 border-red-200",
  police: "bg-blue-100 text-blue-700 border-blue-200",
  fire: "bg-orange-100 text-orange-700 border-orange-200",
};

const TYPE_ICON: Record<string, string> = {
  hospital: "🏥",
  police: "🚔",
  fire: "🚒",
};

const STATUS_COLOR: Record<string, string> = {
  active: "text-green-600",
  inactive: "text-gray-400",
  temporarily_closed: "text-yellow-600",
};

const STATUS_LABEL: Record<string, string> = {
  active: "Open",
  inactive: "Closed",
  temporarily_closed: "Temporarily closed",
};

// ─── Star Rating ──────────────────────────────────────────────────────────────

function StarRating({
  value,
  onChange,
  readonly = false,
  size = "md",
}: {
  value: number;
  onChange?: (v: number) => void;
  readonly?: boolean;
  size?: "sm" | "md";
}) {
  const [hovered, setHovered] = useState(0);
  const active = hovered || value;
  const px = size === "sm" ? "text-base" : "text-2xl";

  return (
    <div className="flex gap-0.5">
      {[1, 2, 3, 4, 5].map((star) => (
        <button
          key={star}
          type="button"
          disabled={readonly}
          onClick={() => onChange?.(star)}
          onMouseEnter={() => !readonly && setHovered(star)}
          onMouseLeave={() => !readonly && setHovered(0)}
          className={`${px} leading-none transition-transform ${
            !readonly ? "cursor-pointer hover:scale-110" : "cursor-default"
          }`}
        >
          <span className={star <= active ? "text-yellow-400" : "text-gray-300"}>★</span>
        </button>
      ))}
    </div>
  );
}

// ─── Page ─────────────────────────────────────────────────────────────────────

export default function ServiceDetailPage() {
  const { id } = useParams<{ id: string }>();
  const router = useRouter();

  const { data, loading, error, refetch } = useQuery<{ getService: ServiceDetail | null }>(
    GET_SERVICE,
    { variables: { id } }
  );

  const [addReview, { loading: submitting }] = useMutation(ADD_REVIEW, {
    onCompleted: () => {
      setRating(0);
      setComment("");
      refetch();
    },
  });

  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [formError, setFormError] = useState("");

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (rating === 0) {
      setFormError("Please select a star rating.");
      return;
    }
    setFormError("");
    addReview({ variables: { serviceId: id, rating, comment: comment.trim() || undefined } });
  }

  // ── Loading / error states ──

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-gray-50">
        <div className="animate-pulse space-y-4 w-full max-w-xl p-8">
          <div className="h-6 bg-gray-200 rounded w-2/3" />
          <div className="h-4 bg-gray-100 rounded w-1/2" />
          <div className="h-48 bg-gray-200 rounded" />
        </div>
      </div>
    );
  }

  if (error || !data?.getService) {
    return (
      <div className="min-h-screen flex flex-col items-center justify-center gap-4 bg-gray-50 text-center p-8">
        <p className="text-lg font-semibold text-gray-700">Service not found.</p>
        <button
          onClick={() => router.back()}
          className="text-sm text-blue-600 hover:underline"
        >
          ← Go back
        </button>
      </div>
    );
  }

  const service = data.getService;
  const avgRating =
    service.reviews.length > 0
      ? service.reviews.reduce((sum, r) => sum + r.rating, 0) / service.reviews.length
      : 0;

  const mapServices = [
    {
      id: service.id,
      name: service.name,
      type: service.type,
      phone: service.phone,
      address: service.address,
      isOpen24h: service.isOpen24h,
      status: service.status,
      location: service.location,
    },
  ];

  return (
    <div className="min-h-screen bg-gray-50">
      {/* Top bar */}
      <header className="bg-white border-b border-gray-200 px-4 py-3 flex items-center gap-3">
        <button
          onClick={() => router.back()}
          className="text-gray-500 hover:text-gray-800 text-sm flex items-center gap-1"
        >
          ← Back
        </button>
        <h1 className="font-semibold text-gray-900 truncate">{service.name}</h1>
      </header>

      <div className="max-w-4xl mx-auto px-4 py-6 space-y-6">

        {/* ── Info card ── */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 flex flex-col sm:flex-row gap-5">
          <div className="flex-1 space-y-3">
            <div className="flex items-center gap-2 flex-wrap">
              <span className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-sm font-medium border capitalize ${TYPE_COLOR[service.type]}`}>
                {TYPE_ICON[service.type]} {service.type}
              </span>
              <span className={`text-sm font-medium ${STATUS_COLOR[service.status] ?? "text-gray-500"}`}>
                ● {STATUS_LABEL[service.status] ?? service.status}
              </span>
            </div>

            <h2 className="text-2xl font-bold text-gray-900">{service.name}</h2>

            <div className="space-y-1.5 text-sm text-gray-600">
              <p className="flex items-start gap-2">
                <span className="text-base">📍</span>
                <span>{service.address}</span>
              </p>
              <p className="flex items-center gap-2">
                <span className="text-base">📞</span>
                <a href={`tel:${service.phone}`} className="text-blue-600 hover:underline font-medium">
                  {service.phone}
                </a>
              </p>
              <p className="flex items-center gap-2">
                <span className="text-base">🕐</span>
                <span>
                  {service.isOpen24h ? (
                    <span className="text-green-600 font-medium">Open 24 hours</span>
                  ) : (
                    <span className="text-gray-500">Hours not specified</span>
                  )}
                </span>
              </p>
            </div>

            {service.reviews.length > 0 && (
              <div className="flex items-center gap-2 pt-1">
                <StarRating value={Math.round(avgRating)} readonly size="sm" />
                <span className="text-sm text-gray-600">
                  {avgRating.toFixed(1)} · {service.reviews.length} review{service.reviews.length !== 1 ? "s" : ""}
                </span>
              </div>
            )}
          </div>

          {/* Mini map */}
          <div className="w-full sm:w-64 h-48 rounded-lg overflow-hidden border border-gray-200 flex-none">
            <MapView services={mapServices} className="w-full h-full" />
          </div>
        </section>

        {/* ── Reviews ── */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-4">
          <h3 className="font-semibold text-gray-900 text-lg">
            Reviews
            {service.reviews.length > 0 && (
              <span className="ml-2 text-sm font-normal text-gray-500">
                ({service.reviews.length})
              </span>
            )}
          </h3>

          {service.reviews.length === 0 ? (
            <p className="text-sm text-gray-400">No reviews yet. Be the first!</p>
          ) : (
            <ul className="divide-y divide-gray-100 space-y-0">
              {service.reviews.map((review) => (
                <li key={review.id} className="py-4 first:pt-0 last:pb-0">
                  <div className="flex items-center justify-between gap-2">
                    <StarRating value={review.rating} readonly size="sm" />
                    <time className="text-xs text-gray-400">
                      {new Date(review.createdAt).toLocaleDateString(undefined, {
                        year: "numeric",
                        month: "short",
                        day: "numeric",
                      })}
                    </time>
                  </div>
                  {review.comment && (
                    <p className="text-sm text-gray-700 mt-1.5">{review.comment}</p>
                  )}
                </li>
              ))}
            </ul>
          )}
        </section>

        {/* ── Add review form ── */}
        <section className="bg-white rounded-xl shadow-sm border border-gray-200 p-5 space-y-4">
          <h3 className="font-semibold text-gray-900 text-lg">Leave a Review</h3>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label className="block text-sm font-medium text-gray-700 mb-1.5">
                Your rating <span className="text-red-500">*</span>
              </label>
              <StarRating value={rating} onChange={setRating} />
              {formError && <p className="text-xs text-red-500 mt-1">{formError}</p>}
            </div>

            <div>
              <label htmlFor="comment" className="block text-sm font-medium text-gray-700 mb-1.5">
                Comment <span className="text-gray-400 font-normal">(optional)</span>
              </label>
              <textarea
                id="comment"
                rows={3}
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                placeholder="Share your experience…"
                className="w-full text-sm border border-gray-300 rounded-lg px-3 py-2 focus:outline-none focus:ring-2 focus:ring-gray-400 resize-none"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="px-5 py-2 bg-gray-900 text-white text-sm font-medium rounded-lg hover:bg-gray-700 disabled:opacity-50 disabled:cursor-not-allowed transition-colors"
            >
              {submitting ? "Submitting…" : "Submit Review"}
            </button>
          </form>
        </section>

      </div>
    </div>
  );
}
