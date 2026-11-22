import { useEffect, useState } from "react";
import { useParams, useNavigate } from "react-router-dom";
import {
  getAssignedBookingById,
  getPatientMedicalProfile,
} from "../../services/driver.service";
import StatusBadge from "../../components/common/StatusBadge";
import Loader from "../../components/common/Loader";
import { formatDateTime } from "../../utils/formatDate";
import getErrorMessage from "../../utils/getErrorMessage";

// Statuses where the driver is authorised to view the patient's medical profile
const MEDICAL_VISIBLE_STATUSES = ["confirmed", "en_route", "arrived", "transporting"];

const InfoRow = ({ label, value }) => (
  <div>
    <p className="text-xs text-slate-500 font-medium uppercase tracking-wide mb-0.5">
      {label}
    </p>
    <p className="text-sm text-white">{value || "—"}</p>
  </div>
);

const DriverBookingDetailPage = () => {
  const { id } = useParams();
  const navigate = useNavigate();

  const [booking, setBooking]         = useState(null);
  const [medical, setMedical]         = useState(null);
  const [loadingBooking, setLoadingBooking] = useState(true);
  const [loadingMedical, setLoadingMedical] = useState(false);
  const [bookingError, setBookingError]     = useState("");
  const [medicalError, setMedicalError]     = useState("");

  // Load booking detail
  useEffect(() => {
    const load = async () => {
      try {
        const res = await getAssignedBookingById(id);
        setBooking(res.data.data);
      } catch (err) {
        setBookingError(getErrorMessage(err));
      } finally {
        setLoadingBooking(false);
      }
    };
    load();
  }, [id]);

  // Load medical profile — only when booking is in an active status
  // Backend also enforces this — it will 404 if status is not active
  useEffect(() => {
    if (!booking) return;
    if (!MEDICAL_VISIBLE_STATUSES.includes(booking.status)) return;

    const loadMedical = async () => {
      setLoadingMedical(true);
      try {
        const res = await getPatientMedicalProfile(id);
        setMedical(res.data.data);
      } catch (err) {
        // 404 means patient has no medical profile — not a critical error
        if (err?.response?.status !== 404) {
          setMedicalError(getErrorMessage(err));
        }
      } finally {
        setLoadingMedical(false);
      }
    };
    loadMedical();
  }, [booking, id]);

  if (loadingBooking) return <Loader />;

  if (bookingError) {
    return (
      <div className="max-w-2xl">
        <h1 className="text-2xl font-bold text-white mb-4">Booking Detail</h1>
        <div className="p-4 bg-red-900/30 border border-red-700 rounded-lg text-sm text-red-400">
          {bookingError}
        </div>
      </div>
    );
  }

  const isActive = MEDICAL_VISIBLE_STATUSES.includes(booking.status);

  return (
    <div className="max-w-2xl">
      {/* Header */}
      <div className="flex items-start justify-between gap-3 mb-6">
        <div>
          <h1 className="text-2xl font-bold text-white">Booking Detail</h1>
          <p className="text-slate-400 text-sm mt-0.5">
            #{booking._id.slice(-8).toUpperCase()}
          </p>
        </div>
        <div className="flex items-center gap-3">
          <StatusBadge status={booking.status} />
          <button
            onClick={() => navigate(-1)}
            className="px-4 py-1.5 border border-slate-700 rounded-lg text-xs text-slate-400 hover:bg-slate-800 transition"
          >
            Back
          </button>
        </div>
      </div>

      {/* Patient & booking info */}
      <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-4">
        <h2 className="text-sm font-semibold text-white border-b border-slate-800 pb-3 mb-4">
          Patient Information
        </h2>
        <div className="grid sm:grid-cols-2 gap-4">
          <InfoRow label="Patient Name"   value={booking.patientName} />
          <InfoRow label="Patient Phone"  value={booking.patientPhone} />
          <InfoRow label="Pickup Address" value={booking.pickupLocation?.address} />
          <InfoRow label="Hospital"       value={booking.dropLocation?.address} />
          <InfoRow
            label="Booking Type"
            value={booking.bookingType === "emergency" ? "Emergency" : "Non-Emergency"}
          />
          <InfoRow label="Booked At"      value={formatDateTime(booking.createdAt)} />
          {booking.completedAt && (
            <InfoRow label="Completed At" value={formatDateTime(booking.completedAt)} />
          )}
        </div>
        {booking.emergencyDescription && (
          <div className="mt-4 pt-4 border-t border-slate-800">
            <InfoRow
              label="Emergency Description"
              value={booking.emergencyDescription}
            />
          </div>
        )}
      </div>

      {/* Ambulance */}
      {booking.assignedAmbulance && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-6 mb-4">
          <h2 className="text-sm font-semibold text-white mb-4">Ambulance</h2>
          <div className="grid sm:grid-cols-2 gap-4">
            <InfoRow
              label="Registration"
              value={booking.assignedAmbulance.registrationNumber}
            />
            <InfoRow label="Type" value={booking.assignedAmbulance.vehicleType} />
          </div>
        </div>
      )}

      {/* Medical profile — only shown for active bookings */}
      {isActive && (
        <div className="bg-slate-900 border border-amber-800/50 rounded-2xl p-6 mb-4">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <h2 className="text-sm font-semibold text-white">Patient Medical Profile</h2>
            <span className="text-xs text-amber-400 bg-amber-900/30 px-2 py-0.5 rounded-full border border-amber-800">
              Active job only
            </span>
          </div>

          {loadingMedical && (
            <p className="text-sm text-slate-400">Loading medical information…</p>
          )}

          {medicalError && (
            <p className="text-sm text-red-400">{medicalError}</p>
          )}

          {!loadingMedical && !medicalError && !medical && (
            <p className="text-sm text-slate-500">
              No medical profile on file for this patient.
            </p>
          )}

          {medical && (
            <div className="flex flex-col gap-4">
              <div className="grid sm:grid-cols-2 gap-4">
                <InfoRow label="Patient Name"  value={medical.patientName} />
                <InfoRow label="Blood Group"   value={medical.medicalProfile?.bloodGroup} />
              </div>

              {medical.medicalProfile?.allergies?.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">
                    Allergies
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {medical.medicalProfile.allergies.map((a) => (
                      <span
                        key={a}
                        className="px-2 py-0.5 bg-red-900/30 border border-red-800 text-red-300 text-xs rounded-full"
                      >
                        {a}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {medical.medicalProfile?.chronicConditions?.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">
                    Chronic Conditions
                  </p>
                  <div className="flex flex-wrap gap-2">
                    {medical.medicalProfile.chronicConditions.map((c) => (
                      <span
                        key={c}
                        className="px-2 py-0.5 bg-slate-800 border border-slate-700 text-slate-300 text-xs rounded-full"
                      >
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              )}

              {medical.medicalProfile?.currentMedications?.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">
                    Current Medications
                  </p>
                  <p className="text-sm text-white">
                    {medical.medicalProfile.currentMedications.join(", ")}
                  </p>
                </div>
              )}

              {medical.medicalProfile?.emergencyContacts?.length > 0 && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wide mb-2">
                    Emergency Contacts
                  </p>
                  <div className="flex flex-col gap-2">
                    {medical.medicalProfile.emergencyContacts.map((c, i) => (
                      <div
                        key={i}
                        className="flex items-center justify-between bg-slate-800 rounded-lg px-4 py-2 text-sm"
                      >
                        <span className="text-white">{c.name}</span>
                        <span className="text-slate-400">{c.relation}</span>
                        <span className="text-slate-300 font-mono">{c.phone}</span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {medical.medicalProfile?.notes && (
                <div>
                  <p className="text-xs text-slate-500 uppercase tracking-wide mb-1">Notes</p>
                  <p className="text-sm text-slate-300 leading-relaxed">
                    {medical.medicalProfile.notes}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Not active — medical info deliberately withheld */}
      {!isActive && (
        <div className="bg-slate-900 border border-slate-800 rounded-2xl p-5 text-center text-sm text-slate-500">
          Patient medical information is only accessible during an active booking.
        </div>
      )}
    </div>
  );
};

export default DriverBookingDetailPage;
