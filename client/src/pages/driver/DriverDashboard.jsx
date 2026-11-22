import { useEffect, useState, useCallback } from "react";
import { Link } from "react-router-dom";
import {
  getCurrentAssignment,
  getMyDriverProfile,
  updateMyStatus,
} from "../../services/driver.service";
import useAuth from "../../hooks/useAuth";
import Loader from "../../components/common/Loader";
import StatusBadge from "../../components/common/StatusBadge";
import getErrorMessage from "../../utils/getErrorMessage";

const InfoRow = ({ label, value }) => (
  <div>
    <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-0.5">{label}</p>
    <p className="text-sm text-white">{value || "—"}</p>
  </div>
);

const DriverDashboard = () => {
  const { user } = useAuth();

  // driverProfile holds the full driver doc (status, licenseNumber, etc.)
  const [profile, setProfile]   = useState(null);
  // assignmentData holds active booking + ambulance info
  const [assignment, setAssignment] = useState(null);

  const [loading, setLoading]   = useState(true);
  const [error, setError]       = useState("");
  const [toggling, setToggling] = useState(false);

  const load = useCallback(async () => {
    setError("");
    try {
      // Fetch both in parallel — profile always has status, assignment has booking
      const [profileRes, assignmentRes] = await Promise.all([
        getMyDriverProfile(),
        getCurrentAssignment(),
      ]);
      setProfile(profileRes.data.data);
      setAssignment(assignmentRes.data.data);
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => { load(); }, [load]);

  const toggleStatus = async () => {
    if (!profile) return;
    const next = profile.status === "on_duty" ? "off_duty" : "on_duty";
    setToggling(true);
    try {
      await updateMyStatus({ status: next });
      await load();
    } catch (err) {
      setError(getErrorMessage(err));
    } finally {
      setToggling(false);
    }
  };

  if (loading) return <Loader />;

  const currentStatus = profile?.status;
  const activeBooking = assignment?.assignment || null;
  // Button disabled when driver has an active booking (can't go off duty mid-job)
  const hasActiveJob  = activeBooking !== null;

  const statusColor =
    currentStatus === "on_duty"  ? "bg-green-400" :
    currentStatus === "en_route" ? "bg-amber-400" :
    currentStatus === "busy"     ? "bg-amber-400" :
    "bg-slate-500";

  return (
    <div className="max-w-2xl">
      <div className="mb-6">
        <h1 className="text-2xl font-bold text-white">Driver Dashboard</h1>
        <p className="text-slate-400 text-sm mt-0.5">Welcome, {user?.fullName}</p>
      </div>

      {error && (
        <div className="mb-4 p-4 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-400">
          {error}
        </div>
      )}

      {/* Status card */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-4">
        <div className="flex items-center justify-between mb-4">
          <h2 className="text-sm font-semibold text-white">Your Status</h2>
          <button
            onClick={toggleStatus}
            disabled={toggling || !profile || hasActiveJob}
            className={`px-4 py-1.5 text-xs font-semibold rounded-lg transition
              disabled:opacity-40 disabled:cursor-not-allowed ${
              currentStatus === "on_duty"
                ? "bg-slate-700 text-white hover:bg-slate-600"
                : "bg-green-700 text-white hover:bg-green-600"
            }`}
          >
            {toggling
              ? "Updating..."
              : currentStatus === "on_duty"
              ? "Go Off Duty"
              : "Go On Duty"}
          </button>
        </div>

        <div className="flex items-center gap-3">
          <span className={`w-3 h-3 rounded-full ${statusColor}`} />
          <span className="text-white font-medium capitalize">
            {currentStatus?.replace(/_/g, " ") || "Unknown"}
          </span>
        </div>

        {hasActiveJob && (
          <p className="text-xs text-slate-500 mt-2">
            Cannot change status while assigned to an active booking.
          </p>
        )}
      </div>

      {/* Driver profile info */}
      {profile && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-4">
          <h2 className="text-sm font-semibold text-white mb-4">Driver Profile</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <InfoRow label="License Number"  value={profile.licenseNumber} />
            <InfoRow label="Certifications"  value={profile.certifications?.join(", ") || "None"} />
          </div>
        </div>
      )}

      {/* Active assignment */}
      {activeBooking ? (
        <div className="bg-slate-900 border border-red-800 rounded-2xl p-6 mb-4">
          <div className="flex items-center justify-between mb-4">
            <h2 className="text-sm font-semibold text-white">Active Assignment</h2>
            <StatusBadge status={activeBooking.status} />
          </div>
          <div className="grid sm:grid-cols-2 gap-4 mb-4">
            <InfoRow label="Patient"       value={activeBooking.patientName} />
            <InfoRow label="Patient Phone" value={activeBooking.patientPhone} />
            <InfoRow label="Pickup"        value={activeBooking.pickupLocation?.address} />
            <InfoRow label="Hospital"      value={activeBooking.dropLocation?.address} />
            <InfoRow label="Type"
              value={activeBooking.bookingType === "emergency" ? "Emergency" : "Non-Emergency"}
            />
          </div>
          <Link
            to="/driver/assignment"
            className="inline-block px-5 py-2 bg-red-600 text-white text-sm font-semibold rounded-lg hover:bg-red-700 transition"
          >
            Open Assignment
          </Link>
        </div>
      ) : (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 text-center">
          <p className="text-slate-400 text-sm">No active assignment at this time.</p>
          <p className="text-xs text-slate-600 mt-1">
            {currentStatus === "on_duty"
              ? "You are on duty. Dispatch will assign a booking shortly."
              : "Go on duty to start receiving assignments."}
          </p>
        </div>
      )}
    </div>
  );
};

export default DriverDashboard;
