"use client";

import { useState, useEffect } from "react";
import { Toaster } from "react-hot-toast";
import { Itinerary } from "@/types";
import { getAllItinerariesFromLocalStorage } from "@/lib/storage";
import SearchBar from "@/components/SearchBar";
import ItineraryDisplay from "@/components/ItineraryDisplay";
import GoogleMap from "@/components/GoogleMap";
import ExportPDF from "@/components/ExportPDF";
import SaveItinerary from "@/components/SaveItinerary";
import SavedItinerariesList from "@/components/SavedItinerariesList";

export default function Home() {
  const [currentItinerary, setCurrentItinerary] = useState<Itinerary | null>(null);
  const [savedItineraries, setSavedItineraries] = useState<Itinerary[]>([]);
  const [selectedDay, setSelectedDay] = useState<number | "overview">("overview");

  useEffect(() => {
    loadSavedItineraries();
  }, []);

  useEffect(() => {
    // Reset to overview when a new itinerary is loaded
    if (currentItinerary) {
      setSelectedDay("overview");
    }
  }, [currentItinerary]);

  const loadSavedItineraries = () => {
    const itineraries = getAllItinerariesFromLocalStorage();
    setSavedItineraries(itineraries);
  };

  return (
    <div className="min-h-screen bg-gray-50 dark:bg-gray-900">
      <Toaster position="top-right" />

      <header className="bg-white dark:bg-gray-800 shadow-sm">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-6">
          <h1 className="text-3xl font-bold text-gray-900 dark:text-white">Trip Planner</h1>
          <p className="text-gray-600 dark:text-gray-400 mt-1">AI-powered travel itinerary generator</p>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
        <div className="mb-8">
          <SearchBar onItineraryGenerated={setCurrentItinerary} />
        </div>

        {currentItinerary && (
          <div className="space-y-6">
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 space-y-6">
                <ItineraryDisplay itinerary={currentItinerary} selectedDay={selectedDay} onDaySelect={setSelectedDay} />
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Save & Export</h3>
                  <div className="flex flex-col sm:flex-row gap-3">
                    <div className="flex-1">
                      <SaveItinerary itinerary={currentItinerary} onSaved={loadSavedItineraries} />
                    </div>
                    <div className="flex-1">
                      <ExportPDF itinerary={currentItinerary} />
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-6">
                <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
                  <div className="h-[500px]">
                    <GoogleMap itinerary={currentItinerary} selectedDay={selectedDay} />
                  </div>
                </div>

                <div className="bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">
                    Saved Itineraries ({savedItineraries.length})
                  </h3>
                  <SavedItinerariesList
                    itineraries={savedItineraries}
                    onLoad={setCurrentItinerary}
                    onDelete={loadSavedItineraries}
                  />
                </div>
              </div>
            </div>
          </div>
        )}

        {!currentItinerary && (
          <div className="text-center py-16">
            <h2 className="text-2xl font-semibold text-gray-900 dark:text-white mb-2">Start Planning Your Trip</h2>
            <p className="text-gray-600 dark:text-gray-400 mb-8">
              Enter your destination and travel dates above to generate a personalized itinerary
            </p>

            {savedItineraries.length > 0 && (
              <div className="max-w-md mx-auto bg-white dark:bg-gray-800 rounded-lg shadow p-6">
                <h3 className="text-lg font-semibold text-gray-900 dark:text-white mb-4">Or Load a Saved Itinerary</h3>
                <SavedItinerariesList
                  itineraries={savedItineraries}
                  onLoad={setCurrentItinerary}
                  onDelete={loadSavedItineraries}
                />
              </div>
            )}
          </div>
        )}
      </main>
    </div>
  );
}
