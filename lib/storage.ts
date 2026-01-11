import { Itinerary } from "@/types";

const STORAGE_KEY = "trip-planner-itineraries";

export function saveItineraryToLocalStorage(itinerary: Itinerary): void {
  try {
    const existing = getAllItinerariesFromLocalStorage();
    const index = existing.findIndex((item) => item.id === itinerary.id);

    if (index !== -1) {
      existing[index] = { ...itinerary, updatedAt: new Date().toISOString() };
    } else {
      existing.push(itinerary);
    }

    localStorage.setItem(STORAGE_KEY, JSON.stringify(existing));
  } catch (error) {
    console.error("Error saving itinerary:", error);
    throw new Error("Failed to save itinerary");
  }
}

export function loadItineraryFromLocalStorage(id: string): Itinerary | null {
  try {
    const itineraries = getAllItinerariesFromLocalStorage();
    return itineraries.find((item) => item.id === id) || null;
  } catch (error) {
    console.error("Error loading itinerary:", error);
    return null;
  }
}

export function getAllItinerariesFromLocalStorage(): Itinerary[] {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (!data) return [];
    return JSON.parse(data) as Itinerary[];
  } catch (error) {
    console.error("Error getting itineraries:", error);
    return [];
  }
}

export function deleteItineraryFromLocalStorage(id: string): void {
  try {
    const itineraries = getAllItinerariesFromLocalStorage();
    const filtered = itineraries.filter((item) => item.id !== id);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(filtered));
  } catch (error) {
    console.error("Error deleting itinerary:", error);
    throw new Error("Failed to delete itinerary");
  }
}

export function downloadItineraryAsJSON(itinerary: Itinerary): void {
  const jsonString = JSON.stringify(itinerary, null, 2);
  const blob = new Blob([jsonString], { type: "application/json" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  link.download = `itinerary-${itinerary.destination}-${itinerary.startDate}.json`;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  URL.revokeObjectURL(url);
}
