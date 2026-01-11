"use client";

import { Itinerary } from "@/types";
import { saveItineraryToLocalStorage } from "@/lib/storage";
import toast from "react-hot-toast";

interface SaveItineraryProps {
  itinerary: Itinerary;
  onSaved?: () => void;
}

export default function SaveItinerary({ itinerary, onSaved }: SaveItineraryProps) {
  const handleSave = () => {
    try {
      saveItineraryToLocalStorage(itinerary);
      toast.success("Itinerary saved to local storage!");
      onSaved?.();
    } catch (error) {
      toast.error("Failed to save itinerary");
    }
  };

  return (
    <button
      onClick={handleSave}
      className="w-full px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg flex items-center justify-center gap-2"
    >
      <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
        <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 7H5a2 2 0 00-2 2v9a2 2 0 002 2h14a2 2 0 002-2V9a2 2 0 00-2-2h-3m-1 4l-3 3m0 0l-3-3m3 3V4" />
      </svg>
      Save Itinerary
    </button>
  );
}
