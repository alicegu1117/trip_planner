"use client";

import { Itinerary } from "@/types";

interface ItineraryDisplayProps {
  itinerary: Itinerary;
  selectedDay: number | "overview";
  onDaySelect: (day: number | "overview") => void;
}

export default function ItineraryDisplay({ itinerary, selectedDay, onDaySelect }: ItineraryDisplayProps) {
  const selectedDayData = selectedDay === "overview" 
    ? null 
    : itinerary.days.find(d => d.day === selectedDay);

  return (
    <div className="w-full">
      {/* Header */}
      <div className="mb-4 p-4 bg-white dark:bg-gray-800 rounded-lg shadow">
        <h2 className="text-2xl font-bold text-gray-900 dark:text-white mb-2">{itinerary.destination}</h2>
        <p className="text-gray-600 dark:text-gray-400">
          {new Date(itinerary.startDate).toLocaleDateString()} - {new Date(itinerary.endDate).toLocaleDateString()} ({itinerary.duration} days)
        </p>
      </div>

      {/* Day tabs */}
      <div className="mb-4 flex flex-wrap gap-2">
        <button
          onClick={() => onDaySelect("overview")}
          className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
            selectedDay === "overview"
              ? "bg-blue-600 text-white"
              : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-blue-100 dark:hover:bg-gray-600"
          }`}
        >
          Overview
        </button>
        {itinerary.days.map((day) => (
          <button
            key={day.day}
            onClick={() => onDaySelect(day.day)}
            className={`px-4 py-2 rounded-full text-sm font-medium transition-colors ${
              selectedDay === day.day
                ? "bg-blue-600 text-white"
                : "bg-white dark:bg-gray-700 text-gray-700 dark:text-gray-200 hover:bg-blue-100 dark:hover:bg-gray-600"
            }`}
          >
            Day {day.day}
          </button>
        ))}
      </div>

      {/* Content */}
      <div className="space-y-4">
        {selectedDay === "overview" ? (
          // Overview: Show all days collapsed with summary
          itinerary.days.map((day) => (
            <div 
              key={day.day} 
              className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden cursor-pointer hover:shadow-md transition-shadow"
              onClick={() => onDaySelect(day.day)}
            >
              <div className="px-6 py-4 flex items-center justify-between">
                <div className="flex items-center gap-4">
                  <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                    {day.day}
                  </div>
                  <div>
                    <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Day {day.day}</h3>
                    <p className="text-sm text-gray-600 dark:text-gray-400">{day.date}</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-sm text-gray-500">{day.activities.length} activities</p>
                  {day.highlights.length > 0 && (
                    <p className="text-xs text-blue-600">{day.highlights[0]}</p>
                  )}
                </div>
              </div>
            </div>
          ))
        ) : selectedDayData ? (
          // Single day view
          <div className="bg-white dark:bg-gray-800 rounded-lg shadow overflow-hidden">
            <div className="px-6 py-4 bg-blue-50 dark:bg-blue-900/20 border-b border-blue-100 dark:border-blue-800">
              <div className="flex items-center gap-4">
                <div className="w-12 h-12 rounded-full bg-blue-600 flex items-center justify-center text-white font-bold">
                  {selectedDayData.day}
                </div>
                <div>
                  <h3 className="text-lg font-semibold text-gray-900 dark:text-white">Day {selectedDayData.day}</h3>
                  <p className="text-sm text-gray-600 dark:text-gray-400">{selectedDayData.date}</p>
                </div>
              </div>
            </div>

            <div className="px-6 py-4 space-y-4">
              {selectedDayData.highlights.length > 0 && (
                <div className="bg-yellow-50 dark:bg-yellow-900/20 border border-yellow-200 rounded-lg p-4">
                  <h4 className="font-semibold mb-2">Highlights</h4>
                  <ul className="list-disc list-inside space-y-1 text-sm">
                    {selectedDayData.highlights.map((h, i) => (
                      <li key={i}>{h}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="space-y-3">
                {selectedDayData.activities.map((activity, idx) => (
                  <div key={idx} className="border rounded-lg p-4 hover:shadow-md transition-shadow">
                    <div className="flex items-start justify-between mb-2">
                      <div className="flex-1">
                        <div className="flex items-center gap-2 mb-1">
                          <span className="w-6 h-6 rounded-full bg-blue-600 text-white text-xs flex items-center justify-center font-bold">
                            {idx + 1}
                          </span>
                          <span className="text-sm font-medium text-gray-500">{activity.time}</span>
                          <span className={`text-xs px-2 py-1 rounded-full ${
                            activity.category === "dining" 
                              ? "bg-red-100 text-red-800" 
                              : activity.category === "cultural"
                                ? "bg-purple-100 text-purple-800"
                                : "bg-blue-100 text-blue-800"
                          }`}>
                            {activity.category}
                          </span>
                        </div>
                        <h4 className="text-lg font-semibold text-gray-900 dark:text-white">{activity.title}</h4>
                      </div>
                      {activity.duration && <span className="text-sm text-gray-500">{activity.duration}</span>}
                    </div>
                    <p className="text-gray-600 dark:text-gray-300 text-sm mb-2">{activity.description}</p>
                    <p className="text-sm text-gray-500">📍 {activity.location}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : null}
      </div>
    </div>
  );
}
