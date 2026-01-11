import OpenAI from "openai";
import { Itinerary, ItineraryDay } from "@/types";

const openai = new OpenAI({
  apiKey: process.env.OPENAI_API_KEY,
});

function generateId(): string {
  return `${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
}

function calculateDuration(startDate: string, endDate: string): number {
  const start = new Date(startDate);
  const end = new Date(endDate);
  const diffTime = Math.abs(end.getTime() - start.getTime());
  const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
  return diffDays + 1;
}

function formatDate(dateString: string, dayOffset: number): string {
  const date = new Date(dateString);
  date.setDate(date.getDate() + dayOffset);
  return date.toLocaleDateString("en-US", {
    weekday: "long",
    year: "numeric",
    month: "long",
    day: "numeric",
  });
}

export async function generateItinerary(
  destination: string,
  startDate: string,
  endDate: string
): Promise<Itinerary> {
  try {
    const duration = calculateDuration(startDate, endDate);

    const prompt = `Create a ${duration}-day travel itinerary for ${destination} from ${startDate} to ${endDate}.

For each day, provide 3-5 activities including attractions, dining, and cultural experiences.

Format as JSON:
{
  "days": [
    {
      "day": 1,
      "activities": [
        {
          "title": "Activity name",
          "description": "Brief description",
          "time": "09:00 AM",
          "category": "attraction",
          "location": "Specific area",
          "duration": "2 hours"
        }
      ],
      "highlights": ["Highlight 1", "Highlight 2"]
    }
  ]
}

Respond ONLY with valid JSON.`;

    const completion = await openai.chat.completions.create({
      model: "gpt-4o",
      messages: [
        {
          role: "system",
          content: "You are a travel planning assistant that responds only with valid JSON.",
        },
        {
          role: "user",
          content: prompt,
        },
      ],
      temperature: 0.7,
      max_tokens: 4000,
    });

    const responseContent = completion.choices[0].message.content;
    if (!responseContent) {
      throw new Error("No response from OpenAI");
    }

    // Strip markdown code blocks if present (```json ... ``` or ```...```)
    let cleanedContent = responseContent.trim();
    if (cleanedContent.startsWith("```")) {
      cleanedContent = cleanedContent.replace(/^```(?:json)?\n?/, "").replace(/\n?```$/, "");
    }

    const parsedResponse = JSON.parse(cleanedContent);

    const days: ItineraryDay[] = parsedResponse.days.map(
      (day: any, index: number) => ({
        day: index + 1,
        date: formatDate(startDate, index),
        activities: day.activities.map((activity: any) => ({
          title: activity.title,
          description: activity.description,
          time: activity.time,
          category: activity.category,
          location: activity.location,
          duration: activity.duration,
        })),
        highlights: day.highlights || [],
      })
    );

    const itinerary: Itinerary = {
      id: generateId(),
      destination,
      startDate,
      endDate,
      duration,
      days,
      centerCoordinates: { lat: 0, lng: 0 },
      createdAt: new Date().toISOString(),
    };

    return itinerary;
  } catch (error) {
    console.error("Error generating itinerary:", error);
    if (error instanceof Error) {
      throw new Error(`Failed to generate itinerary: ${error.message}`);
    }
    throw new Error("Failed to generate itinerary");
  }
}
