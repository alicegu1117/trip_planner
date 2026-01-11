"use client";

import { Itinerary } from "@/types";
import { deleteItineraryFromLocalStorage } from "@/lib/storage";
import toast from "react-hot-toast";

export default function SavedItinerariesList({
  itineraries,
  onLoad,
  onDelete,
}: {
  itineraries: Itinerary[];
  onLoad: (it: Itinerary) => void;
  onDelete: () => void;
}) {
  const handleDelete = (id: string, dest: string) => {
    if (confirm(`Delete itinerary for ${dest}?`)) {
      try {
        deleteItineraryFromLocalStorage(id);
        toast.success("Deleted");
        onDelete();
      } catch {
        toast.error("Failed to delete");
      }
    }
  };

  if (itineraries.length === 0) {
    return <p className="text-center text-gray-500 py-8">No saved itineraries yet</p>;
  }

  return (
    <div className="space-y-3">
      {itineraries.map((it) => (
        <div key={it.id} className="bg-white dark:bg-gray-800 border rounded-lg p-4 hover:shadow-md transition-shadow">
          <button onClick={() => onLoad(it)} className="text-left w-full">
            <h3 className="font-semibold text-gray-900 dark:text-white">{it.destination}</h3>
            <p className="text-sm text-gray-600 dark:text-gray-400">
              {new Date(it.startDate).toLocaleDateString()} - {new Date(it.endDate).toLocaleDateString()}
            </p>
          </button>
          <button
            onClick={() => handleDelete(it.id, it.destination)}
            className="mt-2 text-red-600 hover:text-red-700 text-sm"
          >
            Delete
          </button>
        </div>
      ))}
    </div>
  );
}
