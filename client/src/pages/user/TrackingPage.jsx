import { useParams, Link } from "react-router-dom";
import useTrackingPolling from "../../hooks/useTrackingPolling";
import MapView from "../../components/map/MapView";
import StatusBadge from "../../components/common/StatusBadge";
import Loader from "../../components/common/Loader";
import PageHeading from "../../components/common/PageHeading";
import { formatDateTime } from "../../utils/formatDate";

// Statuses where live location makes sense to display
const ACTIVE_STATUSES = ["confirmed", "en_route", "arrived", "transporting"];

// Small info row for the detail grid
const InfoRow = ({ label, value }) => (
  <div>
    <p className="text-xs text-gray-400 font-medium uppercase tracking-wide mb-0.5">{label}</p>
    <p className="text-sm text-gray-800">{value || "—"}</p>
  </div>
);

const TrackingPage = () => {
  const { id } = useParams();
  const { booking, loading, error } = useTrackingPolling(id);

  if (loading) return <Loader />;

  if (error) {
    return (
      <div>
        <PageHeading title="Track Ambulance" />
        <div className="p-4 bg-red-50 border border-red-200 rounded-lg text-sm text-red-600">
          {error}
        </div>
      </div>
    );
  }

  // booking can be null if the fetch failed then recovered — guard before destructuring
  if (!booking) {
    return (
      <div>
        <PageHeading title="Track Ambulance" />
        <div className="p-4 bg-gray-50 border border-gray-200 rounded-lg text-sm text-gray-500">
          Booking data is not available.
        </div>
      </div>
    );
  }

  const ambulance = booking.assignedAmbulance;
  const driver    = booking.assignedDriver;

  // Resolve ambulance coordinates (stored on the Driver document, returned via populate)
  const ambulanceLat = driver?.currentLocation?.lat;
  const ambulanceLng = driver?.currentLocation?.lng;
  const hasAmbulanceLocation = typeof ambulanceLat === "number" && typeof ambulanceLng === "number";

  // Pickup coordinates from the booking
  const pickupLat = booking.pickupLocation?.lat;
  const pickupLng = booking.pickupLocation?.lng;
  const hasPickup = typeof pickupLat === "number" && typeof pickupLng === "number";

  const dropLat = booking.dropLocation?.lat;
  const dropLng = booking.dropLocation?.lng;
  const hasDrop = typeof dropLat === "number" && typeof dropLng === "number";

  // Determine map centre: prefer ambulance location, then pickup
  const mapCentre = hasAmbulanceLocation
    ? [ambulanceLat, ambulanceLng]
    : hasPickup
    ? [pickupLat, pickupLng]
    : null;

  const isActive = ACTIVE_STATUSES.includes(booking.status);

  return (
    <div className="max-w-3xl">
      <PageHeading
        title="Track Ambulance"
        subtitle={`Booking #${booking._id.slice(-8).toUpperCase()}`}
        action={
          <Link
            to={`/user/bookings/${booking._id}`}
            className="px-4 py-2 border border-gray-200 rounded-lg text-sm text-gray-600 hover:bg-gray-50"
          >
            Booking Details
          </Link>
        }
      />

      {/* Status + polling indicator */}
      <div className="flex items-center gap-3 mb-5">
        <StatusBadge status={booking.status} />
        {isActive && (
          <span className="flex items-center gap-1.5 text-xs text-gray-400">
            <span className="w-2 h-2 rounded-full bg-green-400 animate-pulse" />
            Location updates every 15 seconds
          </span>
        )}
        {!isActive && (
          <span className="text-xs text-gray-400">
            {booking.status === "completed" ? "Booking completed — tracking ended" : "Tracking not active for this status"}
          </span>
        )}
      </div>

      {/* Map */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-4 mb-5">
        {mapCentre ? (
          <>
            <MapView
              centre={mapCentre}
              zoom={14}
              className="h-80"
              pickupMarker={hasPickup ? { lat: pickupLat, lng: pickupLng, label: `Pickup: ${booking.pickupLocation.address}` } : null}
              hospitalMarker={hasDrop ? { lat: dropLat, lng: dropLng, label: `Hospital: ${booking.dropLocation.address}` } : null}
              ambulanceMarker={hasAmbulanceLocation ? { lat: ambulanceLat, lng: ambulanceLng, label: `Ambulance — ${driver?.user?.fullName || "Driver"}` } : null}
            />
            <div className="flex flex-wrap gap-4 mt-3 text-xs text-gray-500">
              <span className="flex items-center gap-1.5">
                <span className="w-3 h-3 rounded-full bg-blue-500 inline-block" /> Pickup location
              </span>
              {hasDrop && (
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-gray-400 inline-block" /> Hospital
                </span>
              )}
              {hasAmbulanceLocation && (
                <span className="flex items-center gap-1.5">
                  <span className="w-3 h-3 rounded-full bg-red-500 inline-block" /> Ambulance
                </span>
              )}
            </div>
          </>
        ) : (
          <div className="h-48 flex items-center justify-center text-sm text-gray-400 bg-gray-50 rounded-xl">
            {isActive
              ? "Map coordinates are not available yet. The driver may not have started location updates."
              : "No map available for this booking status."}
          </div>
        )}
      </div>

      {/* Booking info */}
      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
        <h3 className="text-sm font-semibold text-gray-800 mb-4 border-b border-gray-100 pb-3">
          Booking Information
        </h3>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <InfoRow label="Patient"        value={booking.patientName} />
          <InfoRow label="Patient Phone"  value={booking.patientPhone} />
          <InfoRow label="Pickup Address" value={booking.pickupLocation?.address} />
          <InfoRow label="Hospital"       value={booking.dropLocation?.address} />
          <InfoRow label="Type"           value={booking.bookingType === "emergency" ? "Emergency" : "Non-Emergency"} />
          <InfoRow label="Booked On"      value={formatDateTime(booking.createdAt)} />
          {booking.completedAt && (
            <InfoRow label="Completed At" value={formatDateTime(booking.completedAt)} />
          )}
        </div>
        {booking.emergencyDescription && (
          <div className="mt-4 pt-4 border-t border-gray-50">
            <InfoRow label="Emergency Description" value={booking.emergencyDescription} />
          </div>
        )}
      </div>

      {/* Ambulance info */}
      {ambulance && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-4 border-b border-gray-100 pb-3">
            Assigned Ambulance
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <InfoRow label="Registration" value={ambulance.registrationNumber} />
            <InfoRow label="Type"         value={ambulance.vehicleType} />
          </div>
        </div>
      )}

      {/* Driver info */}
      {driver && (
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 mb-4">
          <h3 className="text-sm font-semibold text-gray-800 mb-4 border-b border-gray-100 pb-3">
            Driver / EMT
          </h3>
          <div className="grid sm:grid-cols-2 gap-4">
            <InfoRow label="Name"         value={driver.user?.fullName} />
            <InfoRow label="Phone"        value={driver.user?.phone} />
            <InfoRow label="License"      value={driver.licenseNumber} />
            <InfoRow label="Status"       value={driver.status} />
            <InfoRow
              label="Last Known Location"
              value={hasAmbulanceLocation
                ? `${ambulanceLat.toFixed(5)}, ${ambulanceLng.toFixed(5)}`
                : "Not yet available"}
            />
          </div>
        </div>
      )}

      {/* No assignment yet */}
      {!ambulance && !driver && booking.status === "pending" && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 text-sm text-amber-800">
          Your booking is pending. An ambulance and driver will be assigned by the dispatch team shortly.
        </div>
      )}

      <p className="text-xs text-gray-400 mt-4 text-center">
        Location data is fetched by polling the server every 15 seconds. This is not real-time GPS streaming.
      </p>
    </div>
  );
};

export default TrackingPage;
