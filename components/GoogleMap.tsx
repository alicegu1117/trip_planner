"use client";

import { useEffect, useRef, useState } from "react";
import { Itinerary } from "@/types";

declare global {
  interface Window {
    google: any;
  }
}

interface GoogleMapProps {
  itinerary: Itinerary | null;
  selectedDay: number | "overview";
}

export default function GoogleMap({ itinerary, selectedDay }: GoogleMapProps) {
  const mapRef = useRef<HTMLDivElement>(null);
  const googleMapRef = useRef<any>(null);
  const markersRef = useRef<any[]>([]);
  const polylineRef = useRef<any>(null);
  const geocoderRef = useRef<any>(null);
  const renderIdRef = useRef<number>(0);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!mapRef.current) return;

    const initMap = () => {
      if (!window.google) {
        setError("Google Maps failed to load");
        setIsLoading(false);
        return;
      }

      try {
        googleMapRef.current = new window.google.maps.Map(mapRef.current, {
          center: { lat: 0, lng: 0 },
          zoom: 2,
        });
        geocoderRef.current = new window.google.maps.Geocoder();
        setIsLoading(false);
      } catch (err) {
        setError("Failed to initialize map");
        setIsLoading(false);
      }
    };

    if (window.google) {
      initMap();
    } else {
      let checkCount = 0;
      const maxChecks = 100;
      const checkGoogle = setInterval(() => {
        checkCount++;
        if (window.google) {
          clearInterval(checkGoogle);
          initMap();
        } else if (checkCount >= maxChecks) {
          clearInterval(checkGoogle);
          setError("Google Maps script failed to load (timeout)");
          setIsLoading(false);
        }
      }, 100);
      return () => clearInterval(checkGoogle);
    }
  }, []);

  useEffect(() => {
    if (!itinerary || !googleMapRef.current || !geocoderRef.current) return;

    // Increment render ID to invalidate any in-flight async operations
    renderIdRef.current += 1;
    const currentRenderId = renderIdRef.current;

    // Clear existing markers and polyline
    markersRef.current.forEach((marker) => marker.setMap(null));
    markersRef.current = [];
    if (polylineRef.current) {
      polylineRef.current.setMap(null);
      polylineRef.current = null;
    }

    if (selectedDay === "overview") {
      showOverviewRoute(itinerary, currentRenderId);
    } else {
      const dayToShow = itinerary.days.find(d => d.day === selectedDay);
      if (dayToShow) {
        showDayMarkers(dayToShow, itinerary.destination, currentRenderId);
      }
    }
  }, [itinerary, selectedDay]);

  const showDayMarkers = (day: any, destination: string, renderId: number) => {
    const activities = day.activities;
    if (activities.length === 0) return;

    // Use Promise.all to geocode all locations and maintain order
    const geocodePromises = activities.map((activity: any, index: number) => {
      return new Promise<{ position: any; index: number; activity: any } | null>((resolve) => {
        const searchQuery = `${activity.location}, ${destination}`;
        geocoderRef.current.geocode({ address: searchQuery }, (results: any, status: any) => {
          if (status === "OK" && results[0]) {
            resolve({
              position: results[0].geometry.location,
              index,
              activity
            });
          } else {
            resolve(null);
          }
        });
      });
    });

    Promise.all(geocodePromises).then((results) => {
      // Check if this render is still current
      if (renderId !== renderIdRef.current) {
        return;
      }

      const geocodedLocations = results.filter((r): r is NonNullable<typeof r> => r !== null);
      if (geocodedLocations.length === 0) return;

      // Sort by original index to maintain activity order
      geocodedLocations.sort((a, b) => a.index - b.index);

      // Calculate bounds that include all locations
      const bounds = new window.google.maps.LatLngBounds();
      geocodedLocations.forEach(loc => bounds.extend(loc.position));

      // Helper function to offset overlapping markers
      const getOffsetPosition = (position: any, index: number, allLocations: typeof geocodedLocations) => {
        // Check how many previous markers are at a very similar position
        let overlapCount = 0;
        const threshold = 0.0005; // About 50 meters
        
        for (let i = 0; i < index; i++) {
          const otherPos = allLocations[i].position;
          const latDiff = Math.abs(position.lat() - otherPos.lat());
          const lngDiff = Math.abs(position.lng() - otherPos.lng());
          
          if (latDiff < threshold && lngDiff < threshold) {
            overlapCount++;
          }
        }
        
        if (overlapCount === 0) {
          return position;
        }
        
        // Apply offset in a spiral pattern
        const angle = (overlapCount * 60) * (Math.PI / 180); // 60 degrees per overlap
        const offsetDistance = 0.0003 * overlapCount; // Increase distance for each overlap
        const newLat = position.lat() + offsetDistance * Math.cos(angle);
        const newLng = position.lng() + offsetDistance * Math.sin(angle);
        
        return new window.google.maps.LatLng(newLat, newLng);
      };

      // Create markers in order and track adjusted positions for bounds
      const adjustedPositions: any[] = [];
      
      geocodedLocations.forEach((loc, idx) => {
        const adjustedPosition = getOffsetPosition(loc.position, idx, geocodedLocations);
        adjustedPositions.push(adjustedPosition);
        
        const marker = new window.google.maps.Marker({
          position: adjustedPosition,
          map: googleMapRef.current,
          title: loc.activity.title,
          zIndex: 1000 - loc.index, // Higher index = lower zIndex, so marker 1 is on top
          label: {
            text: String(loc.index + 1),
            color: "white",
            fontWeight: "bold",
            fontSize: "12px",
          },
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 14,
            fillColor: loc.activity.category === "dining" ? "#ef4444" : loc.activity.category === "cultural" ? "#8b5cf6" : "#3b82f6",
            fillOpacity: 1,
            strokeColor: "white",
            strokeWeight: 2,
          },
        });

        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="padding:8px;max-width:220px">
              <div style="display:flex;align-items:center;gap:6px;margin-bottom:4px">
                <span style="background:#3b82f6;color:white;border-radius:50%;width:20px;height:20px;display:flex;align-items:center;justify-content:center;font-size:11px;font-weight:bold">${loc.index + 1}</span>
                <span style="font-size:12px;color:#666">${loc.activity.time}</span>
              </div>
              <h3 style="margin:0 0 4px 0;font-weight:bold;font-size:14px">${loc.activity.title}</h3>
              <p style="margin:0;font-size:12px;color:#555">${loc.activity.description}</p>
              <p style="margin:4px 0 0 0;font-size:11px;color:#888">${loc.activity.location}</p>
            </div>
          `,
        });

        marker.addListener("click", () => infoWindow.open(googleMapRef.current, marker));
        markersRef.current.push(marker);
      });

      // Draw route line connecting activities in order
      if (geocodedLocations.length > 1) {
        const path = geocodedLocations.map(loc => loc.position);
        polylineRef.current = new window.google.maps.Polyline({
          path,
          geodesic: true,
          strokeColor: "#3b82f6",
          strokeOpacity: 0.8,
          strokeWeight: 3,
        });
        polylineRef.current.setMap(googleMapRef.current);
      }

      // Recalculate bounds to include all adjusted marker positions
      const finalBounds = new window.google.maps.LatLngBounds();
      adjustedPositions.forEach(pos => finalBounds.extend(pos));
      // Also include original positions to ensure route is visible
      geocodedLocations.forEach(loc => finalBounds.extend(loc.position));

      // Fit map to show all markers with generous padding
      googleMapRef.current.fitBounds(finalBounds, { padding: 100 });
      
      // Immediately set max zoom to prevent over-zooming
      // Use setTimeout to ensure fitBounds completes first
      setTimeout(() => {
        const currentZoom = googleMapRef.current.getZoom();
        if (currentZoom > 14) {
          googleMapRef.current.setZoom(14);
        }
      }, 100);
    });
  };

  const showOverviewRoute = (itinerary: Itinerary, renderId: number) => {
    // For overview, we show one marker per day at the first activity location
    // and draw routes between the last activity of day N and first activity of day N+1
    
    interface DayPoint {
      dayNum: number;
      firstPosition: any;
      lastPosition: any;
      dayData: any;
    }

    const dayPromises = itinerary.days.map((day) => {
      return new Promise<DayPoint | null>((resolve) => {
        if (day.activities.length === 0) {
          resolve(null);
          return;
        }

        const firstActivity = day.activities[0];
        const lastActivity = day.activities[day.activities.length - 1];

        // Geocode first activity
        const firstQuery = `${firstActivity.location}, ${itinerary.destination}`;
        geocoderRef.current.geocode({ address: firstQuery }, (firstResults: any, firstStatus: any) => {
          if (firstStatus !== "OK" || !firstResults[0]) {
            resolve(null);
            return;
          }

          const firstPosition = firstResults[0].geometry.location;

          // If first and last are the same, use same position
          if (firstActivity === lastActivity) {
            resolve({
              dayNum: day.day,
              firstPosition,
              lastPosition: firstPosition,
              dayData: day
            });
            return;
          }

          // Geocode last activity
          const lastQuery = `${lastActivity.location}, ${itinerary.destination}`;
          geocoderRef.current.geocode({ address: lastQuery }, (lastResults: any, lastStatus: any) => {
            if (lastStatus === "OK" && lastResults[0]) {
              resolve({
                dayNum: day.day,
                firstPosition,
                lastPosition: lastResults[0].geometry.location,
                dayData: day
              });
            } else {
              // Use first position as fallback for last
              resolve({
                dayNum: day.day,
                firstPosition,
                lastPosition: firstPosition,
                dayData: day
              });
            }
          });
        });
      });
    });

    Promise.all(dayPromises).then((results) => {
      // Check if this render is still current
      if (renderId !== renderIdRef.current) return;

      const dayPoints = results.filter((r): r is DayPoint => r !== null);
      if (dayPoints.length === 0) return;

      // Sort by day number
      dayPoints.sort((a, b) => a.dayNum - b.dayNum);

      // Calculate bounds
      const bounds = new window.google.maps.LatLngBounds();
      dayPoints.forEach(dp => {
        bounds.extend(dp.firstPosition);
        bounds.extend(dp.lastPosition);
      });

      // Create day markers at first activity of each day
      dayPoints.forEach((dp) => {
        const marker = new window.google.maps.Marker({
          position: dp.firstPosition,
          map: googleMapRef.current,
          title: `Day ${dp.dayNum}`,
          label: {
            text: String(dp.dayNum),
            color: "white",
            fontWeight: "bold",
            fontSize: "14px",
          },
          icon: {
            path: window.google.maps.SymbolPath.CIRCLE,
            scale: 18,
            fillColor: "#3b82f6",
            fillOpacity: 1,
            strokeColor: "white",
            strokeWeight: 3,
          },
        });

        const infoWindow = new window.google.maps.InfoWindow({
          content: `
            <div style="padding:8px;max-width:200px">
              <h3 style="margin:0 0 4px 0;font-weight:bold;font-size:14px">Day ${dp.dayNum}</h3>
              <p style="margin:0;font-size:12px;color:#666">${dp.dayData.date || ''}</p>
              <p style="margin:4px 0 0 0;font-size:12px;color:#555">${dp.dayData.activities.length} activities</p>
              ${dp.dayData.highlights[0] ? `<p style="margin:4px 0 0 0;font-size:11px;color:#3b82f6">${dp.dayData.highlights[0]}</p>` : ''}
            </div>
          `,
        });

        marker.addListener("click", () => infoWindow.open(googleMapRef.current, marker));
        markersRef.current.push(marker);
      });

      // Draw route: last position of day N -> first position of day N+1
      if (dayPoints.length > 1) {
        const routePath: any[] = [];
        
        for (let i = 0; i < dayPoints.length; i++) {
          // Add last position of current day
          routePath.push(dayPoints[i].lastPosition);
          
          // Add first position of next day (if exists)
          if (i < dayPoints.length - 1) {
            routePath.push(dayPoints[i + 1].firstPosition);
          }
        }

        polylineRef.current = new window.google.maps.Polyline({
          path: routePath,
          geodesic: true,
          strokeColor: "#10b981",
          strokeOpacity: 0.8,
          strokeWeight: 4,
          icons: [{
            icon: {
              path: window.google.maps.SymbolPath.FORWARD_CLOSED_ARROW,
              scale: 3,
              strokeColor: "#10b981",
            },
            offset: "50%",
            repeat: "100px"
          }]
        });
        polylineRef.current.setMap(googleMapRef.current);
      }

      // Fit map to show all markers with generous padding
      googleMapRef.current.fitBounds(bounds, { padding: 100 });
      
      // Immediately set max zoom to prevent over-zooming
      setTimeout(() => {
        const currentZoom = googleMapRef.current.getZoom();
        if (currentZoom > 13) {
          googleMapRef.current.setZoom(13);
        }
      }, 100);
    });
  };

  return (
    <div className="w-full h-full relative">
      <div ref={mapRef} className="w-full h-full rounded-lg shadow-lg" />
      {error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
          <p className="text-red-500">{error}</p>
        </div>
      )}
      {isLoading && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100 rounded-lg">
          <p>Loading map...</p>
        </div>
      )}
      {!itinerary && !isLoading && !error && (
        <div className="absolute inset-0 flex items-center justify-center bg-gray-100/80 backdrop-blur-sm rounded-lg">
          <p className="text-gray-600">Generate an itinerary to see locations on the map</p>
        </div>
      )}
      {itinerary && !isLoading && !error && (
        <div className="absolute top-3 left-3 bg-white/90 backdrop-blur-sm rounded-lg px-3 py-2 shadow-md">
          <p className="text-sm font-medium text-gray-700">
            {selectedDay === "overview" ? "Trip Overview" : `Day ${selectedDay}`}
          </p>
          {selectedDay === "overview" && (
            <p className="text-xs text-gray-500">Route between days</p>
          )}
        </div>
      )}
    </div>
  );
}
