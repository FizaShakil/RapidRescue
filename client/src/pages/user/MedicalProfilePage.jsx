import { useEffect, useState } from "react";
import {
  getMyMedicalProfile,
  createMedicalProfile,
  updateMedicalProfile,
} from "../../services/medical.service";
import PageHeading from "../../components/common/PageHeading";
import FormInput from "../../components/common/FormInput";
import FormError from "../../components/common/FormError";
import Button from "../../components/common/Button";
import Loader from "../../components/common/Loader";
import getErrorMessage from "../../utils/getErrorMessage";

const BLOOD_GROUPS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
const EMPTY_CONTACT = { name: "", phone: "", relation: "" };

const EMPTY_FORM = {
  bloodGroup: "",
  allergies: "",
  chronicConditions: "",
  currentMedications: "",
  notes: "",
  emergencyContacts: [{ ...EMPTY_CONTACT }],
};

// Turn a comma-separated string into a clean string array for the backend
const toArray = (str) => str.split(",").map((s) => s.trim()).filter(Boolean);

// Turn a string array from the backend into a comma-separated display string
const toStr = (arr) => (Array.isArray(arr) ? arr.join(", ") : "");

const validate = (form) => {
  const errors = {};
  form.emergencyContacts.forEach((c, i) => {
    if (c.name.trim() && !c.phone.trim()) {
      errors[`contact_${i}_phone`] = "Phone is required when name is provided";
    }
    if (c.phone.trim() && !c.name.trim()) {
      errors[`contact_${i}_name`] = "Name is required when phone is provided";
    }
  });
  if (form.notes.length > 500) {
    errors.notes = "Notes cannot exceed 500 characters";
  }
  return errors;
};

const MedicalProfilePage = () => {
  const [profile, setProfile]   = useState(null);
  const [form, setForm]         = useState(EMPTY_FORM);
  const [errors, setErrors]     = useState({});
  const [loading, setLoading]   = useState(true);
  const [saving, setSaving]     = useState(false);
  const [apiError, setApiError] = useState("");
  const [success, setSuccess]   = useState("");

  useEffect(() => {
    const load = async () => {
      try {
        const res = await getMyMedicalProfile();
        const p = res.data.data;
        setProfile(p);
        setForm({
          bloodGroup:         p.bloodGroup || "",
          allergies:          toStr(p.allergies),
          chronicConditions:  toStr(p.chronicConditions),
          currentMedications: toStr(p.currentMedications),
          notes:              p.notes || "",
          emergencyContacts:
            p.emergencyContacts?.length
              ? p.emergencyContacts.map((c) => ({
                  name: c.name || "",
                  phone: c.phone || "",
                  relation: c.relation || "",
                }))
              : [{ ...EMPTY_CONTACT }],
        });
      } catch (err) {
        // 404 = no profile yet, not an error state
        if (err?.response?.status !== 404) {
          setApiError(getErrorMessage(err));
        }
      } finally {
        setLoading(false);
      }
    };
    load();
  }, []);

  const handleChange = (e) => {
    const { name, value } = e.target;
    setForm((prev) => ({ ...prev, [name]: value }));
    setErrors((prev) => ({ ...prev, [name]: "" }));
    setApiError("");
    setSuccess("");
  };

  const handleContactChange = (index, field, value) => {
    setForm((prev) => {
      const contacts = [...prev.emergencyContacts];
      contacts[index] = { ...contacts[index], [field]: value };
      return { ...prev, emergencyContacts: contacts };
    });
    setErrors((prev) => ({ ...prev, [`contact_${index}_${field}`]: "" }));
  };

  const addContact = () => {
    if (form.emergencyContacts.length >= 3) return;
    setForm((prev) => ({
      ...prev,
      emergencyContacts: [...prev.emergencyContacts, { ...EMPTY_CONTACT }],
    }));
  };

  const removeContact = (index) => {
    setForm((prev) => ({
      ...prev,
      emergencyContacts: prev.emergencyContacts.filter((_, i) => i !== index),
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setApiError("");
    setSuccess("");

    const validationErrors = validate(form);
    if (Object.keys(validationErrors).length) {
      setErrors(validationErrors);
      return;
    }

    // Only send contacts that have at least a name+phone
    const contacts = form.emergencyContacts
      .filter((c) => c.name.trim() && c.phone.trim())
      .map((c) => ({
        name: c.name.trim(),
        phone: c.phone.trim(),
        relation: c.relation.trim() || undefined,
      }));

    const payload = {
      bloodGroup:         form.bloodGroup || undefined,
      allergies:          toArray(form.allergies),
      chronicConditions:  toArray(form.chronicConditions),
      currentMedications: toArray(form.currentMedications),
      emergencyContacts:  contacts,
      notes:              form.notes.trim() || undefined,
    };

    setSaving(true);
    try {
      const fn = profile ? updateMedicalProfile : createMedicalProfile;
      const res = await fn(payload);
      setProfile(res.data.data);
      setSuccess("Medical profile saved successfully.");
    } catch (err) {
      setApiError(getErrorMessage(err));
    } finally {
      setSaving(false);
    }
  };

  if (loading) return <Loader />;

  return (
    <div className="max-w-2xl">
      <PageHeading
        title="Medical Profile"
        subtitle="Shared with EMTs at the time of your booking. Keep this up to date."
      />

      <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-3 mb-5 text-sm text-amber-800">
        This information is sensitive and is only visible to assigned EMTs during an active booking.
      </div>

      <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-6">
        <FormError message={apiError} />

        {success && (
          <div className="px-4 py-3 bg-green-50 border border-green-200 rounded-lg text-sm text-green-700">
            {success}
          </div>
        )}

        {/* Medical info card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col gap-5">
          <h2 className="text-sm font-semibold text-gray-800 border-b border-gray-100 pb-3">
            Medical Information
          </h2>

          <div className="flex flex-col gap-1">
            <label htmlFor="bloodGroup" className="text-sm font-medium text-gray-700">
              Blood Group
            </label>
            <select
              id="bloodGroup"
              name="bloodGroup"
              value={form.bloodGroup}
              onChange={handleChange}
              className="px-4 py-2.5 border border-gray-300 rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-500 bg-white"
            >
              <option value="">Select blood group</option>
              {BLOOD_GROUPS.map((g) => (
                <option key={g} value={g}>{g}</option>
              ))}
            </select>
          </div>

          <FormInput
            label="Allergies"
            id="allergies"
            name="allergies"
            type="text"
            placeholder="e.g. Penicillin, Aspirin, Latex (comma-separated)"
            value={form.allergies}
            onChange={handleChange}
          />

          <FormInput
            label="Chronic Conditions"
            id="chronicConditions"
            name="chronicConditions"
            type="text"
            placeholder="e.g. Diabetes, Hypertension (comma-separated)"
            value={form.chronicConditions}
            onChange={handleChange}
          />

          <FormInput
            label="Current Medications"
            id="currentMedications"
            name="currentMedications"
            type="text"
            placeholder="e.g. Metformin, Lisinopril (comma-separated)"
            value={form.currentMedications}
            onChange={handleChange}
          />

          <div className="flex flex-col gap-1">
            <label htmlFor="notes" className="text-sm font-medium text-gray-700">
              Additional Notes
              <span className="text-gray-400 font-normal ml-1">
                ({form.notes.length}/500)
              </span>
            </label>
            <textarea
              id="notes"
              name="notes"
              rows={3}
              maxLength={500}
              placeholder="Any other information for emergency responders..."
              value={form.notes}
              onChange={handleChange}
              className={`px-4 py-2.5 border rounded-lg text-sm outline-none focus:ring-2 focus:ring-red-500 resize-none ${
                errors.notes ? "border-red-400 bg-red-50" : "border-gray-300"
              }`}
            />
            {errors.notes && <p className="text-xs text-red-500">{errors.notes}</p>}
          </div>
        </div>

        {/* Emergency contacts card */}
        <div className="bg-white rounded-2xl border border-gray-100 shadow-sm p-6 flex flex-col gap-4">
          <div className="flex items-center justify-between border-b border-gray-100 pb-3">
            <h2 className="text-sm font-semibold text-gray-800">
              Emergency Contacts
              <span className="text-gray-400 font-normal ml-1">(max 3)</span>
            </h2>
            {form.emergencyContacts.length < 3 && (
              <button
                type="button"
                onClick={addContact}
                className="text-xs font-medium text-red-600 hover:underline"
              >
                + Add Contact
              </button>
            )}
          </div>

          {form.emergencyContacts.map((contact, index) => (
            <div key={index} className="flex flex-col gap-3 pb-4 border-b border-gray-50 last:border-0 last:pb-0">
              <div className="flex items-center justify-between">
                <span className="text-xs font-medium text-gray-500">
                  Contact {index + 1}
                </span>
                {form.emergencyContacts.length > 1 && (
                  <button
                    type="button"
                    onClick={() => removeContact(index)}
                    className="text-xs text-red-500 hover:underline"
                  >
                    Remove
                  </button>
                )}
              </div>
              <div className="grid sm:grid-cols-3 gap-3">
                <FormInput
                  label="Name"
                  id={`contact_${index}_name`}
                  type="text"
                  placeholder="Full name"
                  value={contact.name}
                  onChange={(e) => handleContactChange(index, "name", e.target.value)}
                  error={errors[`contact_${index}_name`]}
                />
                <FormInput
                  label="Phone"
                  id={`contact_${index}_phone`}
                  type="tel"
                  placeholder="03001234567"
                  value={contact.phone}
                  onChange={(e) => handleContactChange(index, "phone", e.target.value)}
                  error={errors[`contact_${index}_phone`]}
                />
                <FormInput
                  label="Relation"
                  id={`contact_${index}_relation`}
                  type="text"
                  placeholder="e.g. Father"
                  value={contact.relation}
                  onChange={(e) => handleContactChange(index, "relation", e.target.value)}
                />
              </div>
            </div>
          ))}
        </div>

        <Button type="submit" loading={saving}>
          {profile ? "Update Medical Profile" : "Save Medical Profile"}
        </Button>
      </form>

      <p className="text-xs text-gray-400 mt-4 text-center">
        Your data is protected and only accessed during active ambulance dispatch.
      </p>
    </div>
  );
};

export default MedicalProfilePage;
