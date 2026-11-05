import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { getMyBookingById, cancelBooking } from "../../services/booking.service";
import StatusBadge from "../../components/common/StatusBadge";
import PageHeading from "../../components/common/PageHeading";
import Loader from "../../components/common/Loader";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { formatDateTime } from "../../utils/formatDate";
import getErrorMessage from "../../utils/getErrorMessage";

// A simple labelled row for the detail grid
const DetailRow = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-0.5">{label}</p>
    <p className="text-sm text-gray-800">{value || "—"}</p>
  </div>
);

const BookingDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking]           = useState(null);
  const [loading, setLoading]           = useState(true);
  const [error, setError]               = useState("");
  const [cancelOpen, setCancelOpen]     = useState(false);
  const [cancelLoading, setCancelLoading] = useState(false);
  const [cancelError, setCancelError]   = useState("");

  useEffect(() => {
    const fetch = async () => {
      try {
        const res = await getMyBookingById(id);
        setBooking(res.data.data);
      } catch (err) {
        setError(getErrorMessage(err));
      } finally {
        setLoading(false);
      }
    };
    fetch();
  }, [id]);

  const handleCancel = async () => {
    setCancelLoading(true);
    setCancelError("");
    try {
      await cancelBooking(id, {});
      setCancelOpen(false);
      // Refresh the booking data after cancel
      const res = await getMyBookingById(id);
      setBooking(res.data.data);
    } catch (err) {
      setCancelError(getErrorMessage(err));
    } finally {
      setCancelLoading(false);
    }
  };

  if (loading) return <Loader />;

  if (error) {
    return (
      <div>
        <PageHeading title="Booking Details" />
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">{error}</div>
      </div>
    );
  }

  const ambulance = booking.assignedAmbulance;
  const driver    = booking.assignedDriver;
  const TRACKABLE = ["confirmed", "en_route", "arrived", "transporting"];

  return (
    <div className="max-w-2xl">
      <PageHeading
        title="Booking Details"
        subtitle={`ID: #${booking._id.slice(-8).toUpperCase()}`}
        action={
          <div className="flex gap-2">
            {TRACKABLE.includes(booking.status) && (
              <Link
                to={`/user/track/${booking._id}`}
                className="px-4 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition"
              >
                Track Ambulance
              </Link>
            )}
            <button
              onClick={() => navigate(-1)}
              className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
            >
              Back
            </button>
          </div>
        }
      />

      {/* Status banner */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
        <div className="flex items-center justify-between flex-wrap gap-3 mb-5">
          <StatusBadge status={booking.status} />
          <span className={`text-xs font-semibold px-3 py-1 rounded-full ${
            booking.bookingType === "emergency"
              ? "bg-red-50 text-red-600"
              : "bg-gray-100 text-gray-600"
          }`}>
            {booking.bookingType === "emergency" ? "Emergency" : "Non-Emergency"}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-5">
          <DetailRow label="Patient Name"   value={booking.patientName} />
          <DetailRow label="Patient Phone"  value={booking.patientPhone} />
          <DetailRow label="Pickup Address" value={booking.pickupLocation?.address} />
          <DetailRow label="Hospital"       value={booking.dropLocation?.address} />
          <DetailRow label="Booked On"      value={formatDateTime(booking.createdAt)} />
          {booking.scheduledAt && (
            <DetailRow label="Scheduled For" value={formatDateTime(booking.scheduledAt)} />
          )}
          {booking.cancelledAt && (
            <DetailRow label="Cancelled At" value={formatDateTime(booking.cancelledAt)} />
          )}
          {booking.completedAt && (
            <DetailRow label="Completed At" value={formatDateTime(booking.completedAt)} />
          )}
          {booking.cancelReason && (
            <DetailRow label="Cancel Reason" value={booking.cancelReason} />
          )}
        </div>

        {booking.emergencyDescription && (
          <div className="mt-5 pt-5 border-t border-gray-100">
            <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-1">Emergency Description</p>
            <p className="text-sm text-gray-700 leading-relaxed">{booking.emergencyDescription}</p>
          </div>
        )}
      </div>

      {/* Assigned ambulance */}
      {ambulance && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-4">Assigned Ambulance</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <DetailRow label="Registration" value={ambulance.registrationNumber} />
            <DetailRow label="Type"         value={ambulance.vehicleType} />
          </div>
        </div>
      )}

      {/* Assigned driver */}
      {driver && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-4">Assigned Driver / EMT</h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <DetailRow label="Name"           value={driver.user?.fullName} />
            <DetailRow label="Phone"          value={driver.user?.phone} />
            <DetailRow label="License"        value={driver.licenseNumber} />
            <DetailRow label="Driver Status"  value={driver.status} />
          </div>
        </div>
      )}

      {/* Cancel action — only available on pending */}
      {booking.status === "pending" && (
        <div className="bg-white rounded-2xl border border-red-100 p-6">
          <h3 className="text-sm font-semibold text-gray-800 mb-1">Cancel Booking</h3>
          <p className="text-xs text-gray-500 mb-4">
            You can cancel a booking while it is still pending. Once confirmed by dispatch, cancellation is no longer available.
          </p>
          {cancelError && (
            <p className="text-xs text-red-600 mb-3">{cancelError}</p>
          )}
          <button
            onClick={() => setCancelOpen(true)}
            className="px-4 py-2 text-sm font-medium border border-red-300 text-red-600 rounded-lg hover:bg-red-50 transition"
          >
            Cancel This Booking
          </button>
        </div>
      )}

      <ConfirmDialog
        open={cancelOpen}
        title="Cancel Booking"
        message="Are you sure you want to cancel this booking? This action cannot be undone."
        confirmLabel="Yes, Cancel"
        onConfirm={handleCancel}
        onCancel={() => setCancelOpen(false)}
        loading={cancelLoading}
      />
    </div>
  );
};

export default BookingDetailPage;
