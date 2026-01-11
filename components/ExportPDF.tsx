"use client";

import { useState } from "react";
import { Itinerary, ItineraryDay } from "@/types";
import toast from "react-hot-toast";
import jsPDF from "jspdf";

interface ExportPDFProps {
  itinerary: Itinerary;
}

// Static map dimensions - 16:9 aspect ratio for better display
const STATIC_MAP_WIDTH = 600;
const STATIC_MAP_HEIGHT = 400;
const STATIC_MAP_ASPECT_RATIO = STATIC_MAP_WIDTH / STATIC_MAP_HEIGHT; // 1.5

// Generate Google Maps Static API URL for a day's activities
const generateStaticMapUrl = (
  day: ItineraryDay,
  destination: string,
  apiKey: string
): string => {
  const baseUrl = "https://maps.googleapis.com/maps/api/staticmap";
  const size = `${STATIC_MAP_WIDTH}x${STATIC_MAP_HEIGHT}`;
  const mapType = "roadmap";
  
  // Create markers for each activity
  const markers = day.activities
    .map((activity, index) => {
      const label = String.fromCharCode(65 + index); // A, B, C, etc.
      const color = activity.category === "dining" ? "red" : activity.category === "cultural" ? "purple" : "blue";
      const location = encodeURIComponent(`${activity.location}, ${destination}`);
      return `markers=color:${color}|label:${label}|${location}`;
    })
    .join("&");

  // Create path between activities
  const pathLocations = day.activities
    .map(activity => encodeURIComponent(`${activity.location}, ${destination}`))
    .join("|");
  const path = day.activities.length > 1 
    ? `&path=color:0x3b82f6ff|weight:3|${pathLocations}` 
    : "";

  return `${baseUrl}?size=${size}&maptype=${mapType}&${markers}${path}&key=${apiKey}`;
};

// Generate overview map URL showing all day start points
const generateOverviewMapUrl = (
  itinerary: Itinerary,
  apiKey: string
): string => {
  const baseUrl = "https://maps.googleapis.com/maps/api/staticmap";
  const size = `${STATIC_MAP_WIDTH}x${STATIC_MAP_HEIGHT}`;
  const mapType = "roadmap";
  
  // Create markers for first activity of each day
  const markers = itinerary.days
    .filter(day => day.activities.length > 0)
    .map((day) => {
      const firstActivity = day.activities[0];
      const location = encodeURIComponent(`${firstActivity.location}, ${itinerary.destination}`);
      return `markers=color:blue|label:${day.day}|${location}`;
    })
    .join("&");

  return `${baseUrl}?size=${size}&maptype=${mapType}&${markers}&key=${apiKey}`;
};

// Fetch image and convert to base64
const fetchImageAsBase64 = async (url: string): Promise<string | null> => {
  try {
    const response = await fetch(url);
    if (!response.ok) return null;
    
    const blob = await response.blob();
    return new Promise((resolve) => {
      const reader = new FileReader();
      reader.onloadend = () => resolve(reader.result as string);
      reader.onerror = () => resolve(null);
      reader.readAsDataURL(blob);
    });
  } catch (e) {
    console.warn("Failed to fetch map image:", e);
    return null;
  }
};

export default function ExportPDF({ itinerary }: ExportPDFProps) {
  const [isExporting, setIsExporting] = useState(false);

  const handleExportPDF = async () => {
    setIsExporting(true);
    const loadingToast = toast.loading("Generating PDF with maps...");

    try {
      const pdf = new jsPDF("p", "mm", "a4");
      const pageWidth = pdf.internal.pageSize.getWidth();
      const pageHeight = pdf.internal.pageSize.getHeight();
      const margin = 15;
      const contentWidth = pageWidth - margin * 2;
      let yOffset = margin;

      // Get API key from environment
      const apiKey = process.env.NEXT_PUBLIC_GOOGLE_MAPS_API_KEY || "";

      // Helper function to add a new page if needed
      const checkNewPage = (requiredHeight: number) => {
        if (yOffset + requiredHeight > pageHeight - margin) {
          pdf.addPage();
          yOffset = margin;
        }
      };

      // Helper to add map image to PDF with proper aspect ratio
      const addMapToPdf = async (mapUrl: string, yPosition: number): Promise<{ success: boolean; height: number }> => {
        if (!apiKey) return { success: false, height: 0 };
        
        const imageData = await fetchImageAsBase64(mapUrl);
        if (imageData) {
          // Calculate height based on aspect ratio to prevent stretching
          const mapHeight = contentWidth / STATIC_MAP_ASPECT_RATIO;
          pdf.addImage(imageData, "PNG", margin, yPosition, contentWidth, mapHeight);
          return { success: true, height: mapHeight };
        }
        return { success: false, height: 0 };
      };

      // ========== TITLE PAGE ==========
      pdf.setFontSize(28);
      pdf.setTextColor(59, 130, 246);
      pdf.text(itinerary.destination, pageWidth / 2, 40, { align: "center" });

      pdf.setFontSize(14);
      pdf.setTextColor(100, 100, 100);
      pdf.text(
        `${new Date(itinerary.startDate).toLocaleDateString()} - ${new Date(itinerary.endDate).toLocaleDateString()}`,
        pageWidth / 2,
        52,
        { align: "center" }
      );
      pdf.text(`${itinerary.duration} days`, pageWidth / 2, 60, { align: "center" });

      // Add overview map to title page
      toast.loading("Generating overview map...", { id: loadingToast });
      const overviewMapUrl = generateOverviewMapUrl(itinerary, apiKey);
      const overviewResult = await addMapToPdf(overviewMapUrl, 75);
      
      if (!overviewResult.success) {
        pdf.setFontSize(10);
        pdf.setTextColor(150, 150, 150);
        pdf.text("Map requires Google Maps API key", pageWidth / 2, 100, { align: "center" });
      }

      // ========== OVERVIEW PAGE ==========
      pdf.addPage();
      yOffset = margin;

      pdf.setFontSize(20);
      pdf.setTextColor(59, 130, 246);
      pdf.text("Trip Overview", margin, yOffset);
      yOffset += 12;

      for (const day of itinerary.days) {
        checkNewPage(25);

        pdf.setFontSize(14);
        pdf.setTextColor(30, 30, 30);
        pdf.text(`Day ${day.day} - ${day.date}`, margin, yOffset);
        yOffset += 6;

        pdf.setFontSize(10);
        pdf.setTextColor(100, 100, 100);
        pdf.text(`${day.activities.length} activities`, margin + 5, yOffset);
        yOffset += 4;

        if (day.highlights.length > 0) {
          pdf.setTextColor(59, 130, 246);
          pdf.text(`Highlights: ${day.highlights.slice(0, 2).join(", ")}`, margin + 5, yOffset);
          yOffset += 8;
        } else {
          yOffset += 4;
        }
      }

      // ========== DETAILED DAY PAGES ==========
      for (let dayIndex = 0; dayIndex < itinerary.days.length; dayIndex++) {
        const day = itinerary.days[dayIndex];
        pdf.addPage();
        yOffset = margin;

        // Day header
        pdf.setFontSize(20);
        pdf.setTextColor(59, 130, 246);
        pdf.text(`Day ${day.day}`, margin, yOffset);
        yOffset += 8;

        pdf.setFontSize(12);
        pdf.setTextColor(100, 100, 100);
        pdf.text(day.date, margin, yOffset);
        yOffset += 10;

        // Add day map
        toast.loading(`Generating map for Day ${day.day}...`, { id: loadingToast });
        if (day.activities.length > 0) {
          const dayMapUrl = generateStaticMapUrl(day, itinerary.destination, apiKey);
          const dayMapResult = await addMapToPdf(dayMapUrl, yOffset);
          if (dayMapResult.success) {
            yOffset += dayMapResult.height + 5; // Add 5mm padding after map
          }
        }

        // Highlights
        if (day.highlights.length > 0) {
          checkNewPage(20);
          pdf.setFillColor(255, 251, 235);
          pdf.roundedRect(margin, yOffset - 2, contentWidth, 6 + day.highlights.length * 5, 2, 2, "F");

          pdf.setFontSize(10);
          pdf.setTextColor(180, 130, 50);
          pdf.text("Highlights:", margin + 3, yOffset + 3);
          yOffset += 6;

          for (const highlight of day.highlights) {
            pdf.setTextColor(100, 80, 30);
            pdf.text("- " + highlight, margin + 5, yOffset + 2);
            yOffset += 5;
          }
          yOffset += 6;
        }

        // Activities
        for (let i = 0; i < day.activities.length; i++) {
          const activity = day.activities[i];
          checkNewPage(35);

          // Activity letter (matches map markers)
          const letter = String.fromCharCode(65 + i);
          pdf.setFillColor(59, 130, 246);
          pdf.circle(margin + 4, yOffset + 4, 4, "F");
          pdf.setFontSize(10);
          pdf.setTextColor(255, 255, 255);
          pdf.text(letter, margin + 4, yOffset + 5.5, { align: "center" });

          // Time and category
          pdf.setFontSize(9);
          pdf.setTextColor(100, 100, 100);
          pdf.text(`${activity.time} | ${activity.category}${activity.duration ? ` | ${activity.duration}` : ""}`, margin + 12, yOffset + 3);

          // Title
          pdf.setFontSize(12);
          pdf.setTextColor(30, 30, 30);
          pdf.text(activity.title, margin + 12, yOffset + 9);

          // Description
          yOffset += 13;
          pdf.setFontSize(9);
          pdf.setTextColor(80, 80, 80);
          const descLines = pdf.splitTextToSize(activity.description, contentWidth - 15);
          for (const line of descLines) {
            checkNewPage(5);
            pdf.text(line, margin + 12, yOffset);
            yOffset += 4;
          }

          // Location
          pdf.setTextColor(100, 100, 100);
          pdf.text(`Location: ${activity.location}`, margin + 12, yOffset + 2);
          yOffset += 12;
        }
      }

      // Save PDF
      pdf.save(`${itinerary.destination.replace(/[^a-zA-Z0-9]/g, "_")}_itinerary.pdf`);
      toast.success("PDF exported with maps!", { id: loadingToast });
    } catch (error) {
      console.error("PDF export error:", error);
      toast.error("Failed to export PDF", { id: loadingToast });
    } finally {
      setIsExporting(false);
    }
  };

  return (
    <button
      onClick={handleExportPDF}
      disabled={isExporting}
      className="w-full px-6 py-3 bg-blue-600 hover:bg-blue-700 disabled:bg-blue-400 text-white font-semibold rounded-lg flex items-center justify-center gap-2"
    >
      {isExporting ? (
        <>
          <svg className="animate-spin h-5 w-5" viewBox="0 0 24 24">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
          </svg>
          Generating PDF...
        </>
      ) : (
        <>
          <svg className="h-5 w-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 10v6m0 0l-3-3m3 3l3-3m2 8H7a2 2 0 01-2-2V5a2 2 0 012-2h5.586a1 1 0 01.707.293l5.414 5.414a1 1 0 01.293.707V19a2 2 0 01-2 2z" />
          </svg>
          Export to PDF
        </>
      )}
    </button>
  );
}
