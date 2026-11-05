import { useEffect, useState, useCallback } from "react";
import { getMyBookings } from "../../services/booking.service";
import { submitFeedback, getMyFeedback } from "../../services/feedback.service";
import PageHeading from "../../components/common/PageHeading";
import FormError from "../../components/common/FormError";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import { formatDate } from "../../utils/formatDate";
import getErrorMessage from "../../utils/getErrorMessage";

// Star rating input
const StarRating = ({ value, onChange }) => (
  <div className="flex gap-1" role="group" aria-label="Rating">
    {[1, 2, 3, 4, 5].map((star) => (
      <button
        key={star}
        type="button"
        onClick={() => onChange(star)}
        className={`text-2xl transition ${
          star <= value ? "text-amber-400" : "text-gray-300 hover:text-amber-300"
        }`}
        aria-label={`${star} star`}
      >
        ★
      </button>
    ))}
  </div>
);

// A single submitted feedback record
const FeedbackItem = ({ item }) => (
  <div className="bg-white rounded-xl border border-gray-100 shadow-sm p-5">
    <div className="flex items-start justify-between gap-3 mb-2">
      <div className="flex gap-0.5">
        {[1, 2, 3, 4, 5].map((s) => (
          <span key={s} className={`text-lg ${s <= item.rating ? "text-amber-400" : "text-gray-200"}`}>★</span>
        ))}
      </div>
      <span className="text-xs text-gray-400">{formatDate(item.createdAt)}</span>
    </div>
    {item.comment && (
      <p className="text-sm text-gray-700 leading-relaxed mb-2">{item.comment}</p>
    )}
    <p className="text-xs text-gray-400">
      Booking: #{item.booking?._id?.slice(-8).toUpperCase() || "—"} ·{" "}
      {item.booking?.bookingType === "emergency" ? "Emergency" : "Non-Emergency"}
    </p>
  </div>
);

const FeedbackPage = () => {
  // Completed bookings available for review
  const [eligibleBookings, setEligibleBookings] = useState([]);
  // Already submitted feedback records
  const [myFeedback, setMyFeedback]   = useState([]);
  const [loadingData, setLoadingData] = useState(true);
  const [fetchError, setFetchError]   = useState("");

  // Form state
  const [selectedBooking, setSelectedBooking] = useState("");
  const [rating, setRating]     = useState(0);
  const [comment, setComment]   = useState("");
  const [formError, setFormError] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState("");

  const loadData = useCallback(async () => {
    setLoadingData(true);
    setFetchError("");
    try {
      // Fetch completed bookings and existing feedback in parallel
      const [bookingsRes, feedbackRes] = await Promise.all([
        getMyBookings({ status: "completed", limit: 50 }),
        getMyFeedback(),
      ]);

      const allCompleted = bookingsRes.data.data.bookings;
      const submitted    = feedbackRes.data.data;

      // A booking is eligible only if no feedback has been submitted for it yet
      const reviewedIds = new Set(submitted.map((f) => f.booking?._id));
      setEligibleBookings(allCompleted.filter((b) => !reviewedIds.has(b._id)));
      setMyFeedback(submitted);
    } catch (err) {
      setFetchError(getErrorMessage(err));
    } finally {
      setLoadingData(false);
    }
  }, []);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError("");
    setSubmitSuccess("");

    if (!selectedBooking) { setFormError("Please select a booking"); return; }
    if (rating < 1 || rating > 5) { setFormError("Please select a rating between 1 and 5"); return; }
    if (comment.length > 500) { setFormError("Comment cannot exceed 500 characters"); return; }

    setSubmitting(true);
    try {
      await submitFeedback({
        bookingId: selectedBooking,
        rating,
        comment: comment.trim() || undefined,
      });
      setSubmitSuccess("Your feedback has been submitted. Thank you.");
      // Reset form
      setSelectedBooking("");
      setRating(0);
      setComment("");
      // Refresh lists so the submitted booking disappears from eligible
      await loadData();
    } catch (err) {
      setFormError(getErrorMessage(err));
    } finally {
      setSubmitting(false);
    }
  };

  if (loadingData) return <Loader />;

  return (
    <div className="max-w-2xl">
      <PageHeading
        title="Feedback"
        subtitle="Rate a completed ambulance booking."
      />

      {fetchError && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {fetchError}
        </div>
      )}

      {/* Submit form — only show if eligible bookings exist */}
      {eligibleBookings.length > 0 ? (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
          <h2 className="text-sm font-semibold text-gray-800 mb-5 border-b border-gray-100 pb-3">
            Submit Feedback
          </h2>

          <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
            <FormError message={formError} />

            {submitSuccess && (
              <div className="px-4 py-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
                {submitSuccess}
              </div>
            )}

            {/* Booking selector */}
            <div className="flex flex-col gap-1">
              <label htmlFor="booking" className="text-sm font-medium text-gray-700">
                Select Booking
              </label>
              <select
                id="booking"
                value={selectedBooking}
                onChange={(e) => { setSelectedBooking(e.target.value); setFormError(""); }}
                className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-500 bg-white"
              >
                <option value="">Choose a completed booking…</option>
                {eligibleBookings.map((b) => (
                  <option key={b._id} value={b._id}>
                    #{b._id.slice(-8).toUpperCase()} — {b.bookingType === "emergency" ? "Emergency" : "Non-Emergency"} · {formatDate(b.createdAt)}
                  </option>
                ))}
              </select>
            </div>

            {/* Star rating */}
            <div className="flex flex-col gap-1">
              <span className="text-sm font-medium text-gray-700">Rating</span>
              <StarRating value={rating} onChange={(v) => { setRating(v); setFormError(""); }} />
              {rating > 0 && (
                <p className="text-xs text-gray-400 mt-0.5">
                  {["", "Poor", "Fair", "Good", "Very Good", "Excellent"][rating]}
                </p>
              )}
            </div>

            {/* Comment */}
            <div className="flex flex-col gap-1">
              <label htmlFor="comment" className="text-sm font-medium text-gray-700">
                Comment
                <span className="text-gray-400 font-normal ml-1">(optional · {comment.length}/500)</span>
              </label>
              <textarea
                id="comment"
                rows={3}
                maxLength={500}
                placeholder="Describe your experience..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
                className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-500 resize-none"
              />
            </div>

            <Button type="submit" loading={submitting}>
              Submit Feedback
            </Button>
          </form>
        </div>
      ) : (
        !fetchError && (
          <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-8">
            <p className="text-sm text-gray-500">
              {myFeedback.length > 0
                ? "You have submitted feedback for all your completed bookings."
                : "Feedback can only be submitted for completed bookings. You have no completed bookings yet."}
            </p>
          </div>
        )
      )}

      {/* Previous feedback */}
      {myFeedback.length > 0 && (
        <div>
          <h2 className="text-base font-semibold text-gray-800 mb-4">Your Previous Feedback</h2>
          <div className="flex flex-col gap-3">
            {myFeedback.map((item) => (
              <FeedbackItem key={item._id} item={item} />
            ))}
          </div>
        </div>
      )}

      {myFeedback.length === 0 && eligibleBookings.length === 0 && !fetchError && (
        <EmptyState
          title="No feedback yet"
          description="Complete an ambulance booking to submit feedback."
        />
      )}
    </div>
  );
};

export default FeedbackPage;
