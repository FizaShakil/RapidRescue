import { useState, useEffect, useRef, useCallback } from "react";
import { getBookingForTracking } from "../services/booking.service";
import getErrorMessage from "../utils/getErrorMessage";

const ACTIVE_TRACKING_STATUSES = ["confirmed", "en_route", "arrived", "transporting"];
const POLL_INTERVAL_MS = 15000;

const useTrackingPolling = (bookingId) => {
  const [booking, setBooking] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError]     = useState("");
  const intervalRef           = useRef(null);

  const stopPolling = useCallback(() => {
    if (intervalRef.current) {
      clearInterval(intervalRef.current);
      intervalRef.current = null;
    }
  }, []);

  const fetchBooking = useCallback(async () => {
    if (!bookingId) return null;
    try {
      const res = await getBookingForTracking(bookingId);
      const data = res.data.data;
      setBooking(data);
      setError("");
      return data;
    } catch (err) {
      setError(getErrorMessage(err));
      stopPolling();
      return null;
    }
  }, [bookingId, stopPolling]);

  useEffect(() => {
    let cancelled = false;

    const initialFetch = async () => {
      const data = await fetchBooking();
      if (cancelled) return;

      setLoading(false);

      // Only start the interval if the booking is currently in an active status
      if (data && ACTIVE_TRACKING_STATUSES.includes(data.status)) {
        intervalRef.current = setInterval(async () => {
          const updated = await fetchBooking();
          // Stop polling when booking leaves active window
          if (updated && !ACTIVE_TRACKING_STATUSES.includes(updated.status)) {
            stopPolling();
          }
        }, POLL_INTERVAL_MS);
      }
    };

    initialFetch();

    return () => {
      cancelled = true;
      stopPolling();
    };
  }, [fetchBooking, stopPolling]);

  return { booking, loading, error };
};

export default useTrackingPolling;
