# Specification

## Summary
**Goal:** Add a flat (planar) 3D GPS map view that can replace the current 2D map experience while keeping existing scanner behaviors intact.

**Planned changes:**
- Create a new flat 3D map component that consumes the same conceptual inputs as the existing `MapDisplay` (user GPS position, bluetooth devices, cellular networks, active type) and renders a planar map surface with 3D markers.
- Implement 3D map interactions: synchronized zoom, pan, tilt, and rotation, keeping marker positions stable relative to the map plane.
- Render distinct 3D marker styles for user location vs Bluetooth devices vs cellular towers.
- Integrate the 3D map into the existing “GPS Map” toggle in `frontend/src/pages/Scanner.tsx` for both Bluetooth and Cellular tabs, preserving location acquisition overlay, geolocation error messaging, and device/tower counts.
- Add a graceful fallback when 3D rendering cannot initialize (e.g., no WebGL), showing a clear English message and keeping the scanner UI usable.

**User-visible outcome:** When “GPS Map” is enabled, users see a flat 3D map with interactive camera controls and distinct 3D markers for their location and nearby Bluetooth/cellular items; if 3D rendering isn’t available, the app shows a clear message and continues functioning without crashing.
