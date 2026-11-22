import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import { getMyAssignedBookings } from "../../services/driver.service";
import StatusBadge from "../../components/common/StatusBadge";
import Loader from "../../components/common/Loader";
import EmptyState from "../../components/common/EmptyState";
import { formatDate } from "../../utils/formatDate";
import getErrorMessage from "../../utils/getErrorMessage";

const STATUSES = [
  { value: "",             label: "All" },
  { value: "confirmed",    label: "Confirmed" },
  { value: "en_route",     label: "En Route" },
  { value: "arrived",      label: "Arrived" },
  { value: "transporting", label: "Transporting" },
  { value: "completed",    label: "Completed" },
  { value: "cancelled",    label: "Cancelled" },
];

const DriverBookingsPage = () => {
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
      const res = await getMyAssignedBookings(params);
      setBookings(res.data.data.bookings);
      setPagination(res.data.data.pagination);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, [page, statusFilter]);

  useEffect(() => { fetchBookings(); }, [fetchBookings]);

  const handleStatusChange = (v) => { setStatusFilter(v); setPage(1); };

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold text-white mb-6">Booking History</h1>

      <div className="flex gap-2 flex-wrap mb-6">
        {STATUSES.map((s) => (
          <button
            key={s.value}
            onClick={() => handleStatusChange(s.value)}
            className={`px-3 py-1.5 rounded-full text-xs font-medium border transition ${
              statusFilter === s.value
                ? "bg-red-600 text-white border-red-600"
                : "bg-slate-800 text-slate-400 border-slate-700 hover:border-slate-500"
            }`}
          >
            {s.label}
          </button>
        ))}
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-400">
          {error}
        </div>
      )}

      {loading ? (
        <Loader />
      ) : bookings.length === 0 ? (
        <EmptyState
          title="No bookings found"
          description={statusFilter ? `No bookings with status "${statusFilter}".` : "No bookings assigned yet."}
        />
      ) : (
        <>
          <div className="flex flex-col gap-3 mb-6">
            {bookings.map((b) => (
              <div key={b._id} className="bg-slate-900 border border-slate-800 rounded-xl p-5">
                <div className="flex items-start justify-between gap-3 flex-wrap">
                  <div className="flex flex-col gap-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-xs text-slate-500 font-mono">
                        #{b._id.slice(-8).toUpperCase()}
                      </span>
                      <StatusBadge status={b.status} />
                      <span className={`text-xs font-semibold px-2 py-0.5 rounded-full ${
                        b.bookingType === "emergency"
                          ? "bg-red-900/40 text-red-400"
                          : "bg-slate-800 text-slate-400"
                      }`}>
                        {b.bookingType === "emergency" ? "Emergency" : "Non-Emergency"}
                      </span>
                    </div>
                    <p className="text-sm font-medium text-white mt-1">
                      {b.patientName}
                    </p>
                    <p className="text-xs text-slate-400">
                      {b.pickupLocation?.address}
                    </p>
                    <p className="text-xs text-slate-600 mt-1">{formatDate(b.createdAt)}</p>
                  </div>
                  <Link
                    to={`/driver/bookings/${b._id}`}
                    className="shrink-0 px-4 py-2 text-xs font-medium border border-slate-700 rounded-lg text-slate-300 hover:bg-slate-800 transition"
                  >
                    View Details
                  </Link>
                </div>
              </div>
            ))}
          </div>

          {pagination && pagination.totalPages > 1 && (
            <div className="flex items-center justify-between">
              <p className="text-sm text-slate-500">
                Page {pagination.page} of {pagination.totalPages}
              </p>
              <div className="flex gap-2">
                <button
                  onClick={() => setPage((p) => p - 1)}
                  disabled={page === 1}
                  className="px-3 py-1.5 text-sm border border-slate-700 rounded-lg text-slate-400 disabled:opacity-40 hover:bg-slate-800"
                >
                  Previous
                </button>
                <button
                  onClick={() => setPage((p) => p + 1)}
                  disabled={page === pagination.totalPages}
                  className="px-3 py-1.5 text-sm border border-slate-700 rounded-lg text-slate-400 disabled:opacity-40 hover:bg-slate-800"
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

export default DriverBookingsPage;
