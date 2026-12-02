import { useState, useEffect, useRef, useCallback } from "react";
import { updateMyLocation } from "../services/driver.service";

const MIN_DISTANCE_METRES = 20; // only push if moved more than this
const MIN_INTERVAL_MS     = 10000; // never push more than once per 10 seconds

// Haversine formula — distance between two lat/lng points in metres
const distanceMetres = (lat1, lng1, lat2, lng2) => {
  const R = 6371000;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
};

/**
 * Watches the browser's GPS and pushes location to the backend when:
 * - The driver has moved more than MIN_DISTANCE_METRES, AND
 * - At least MIN_INTERVAL_MS has passed since the last push.
 *
 * active: boolean — pass false to pause tracking (e.g. booking completed)
 */
const useGpsTracking = (active = true) => {
  const [location, setLocation]         = useState(null); // { lat, lng }
  const [permissionError, setPermissionError] = useState("");
  const [pushError, setPushError]       = useState("");

  const lastPushedRef  = useRef(null); // { lat, lng }
  const lastPushTime   = useRef(0);
  const watchIdRef     = useRef(null);

  const pushLocation = useCallback(async (lat, lng) => {
    const now = Date.now();
    const last = lastPushedRef.current;

    // Throttle — skip if not enough distance or time
    if (last) {
      const moved = distanceMetres(last.lat, last.lng, lat, lng);
      if (moved < MIN_DISTANCE_METRES && now - lastPushTime.current < MIN_INTERVAL_MS) {
        return;
      }
    }

    try {
      await updateMyLocation({ lat, lng });
      lastPushedRef.current = { lat, lng };
      lastPushTime.current  = now;
      setPushError("");
    } catch {
      setPushError("Failed to send location to server. Will retry on next update.");
    }
  }, []);

  useEffect(() => {
    if (!active) {
      // Stop watching when assignment is no longer active
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return;
    }

    if (!navigator.geolocation) {
      setPermissionError("GPS is not supported by this browser.");
      return;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        const { latitude: lat, longitude: lng } = pos.coords;
        setLocation({ lat, lng });
        setPermissionError("");
        pushLocation(lat, lng);
      },
      (err) => {
        if (err.code === err.PERMISSION_DENIED) {
          setPermissionError(
            "Location permission was denied. Enable GPS in browser settings to share your location."
          );
        } else if (err.code === err.POSITION_UNAVAILABLE) {
          setPermissionError("GPS signal is unavailable. Move to an open area.");
        } else {
          setPermissionError("Location could not be determined.");
        }
      },
      { enableHighAccuracy: true, maximumAge: 5000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [active, pushLocation]);

  return { location, permissionError, pushError };
};

export default useGpsTracking;
