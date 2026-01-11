"use client";

import { Itinerary } from "@/types";
import { saveItineraryToLocalStorage, downloadItineraryAsJSON } from "@/lib/storage";
import toast from "react-hot-toast";

export default function SaveItinerary({ itinerary, onSaved }: { itinerary: Itinerary; onSaved?: () => void }) {
  const handleSave = () => {
    try {
      saveItineraryToLocalStorage(itinerary);
      toast.success("Itinerary saved!");
      onSaved?.();
    } catch (error) {
      toast.error("Failed to save itinerary");
    }
  };

  const handleExport = () => {
    try {
      downloadItineraryAsJSON(itinerary);
      toast.success("Itinerary exported!");
    } catch (error) {
      toast.error("Failed to export itinerary");
    }
  };

  return (
    <div className="flex gap-4">
      <button onClick={handleSave} className="flex-1 px-6 py-3 bg-green-600 hover:bg-green-700 text-white font-semibold rounded-lg">
        Save to Storage
      </button>
      <button onClick={handleExport} className="flex-1 px-6 py-3 bg-blue-600 hover:bg-blue-700 text-white font-semibold rounded-lg">
        Export JSON
      </button>
    </div>
  );
}
