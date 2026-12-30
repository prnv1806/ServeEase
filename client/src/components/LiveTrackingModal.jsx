import React, { useEffect, useMemo, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import markerIcon2x from 'leaflet/dist/images/marker-icon-2x.png';
import markerIcon from 'leaflet/dist/images/marker-icon.png';
import markerShadow from 'leaflet/dist/images/marker-shadow.png';
import { MapContainer, Marker, Polyline, Popup, TileLayer, useMap } from 'react-leaflet';
import { MapPin, Navigation, Radio, Route } from 'lucide-react';
import { toast } from 'sonner';
import { getSocket } from '../lib/socket.js';
import { Dialog, DialogContent } from './ui/Dialog.jsx';
import Button from './ui/Button.jsx';

// Fix default Leaflet marker icon paths in Vite production/dev bundles
L.Icon.Default.mergeOptions({
  iconRetinaUrl: markerIcon2x,
  iconUrl: markerIcon,
  shadowUrl: markerShadow,
});

const providerPinIcon = L.divIcon({
  className: 'serveease-provider-pin',
  html: `<div style="position:relative;width:28px;height:28px;display:flex;align-items:center;justify-content:center;">
    <span style="position:absolute;inset:0;border-radius:9999px;background:rgba(194,65,12,0.28);animation:ping 1.5s cubic-bezier(0,0,0.2,1) infinite;"></span>
    <span style="position:relative;width:18px;height:18px;border-radius:9999px;background:#C2410C;border:3px solid #FFFFFF;box-shadow:0 2px 8px rgba(0,0,0,0.35);"></span>
  </div>`,
  iconSize: [28, 28],
  iconAnchor: [14, 14],
});

const customerPinIcon = L.divIcon({
  className: 'serveease-customer-pin',
  html: `<div style="width:22px;height:22px;border-radius:9999px;background:#F59E0B;border:3px solid #292524;box-shadow:0 2px 8px rgba(0,0,0,0.3);"></div>`,
  iconSize: [22, 22],
  iconAnchor: [11, 11],
});

function getDemoCoordinates(bookingId = '') {
  let hash = 0;
  for (let i = 0; i < bookingId.length; i += 1) {
    hash = (hash * 31 + bookingId.charCodeAt(i)) % 10000;
  }
  const offsetLat = ((hash % 40) - 20) * 0.0005;
  const offsetLng = (((Math.floor(hash / 40)) % 40) - 20) * 0.0005;

  const customerPos = [28.6139 + offsetLat, 77.209 + offsetLng];
  const initialProviderPos = [customerPos[0] - 0.014, customerPos[1] - 0.016];
  return { customerPos, initialProviderPos };
}

function haversineKm([lat1, lon1], [lat2, lon2]) {
  const toRad = (deg) => (deg * Math.PI) / 180;
  const R = 6371;
  const dLat = toRad(lat2 - lat1);
  const dLon = toRad(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(lat1)) * Math.cos(toRad(lat2)) * Math.sin(dLon / 2) ** 2;
  return R * 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
}

function MapViewportUpdater({ providerPos, customerPos }) {
  const map = useMap();

  useEffect(() => {
    if (!providerPos || !customerPos) return;
    const bounds = L.latLngBounds([providerPos, customerPos]);
    map.fitBounds(bounds, { padding: [48, 48], maxZoom: 15, animate: true });
  }, [map, providerPos, customerPos]);

  return null;
}

export default function LiveTrackingModal({
  open,
  onOpenChange,
  booking,
  mode = 'customer',
}) {
  const { customerPos, initialProviderPos } = useMemo(
    () => getDemoCoordinates(booking?.id),
    [booking?.id]
  );

  const [providerPos, setProviderPos] = useState(initialProviderPos);
  const [lastUpdated, setLastUpdated] = useState(null);
  const [isLiveSharing, setIsLiveSharing] = useState(false);
  const [isSimulating, setIsSimulating] = useState(false);
  const [hasLivePing, setHasLivePing] = useState(false);

  const watchIdRef = useRef(null);
  const simTimerRef = useRef(null);
  const simStepRef = useRef(0);

  // Reset coordinates cleanly when opening for a booking
  useEffect(() => {
    if (open) {
      setProviderPos(initialProviderPos);
      setLastUpdated(null);
      setHasLivePing(false);
      simStepRef.current = 0;
    } else {
      setIsLiveSharing(false);
      setIsSimulating(false);
    }
  }, [open, initialProviderPos]);

  // Connect & join booking room for both customer receiver and provider broadcaster
  useEffect(() => {
    if (!open || !booking?.id) return undefined;

    const socket = getSocket();

    const joinRoom = () => {
      socket.emit('join_booking_room', { bookingId: booking.id });
    };

    const handleLocationUpdated = (payload) => {
      if (!payload || payload.bookingId !== booking.id) return;
      const lat = Number(payload.lat);
      const lng = Number(payload.lng);
      if (!Number.isFinite(lat) || !Number.isFinite(lng)) return;

      setProviderPos([lat, lng]);
      setLastUpdated(payload.updatedAt || new Date().toISOString());
      setHasLivePing(true);
    };

    socket.on('connect', joinRoom);
    socket.on('location_updated', handleLocationUpdated);

    if (socket.connected) {
      joinRoom();
    } else {
      socket.connect();
    }

    return () => {
      socket.off('connect', joinRoom);
      socket.off('location_updated', handleLocationUpdated);
    };
  }, [open, booking?.id]);

  const emitProviderLocation = (lat, lng) => {
    if (!booking?.id) return;
    const socket = getSocket();
    const updatedAt = new Date().toISOString();
    setProviderPos([lat, lng]);
    setLastUpdated(updatedAt);
    setHasLivePing(true);

    if (!socket.connected) {
      socket.connect();
    }
    socket.emit('provider_location_update', {
      bookingId: booking.id,
      lat,
      lng,
      updatedAt,
    });
  };

  // Real browser geolocation sharing for Provider
  useEffect(() => {
    if (!open || mode !== 'provider' || !isLiveSharing) {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      return undefined;
    }

    if (!navigator.geolocation) {
      toast.error('Geolocation is not supported in this browser. Use Simulate Movement instead.');
      setIsLiveSharing(false);
      return undefined;
    }

    watchIdRef.current = navigator.geolocation.watchPosition(
      (pos) => {
        emitProviderLocation(pos.coords.latitude, pos.coords.longitude);
      },
      (err) => {
        toast.error(err?.message || 'Unable to read GPS location. Try Simulate Movement.');
        setIsLiveSharing(false);
      },
      { enableHighAccuracy: true, maximumAge: 3000, timeout: 10000 }
    );

    return () => {
      if (watchIdRef.current !== null && navigator.geolocation) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
    };
  }, [open, mode, isLiveSharing, booking?.id]);

  // Smooth simulated movement toward customer for local demos
  useEffect(() => {
    if (!open || mode !== 'provider' || !isSimulating) {
      if (simTimerRef.current) {
        clearInterval(simTimerRef.current);
        simTimerRef.current = null;
      }
      return undefined;
    }

    const totalSteps = 24;
    const emitStep = (step) => {
      const progress = Math.min(1, step / totalSteps);
      const lat = initialProviderPos[0] + (customerPos[0] - initialProviderPos[0]) * progress;
      const lng = initialProviderPos[1] + (customerPos[1] - initialProviderPos[1]) * progress;
      emitProviderLocation(lat, lng);
    };

    emitStep(simStepRef.current);

    simTimerRef.current = setInterval(() => {
      simStepRef.current += 1;
      if (simStepRef.current > totalSteps) {
        clearInterval(simTimerRef.current);
        simTimerRef.current = null;
        setIsSimulating(false);
        toast.success('Simulated arrival complete!');
        return;
      }
      emitStep(simStepRef.current);
    }, 1200);

    return () => {
      if (simTimerRef.current) {
        clearInterval(simTimerRef.current);
        simTimerRef.current = null;
      }
    };
  }, [open, mode, isSimulating, booking?.id, customerPos, initialProviderPos]);

  const distanceKm = haversineKm(providerPos, customerPos);
  const etaMinutes = Math.max(1, Math.round((distanceKm / 22) * 60));

  const formatTimestamp = (iso) => {
    if (!iso) return 'Not updated yet';
    try {
      return new Date(iso).toLocaleTimeString([], {
        hour: '2-digit',
        minute: '2-digit',
        second: '2-digit',
      });
    } catch {
      return 'Just now';
    }
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent
        size="lg"
        title={mode === 'provider' ? 'Live Location Sharing' : 'Live Provider Tracking'}
        description={
          booking?.service?.title
            ? `${booking.service.title} • ${booking.serviceAddress}`
            : 'Real-time route view'
        }
        className="space-y-4"
      >
        <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl bg-[#FEF3C7] dark:bg-[#3F3A36] border border-[#E7E5E4] dark:border-[#44403C] px-4 py-3">
          <div className="flex items-center gap-2.5">
            <span className="relative flex h-3 w-3">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#C2410C] dark:bg-[#FB923C] opacity-75" />
              <span className="relative inline-flex rounded-full h-3 w-3 bg-[#C2410C] dark:bg-[#FB923C]" />
            </span>
            <div>
              <p className="text-sm font-bold text-[#92400E] dark:text-[#FCD34D]">
                {distanceKm < 0.08
                  ? 'Provider has arrived nearby'
                  : 'Provider is on the way'}
              </p>
              <p className="text-xs text-[#57534E] dark:text-[#A8A29E]">
                {mode === 'customer' && !hasLivePing
                  ? 'Showing estimated starting point • Waiting for live GPS pings...'
                  : `Last ping: ${formatTimestamp(lastUpdated)}`}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-3 text-xs font-semibold text-[#292524] dark:text-[#FAFAF9]">
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C]">
              <Route className="w-3.5 h-3.5 text-[#C2410C] dark:text-[#FB923C]" />
              {distanceKm.toFixed(2)} km away
            </span>
            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg bg-white dark:bg-[#292524] border border-[#E7E5E4] dark:border-[#44403C]">
              ~{etaMinutes} min ETA
            </span>
          </div>
        </div>

        <div className="h-80 w-full rounded-2xl overflow-hidden border border-[#E7E5E4] dark:border-[#44403C] bg-[#FFFBEB] dark:bg-[#1C1917]">
          {open && (
            <MapContainer
              center={providerPos}
              zoom={14}
              scrollWheelZoom
              className="h-full w-full z-0"
            >
              <TileLayer
                attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
                url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
              />
              <MapViewportUpdater providerPos={providerPos} customerPos={customerPos} />
              <Polyline
                positions={[providerPos, customerPos]}
                pathOptions={{ color: '#C2410C', weight: 4, dashArray: '6 8', opacity: 0.85 }}
              />
              <Marker position={providerPos} icon={providerPinIcon}>
                <Popup>
                  <div className="text-xs font-semibold">
                    {booking?.provider?.user?.name || 'Service Provider'}
                  </div>
                  <div className="text-[11px] text-stone-600">Live location</div>
                </Popup>
              </Marker>
              <Marker position={customerPos} icon={customerPinIcon}>
                <Popup>
                  <div className="text-xs font-semibold">Service Destination</div>
                  <div className="text-[11px] text-stone-600">{booking?.serviceAddress}</div>
                </Popup>
              </Marker>
            </MapContainer>
          )}
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#57534E] dark:text-[#A8A29E]">
          <div className="flex items-center gap-4">
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#C2410C] inline-block" />
              Provider Pin
            </span>
            <span className="inline-flex items-center gap-1.5">
              <span className="w-3 h-3 rounded-full bg-[#F59E0B] border border-[#292524] inline-block" />
              Customer Address
            </span>
          </div>

          {mode === 'provider' ? (
            <div className="flex flex-wrap items-center gap-2">
              <Button
                type="button"
                size="sm"
                variant={isLiveSharing ? 'dangerOutline' : 'primary'}
                onClick={() => {
                  setIsSimulating(false);
                  setIsLiveSharing((prev) => !prev);
                }}
              >
                <Radio className="w-3.5 h-3.5" />
                {isLiveSharing ? 'Stop Live Sharing' : 'Start Live Sharing'}
              </Button>
              <Button
                type="button"
                size="sm"
                variant={isSimulating ? 'secondary' : 'outline'}
                onClick={() => {
                  setIsLiveSharing(false);
                  if (!isSimulating && simStepRef.current >= 24) {
                    simStepRef.current = 0;
                  }
                  setIsSimulating((prev) => !prev);
                }}
              >
                <Navigation className="w-3.5 h-3.5" />
                {isSimulating ? 'Stop Simulation' : 'Simulate Movement'}
              </Button>
            </div>
          ) : (
            <span className="inline-flex items-center gap-1 text-[#C2410C] dark:text-[#FB923C] font-medium">
              <MapPin className="w-3.5 h-3.5" />
              Updates automatically as provider moves
            </span>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}
