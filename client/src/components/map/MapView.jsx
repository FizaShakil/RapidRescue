import { useEffect, useRef } from "react";
import { MapContainer, TileLayer, Marker, Popup, useMap } from "react-leaflet";
import L from "leaflet";

// Fix Leaflet's default icon paths broken by Vite's asset handling
delete L.Icon.Default.prototype._getIconUrl;
L.Icon.Default.mergeOptions({
  iconRetinaUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon-2x.png",
  iconUrl:       "https://unpkg.com/leaflet@1.9.4/dist/images/marker-icon.png",
  shadowUrl:     "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
});

const ambulanceIcon = new L.Icon({
  iconUrl: "https://raw.githubusercontent.com/pointhi/leaflet-color-markers/master/img/marker-icon-red.png",
  shadowUrl: "https://unpkg.com/leaflet@1.9.4/dist/images/marker-shadow.png",
  iconSize: [25, 41],
  iconAnchor: [12, 41],
  popupAnchor: [1, -34],
  shadowSize: [41, 41],
});

// Only calls setView when the centre coordinates actually change
const RecenterMap = ({ centre }) => {
  const map = useMap();
  const prevCentreRef = useRef(null);

  useEffect(() => {
    if (!centre) return;
    const [lat, lng] = centre;
    const prev = prevCentreRef.current;
    // Skip if coordinates haven't meaningfully changed (5 decimal places ≈ 1m precision)
    if (prev && prev[0].toFixed(5) === lat.toFixed(5) && prev[1].toFixed(5) === lng.toFixed(5)) return;
    map.setView(centre, map.getZoom());
    prevCentreRef.current = centre;
  }, [centre, map]);

  return null;
};

/**
 * Props:
 *   centre: [lat, lng]
 *   zoom: number (default 13)
 *   pickupMarker: { lat, lng, label }
 *   hospitalMarker: { lat, lng, label }
 *   ambulanceMarker: { lat, lng, label }
 *   className: string (default "h-72")
 */
const MapView = ({
  centre,
  zoom = 13,
  pickupMarker,
  hospitalMarker,
  ambulanceMarker,
  className = "h-72",
}) => {
  const mapCentre = centre || [24.8607, 67.0011];
  const recenterTarget = ambulanceMarker
    ? [ambulanceMarker.lat, ambulanceMarker.lng]
    : centre;

  return (
    <div className={`w-full rounded-xl overflow-hidden ${className}`}>
      <MapContainer
        center={mapCentre}
        zoom={zoom}
        style={{ height: "100%", width: "100%" }}
        scrollWheelZoom={false}
      >
        <TileLayer
          attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
          url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
        />

        <RecenterMap centre={recenterTarget} />

        {pickupMarker && (
          <Marker position={[pickupMarker.lat, pickupMarker.lng]}>
            <Popup>{pickupMarker.label || "Pickup Location"}</Popup>
          </Marker>
        )}

        {hospitalMarker && (
          <Marker position={[hospitalMarker.lat, hospitalMarker.lng]}>
            <Popup>{hospitalMarker.label || "Hospital"}</Popup>
          </Marker>
        )}

        {ambulanceMarker && (
          <Marker position={[ambulanceMarker.lat, ambulanceMarker.lng]} icon={ambulanceIcon}>
            <Popup>{ambulanceMarker.label || "Ambulance"}</Popup>
          </Marker>
        )}
      </MapContainer>
    </div>
  );
};

export default MapView;
