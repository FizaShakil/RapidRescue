import { useEffect, useState, useCallback } from "react";
import { getCurrentAssignment, updateBookingStatus } from "../../services/driver.service";
import useGpsTracking from "../../hooks/useGpsTracking";
import MapView from "../../components/map/MapView";
import StatusBadge from "../../components/common/StatusBadge";
import Loader from "../../components/common/Loader";
import ConfirmDialog from "../../components/common/ConfirmDialog";
import { formatDateTime } from "../../utils/formatDate";
import getErrorMessage from "../../utils/getErrorMessage";

// Status the driver can progress to from each current status
const NEXT_STATUS = {
  confirmed:    { label: "Start — En Route",         value: "en_route" },
  en_route:     { label: "Arrived at Scene",          value: "arrived" },
  arrived:      { label: "Patient On Board",          value: "transporting" },
  transporting: { label: "Mark as Completed",        value: "completed" },
};

const ACTIVE_STATUSES = ["confirmed", "en_route", "arrived", "transporting"];

const InfoRow = ({ label, value }) => (
  <div>
    <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-0.5">{label}</p>
    <p className="text-sm text-white">{value || "—"}</p>
  </div>
);

const DriverAssignmentPage = () => {
  const [assignmentData, setAssignmentData] = useState(null);
  const [loading, setLoading]               = useState(true);
  const [error, setError]                   = useState("");
  const [statusDialog, setStatusDialog]     = useState(false);
  const [updating, setUpdating]             = useState(false);
  const [updateError, setUpdateError]       = useState("");

  const booking = assignmentData?.assignment || null;
  const isActive = booking ? ACTIVE_STATUSES.includes(booking.status) : false;

  // GPS tracking — active only while there's an active assignment
  const { location, permissionError, pushError } = useGpsTracking(isActive);

  const load = useCallback(async () => {
    try {
      const res = await getCurrentAssignment();
      setAssignmentData(res.data.data);
      setError("");
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const handleStatusAdvance = async () => {
    if (!booking) return;
    const next = NEXT_STATUS[booking.status];
    if (!next) return;

    setUpdating(true);
    setUpdateError("");
    try {
      await updateBookingStatus(booking._id, { status: next.value });
      setStatusDialog(false);
      await load(); // refresh to get new status
    } catch (err) {
      setUpdateError(getErrorMessage(err));
    } finally {
      setUpdating(false);
    }
  };

  if (loading) return <Loader />;

  if (!booking) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold text-white mb-6">My Assignment</h1>
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-8 text-center">
          <p className="text-slate-400 text-sm">No active assignment right now.</p>
          <p className="text-xs text-slate-600 mt-1">
            When dispatch assigns you a booking, it will appear here.
          </p>
        </div>
      </div>
    );
  }

  // Map markers
  const pickupLat = booking.pickupLocation?.lat;
  const pickupLng = booking.pickupLocation?.lng;
  const hasPickup = typeof pickupLat === "number" && typeof pickupLng === "number";

  const dropLat = booking.dropLocation?.lat;
  const dropLng = booking.dropLocation?.lng;
  const hasDrop = typeof dropLat === "number" && typeof dropLng === "number";

  // Driver's live GPS from the hook — this is real coordinates from the device
  const driverLat = location?.lat;
  const driverLng = location?.lng;
  const hasDriverLocation = typeof driverLat === "number" && typeof driverLng === "number";

  const mapCentre = hasDriverLocation
    ? [driverLat, driverLng]
    : hasPickup
    ? [pickupLat, pickupLng]
    : null;

  const nextAction = NEXT_STATUS[booking.status];

  return (
    <div className="max-w-3xl">
      <div className="flex items-center justify-between mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Active Assignment</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            #{booking._id.slice(-8).toUpperCase()}
          </p>
        </div>
        <StatusBadge status={booking.status} />
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-400">
          {error}
        </div>
      )}

      {/* GPS status banner */}
      <div className={`rounded-xl px-4 py-3 mb-5 text-sm flex items-start gap-3 ${
        permissionError
          ? "bg-red-900/30 border border-red-700 text-red-400"
          : hasDriverLocation
          ? "bg-green-900/30 border border-green-700 text-green-400"
          : "bg-amber-900/30 border border-amber-700 text-amber-400"
      }`}>
        <span className={`w-2 h-2 rounded-full mt-1.5 shrink-0 ${
          permissionError ? "bg-red-400" : hasDriverLocation ? "bg-green-400 animate-pulse" : "bg-amber-400"
        }`} />
        <div>
          {permissionError
            ? permissionError
            : hasDriverLocation
            ? `GPS active — sharing location with dispatch. Last: ${driverLat.toFixed(5)}, ${driverLng.toFixed(5)}`
            : "Waiting for GPS signal…"}
          {pushError && (
            <p className="text-amber-400 text-xs mt-1">{pushError}</p>
          )}
        </div>
      </div>

      {/* Map */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 mb-5">
        {mapCentre ? (
          <MapView
            centre={mapCentre}
            zoom={14}
            className="h-72"
            pickupMarker={hasPickup ? { lat: pickupLat, lng: pickupLng, label: `Pickup: ${booking.pickupLocation.address}` } : null}
            hospitalMarker={hasDrop ? { lat: dropLat, lng: dropLng, label: `Hospital: ${booking.dropLocation.address}` } : null}
            ambulanceMarker={hasDriverLocation ? { lat: driverLat, lng: driverLng, label: "Your Location" } : null}
          />
        ) : (
          <div className="h-48 flex items-center justify-center text-sm text-slate-500 bg-slate-800 rounded-xl">
            {permissionError
              ? "Map unavailable — GPS permission denied"
              : "Waiting for GPS coordinates…"}
          </div>
        )}
      </div>

      {/* Patient / booking info */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-4">
        <h2 className="text-sm font-semibold text-white border-b border-slate-800 pb-3 mb-4">
          Patient Information
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <InfoRow label="Patient Name"     value={booking.patientName} />
          <InfoRow label="Patient Phone"    value={booking.patientPhone} />
          <InfoRow label="Pickup Address"   value={booking.pickupLocation?.address} />
          <InfoRow label="Hospital"         value={booking.dropLocation?.address} />
          <InfoRow label="Type"             value={booking.bookingType === "emergency" ? "Emergency" : "Non-Emergency"} />
          <InfoRow label="Booked At"        value={formatDateTime(booking.createdAt)} />
        </div>
        {booking.emergencyDescription && (
          <div className="mt-4 pt-4 border-t border-slate-800">
            <InfoRow label="Emergency Description" value={booking.emergencyDescription} />
          </div>
        )}
      </div>

      {/* Ambulance info */}
      {assignmentData.assignedAmbulance && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-4">
          <h2 className="text-sm font-semibold text-white mb-4">Your Ambulance</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <InfoRow label="Registration" value={assignmentData.assignedAmbulance.registrationNumber} />
            <InfoRow label="Type"         value={assignmentData.assignedAmbulance.vehicleType} />
          </div>
        </div>
      )}

      {/* Status advance */}
      {nextAction && isActive && (
        <div className="bg-slate-900 border border-slate-700 rounded-2xl p-6">
          <h2 className="text-sm font-semibold text-white mb-2">Update Status</h2>
          <p className="text-xs text-slate-500 mb-4">
            Current status: <span className="text-white capitalize">{booking.status.replace("_", " ")}</span>
          </p>
          {updateError && (
            <p className="text-xs text-red-400 mb-3">{updateError}</p>
          )}
          <button
            onClick={() => setStatusDialog(true)}
            className="px-5 py-2.5 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition"
          >
            {nextAction.label}
          </button>
        </div>
      )}

      {booking.status === "completed" && (
        <div className="bg-green-900/20 border border-green-700 rounded-2xl p-6 text-center">
          <p className="text-green-400 font-semibold">Assignment Completed</p>
          <p className="text-xs text-slate-500 mt-1">
            GPS tracking has stopped. You are now available for new assignments.
          </p>
        </div>
      )}

      <ConfirmDialog
        open={statusDialog}
        title={nextAction?.label || "Update Status"}
        message={`Are you sure you want to mark this booking as "${nextAction?.value?.replace("_", " ")}"?`}
        confirmLabel="Yes, Update"
        onConfirm={handleStatusAdvance}
        onCancel={() => setStatusDialog(false)}
        loading={updating}
      />
    </div>
  );
};

export default DriverAssignmentPage;
