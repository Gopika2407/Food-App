import { useEffect, useRef } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { getAvailableQuantity } from '../../lib/formatters';

function escapeHtml(text) {
  return String(text ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function createPinIcon(color = '#16865B', label = '') {
  return L.divIcon({
    className: 'foodloop-map-pin',
    html: `<div style="display:flex;align-items:center;justify-content:center;width:30px;height:30px;border-radius:9999px;background:${color};color:#fff;border:2.5px solid #fff;box-shadow:0 3px 10px rgba(0,0,0,0.25);font-weight:700;font-size:12px;">${escapeHtml(
      label
    )}</div>`,
    iconSize: [30, 30],
    iconAnchor: [15, 15],
    popupAnchor: [0, -14],
  });
}

export default function DonationMap({
  donations = [],
  center = [20.5937, 78.9629],
  zoom = 5,
  userLocation = null,
  radiusKm = null,
  pickerMode = false,
  selectedCoords = null,
  onSelectCoords = null,
  onSelectDonation = null,
  heightClass = 'h-[420px]',
}) {
  const containerRef = useRef(null);
  const mapRef = useRef(null);
  const layerGroupRef = useRef(null);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return undefined;

    const initialCenter = selectedCoords
      ? [selectedCoords.lat, selectedCoords.lng]
      : userLocation
      ? [userLocation.lat, userLocation.lng]
      : center;

    const map = L.map(containerRef.current, {
      center: initialCenter,
      zoom: selectedCoords || userLocation ? 12 : zoom,
      scrollWheelZoom: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    const group = L.layerGroup().addTo(map);
    mapRef.current = map;
    layerGroupRef.current = group;

    return () => {
      map.remove();
      mapRef.current = null;
      layerGroupRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // Attach click handler for picker mode
  useEffect(() => {
    const map = mapRef.current;
    if (!map || !pickerMode || !onSelectCoords) return undefined;

    const handleClick = (e) => {
      onSelectCoords({
        lat: Number(e.latlng.lat.toFixed(6)),
        lng: Number(e.latlng.lng.toFixed(6)),
      });
    };

    map.on('click', handleClick);
    return () => {
      map.off('click', handleClick);
    };
  }, [pickerMode, onSelectCoords]);

  // Render markers, user circle, and selected location
  useEffect(() => {
    const map = mapRef.current;
    const group = layerGroupRef.current;
    if (!map || !group) return;

    group.clearLayers();
    const bounds = [];

    if (userLocation?.lat != null && userLocation?.lng != null) {
      const userLatLng = [userLocation.lat, userLocation.lng];
      L.marker(userLatLng, { icon: createPinIcon('#0F766E', 'You') })
        .bindPopup('<strong>Your Location</strong>')
        .addTo(group);
      bounds.push(userLatLng);

      if (radiusKm && radiusKm > 0) {
        L.circle(userLatLng, {
          radius: radiusKm * 1000,
          color: '#16865B',
          fillColor: '#16865B',
          fillOpacity: 0.08,
          weight: 1.5,
        }).addTo(group);
      }
    }

    if (pickerMode && selectedCoords?.lat != null && selectedCoords?.lng != null) {
      const pos = [selectedCoords.lat, selectedCoords.lng];
      L.marker(pos, { icon: createPinIcon('#16865B', '★') })
        .bindPopup('<strong>Selected Pickup Location</strong>')
        .addTo(group);
      map.setView(pos, Math.max(map.getZoom(), 13));
      return;
    }

    donations.forEach((d) => {
      if (d.latitude == null || d.longitude == null) return;
      const lat = Number(d.latitude);
      const lng = Number(d.longitude);
      if (Number.isNaN(lat) || Number.isNaN(lng)) return;

      const available = getAvailableQuantity(d);
      const marker = L.marker([lat, lng], { icon: createPinIcon('#16865B', 'F') }).addTo(group);

      const popupDiv = document.createElement('div');
      popupDiv.className = 'text-xs space-y-1 min-w-[170px]';
      popupDiv.innerHTML = `
        <div style="font-weight:700;color:#182B22;font-size:13px;">${escapeHtml(d.food_name)}</div>
        <div style="color:#718078;">${escapeHtml(available)} ${escapeHtml(d.unit)} available</div>
        <div style="color:#718078;">${escapeHtml(d.pickup_address)}</div>
      `;

      if (onSelectDonation) {
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.textContent = 'View Donation';
        btn.style.cssText =
          'margin-top:6px;background:#16865B;color:#fff;border:none;border-radius:8px;padding:5px 10px;font-weight:600;cursor:pointer;width:100%;';
        btn.onclick = () => onSelectDonation(d);
        popupDiv.appendChild(btn);
      }

      marker.bindPopup(popupDiv);
      bounds.push([lat, lng]);
    });

    if (bounds.length > 0 && !pickerMode) {
      if (bounds.length === 1) {
        map.setView(bounds[0], 13);
      } else {
        map.fitBounds(bounds, { padding: [40, 40], maxZoom: 14 });
      }
    }
  }, [donations, userLocation, radiusKm, pickerMode, selectedCoords, onSelectDonation]);

  return (
    <div
      ref={containerRef}
      className={`w-full overflow-hidden rounded-2xl border border-[#E4EAE5] bg-[#E8F5EC]/40 ${heightClass}`}
    />
  );
}
