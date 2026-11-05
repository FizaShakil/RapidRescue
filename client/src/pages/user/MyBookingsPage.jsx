import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { getMyBookings } from "../../services/booking.service";
import BookingCard from "../../components/user/BookingCard";
import PageHeading from "../../components/common/PageHeading";
import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import getErrorMessage from "../../utils/getErrorMessage";

const STATUSES = [
  { value: "",            label: "All" },
  { value: "pending",     label: "Pending" },
  { value: "confirmed",   label: "Confirmed" },
  { value: "en_route",    label: "En Route" },
  { value: "arrived",     label: "Arrived" },
  { value: "transporting",label: "Transporting" },
  { value: "completed",   label: "Completed" },
  { value: "cancelled",   label: "Cancelled" },
];

const MyBookingsPage = () => {
  const [bookings, setBookings]       = useState([]);
  const [pagination, setPagination]   = useState(null);
  const [statusFilter, setStatusFilter] = useState("");
  const [page, setPage]               = useState(1);
  const [loading, setLoading]         = useState(true);
  const [error, setError]             = useState("");

  const fetchBookings = useCallback(async () => {
    setLoading(true);
    setError("");
    try {
      const params = { page, limit: 10 };
      if (statusFilter) params.status = statusFilter;
      const res = await getMyBookings(params);
      setBookings(res.data.data.bookings);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => {
    fetchBookings();
  }, [fetchBookings]);

  // Reset to page 1 when filter changes
  const handleStatusChange = (value) => {
    setStatusFilter(value);
    setPage(1);
  };

  return (
    <div>
      <PageHeading
        title="My Bookings"
        subtitle="All your ambulance booking requests."
        action={
          <Link
            to="/user/book"
            className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition"
          >
            New Booking
          </Link>
        }
      />

      {/* Status filter tabs */}
      <div className="flex gap-2 flex-wrap mb-6">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            onClick={() => handleStatusChange(s.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              statusFilter === s.value
                ? "bg-red-600 text-white border-red-600"
                : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      )}

      {loading ? (
        <Loader />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description={statusFilter ? `No bookings with status "${statusFilter}".` : "You haven't made any booking requests yet."}
          action={
            <Link to="/user/book" className="px-4 py-2 bg-red-600 text-white text-sm rounded-lg hover:bg-red-700 transition">
              Book Now
            </Link>
          }
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 mb-6">
            {bookings.map((b) => (
              <BookingCard key={b._id} booking={b} />
            ))}
          </div>

          {/* Pagination */}
          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-gray-500">
                Page {pagination.page} of {pagination.totalPages} ({pagination.total} total)
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page === pagination.totalPages}
                  className="px-3 py-1.5 text-sm border border-gray-200 rounded-lg disabled:opacity-40 hover:bg-gray-50"
                >
                  Next
                </button>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
};

export default MyBookingsPage;
