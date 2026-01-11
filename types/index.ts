export interface Activity {
  title: string;
  description: string;
  time: string;
  category: "attraction" | "dining" | "cultural" | "entertainment" | "other";
  location: string;
  coordinates?: {
    lat: number;
    lng: number;
  };
  duration?: string;
}

export interface ItineraryDay {
  day: number;
  date: string;
  activities: Activity[];
  highlights: string[];
}

export interface Itinerary {
  id: string;
  destination: string;
  startDate: string;
  endDate: string;
  duration: number;
  days: ItineraryDay[];
  centerCoordinates: {
    lat: number;
    lng: number;
  };
  createdAt: string;
  updatedAt?: string;
}
