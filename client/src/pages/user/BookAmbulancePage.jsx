import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { createBooking } from "../../services/booking.service";
import PageHeading from "../../components/common/PageHeading";
import FormInput from "../../components/common/FormInput";
import FormError from "../../components/common/FormError";
import Button from "../../components/common/Button";
import getErrorMessage from "../../utils/getErrorMessage";

const INITIAL = {
  bookingType: "emergency",
  patientName: "",
  patientPhone: "",
  pickupAddress: "",
  hospitalName: "",
  hospitalAddress: "",
  emergencyDescription: "",
  scheduledAt: "",
};

const validate = (form) => {
  const errors = {};
  if (!form.patientName.trim())    errors.patientName    = "Patient name is required";
  if (!form.patientPhone.trim())   errors.patientPhone   = "Patient phone is required";
  if (!form.pickupAddress.trim())  errors.pickupAddress  = "Pickup address is required";
  if (form.bookingType === "non_emergency" && !form.scheduledAt)
    errors.scheduledAt = "Scheduled date and time is required for non-emergency bookings";
  return errors;
};

const BookAmbulancePage = () => {
  const navigate = useNavigate();
  const [form, setForm]       = useState(INITIAL);
  const [errors, setErrors]   = useState({});
  const [apiError, setApiError] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false); // prevent duplicate submit

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setApiError("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    if (submitted) return; // guard against double-click

    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    // Build the payload exactly as the backend expects
    const payload = {
      bookingType: form.bookingType,
      patientName: form.patientName,
      patientPhone: form.patientPhone,
      pickupLocation: { address: form.pickupAddress },
      emergencyDescription: form.emergencyDescription || undefined,
    };

    // Only include dropLocation if a hospital address was provided
    if (form.hospitalAddress.trim()) {
      payload.dropLocation = { address: form.hospitalAddress.trim() };
    }

    if (form.bookingType === "non_emergency") {
      payload.scheduledAt = form.scheduledAt;
    }

    setLoading(true);
    setApiError("");

    try {
      setSubmitted(true);
      await createBooking(payload);
      navigate("/user/bookings");
    } catch (err) {
      setSubmitted(false); // allow retry on error
      setApiError(getErrorMessage(err));
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="max-w-2xl">
      <PageHeading
        title="Book an Ambulance"
        subtitle="Fill in the details below to request ambulance dispatch."
      />

      <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 sm:p-8">
        <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-5">
          <FormError message={apiError} />

          {/* Booking type */}
          <div className="flex flex-col gap-1">
            <label className="text-sm font-medium text-gray-700">Booking Type</label>
            <div className="flex gap-3">
              {[
                { value: "emergency",     label: "Emergency" },
                { value: "non_emergency", label: "Non-Emergency" },
              ].map((opt) => (
                <label
                  key={opt.value}
                  className={`flex-1 flex items-center justify-center gap-2 px-4 py-3 border rounded-lg cursor-pointer text-sm font-medium transition ${
                    form.bookingType === opt.value
                      ? "border-red-500 bg-red-50 text-red-700"
                      : "border-gray-200 text-gray-600 hover:border-gray-300"
                  }`}
                >
                  <input
                    type="radio"
                    name="bookingType"
                    value={opt.value}
                    checked={form.bookingType === opt.value}
                    onChange={handleChange}
                    className="sr-only"
                  />
                  {opt.label}
                </label>
              ))}
            </div>
          </div>

          {/* Patient info */}
          <div className="grid sm:grid-cols-2 gap-4">
            <FormInput
              label="Patient Name"
              id="patientName"
              name="patientName"
              type="text"
              placeholder="Full name of the patient"
              value={form.patientName}
              onChange={handleChange}
              error={errors.patientName}
            />
            <FormInput
              label="Patient Phone"
              id="patientPhone"
              name="patientPhone"
              type="tel"
              placeholder="03001234567"
              value={form.patientPhone}
              onChange={handleChange}
              error={errors.patientPhone}
            />
          </div>

          {/* Pickup */}
          <FormInput
            label="Pickup Address"
            id="pickupAddress"
            name="pickupAddress"
            type="text"
            placeholder="Where is the patient right now?"
            value={form.pickupAddress}
            onChange={handleChange}
            error={errors.pickupAddress}
          />

          {/* Hospital (optional) */}
          <div className="grid sm:grid-cols-2 gap-4">
            <FormInput
              label="Hospital Name (optional)"
              id="hospitalName"
              name="hospitalName"
              type="text"
              placeholder="Destination hospital"
              value={form.hospitalName}
              onChange={handleChange}
            />
            <FormInput
              label="Hospital Address (optional)"
              id="hospitalAddress"
              name="hospitalAddress"
              type="text"
              placeholder="Hospital street address"
              value={form.hospitalAddress}
              onChange={handleChange}
            />
          </div>

          {/* Emergency description */}
          <div className="flex flex-col gap-1">
            <label htmlFor="emergencyDescription" className="text-sm font-medium text-gray-700">
              Emergency Description <span className="text-gray-400 font-normal">(optional)</span>
            </label>
            <textarea
              id="emergencyDescription"
              name="emergencyDescription"
              rows={3}
              placeholder="Briefly describe the emergency or medical situation..."
              value={form.emergencyDescription}
              onChange={handleChange}
              className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-500 focus:border-transparent resize-none"
            />
          </div>

          {/* Scheduled date — only for non_emergency */}
          {form.bookingType === "non_emergency" && (
            <FormInput
              label="Scheduled Date & Time"
              id="scheduledAt"
              name="scheduledAt"
              type="datetime-local"
              value={form.scheduledAt}
              onChange={handleChange}
              error={errors.scheduledAt}
            />
          )}

          {form.bookingType === "emergency" && (
            <p className="text-xs text-red-600 bg-red-50 border border-red-100 rounded-lg px-4 py-3">
              For life-threatening emergencies also call your local emergency services (115 / 1122).
            </p>
          )}

          <Button type="submit" loading={loading} disabled={submitted && !apiError}>
            {form.bookingType === "emergency" ? "Request Emergency Dispatch" : "Schedule Booking"}
          </Button>
        </form>
      </div>
    </div>
  );
};

export default BookAmbulancePage;
