const { GoogleGenAI } = require('@google/genai');
const db = require('./database');
require('dotenv').config();

const ai = new GoogleGenAI({ apiKey: process.env.GEMINI_API_KEY });

/**
 * Extracts structured room specifications from the user requirements and uploaded images.
 * If Gemini fails or lacks specific access, it fallbacks to a smart rule-based estimation.
 */
async function analyzeRoom(roomDetails, photoUrls) {
  const prompt = `
You are an expert interior architect. Analyze the given room metadata and return a structured JSON representing the spatial design layout, furniture elements, and wall/floor finishes.

Room Name: ${roomDetails.name}
Room Dimensions: Length=${roomDetails.length_m}m, Width=${roomDetails.width_m}m, Height=${roomDetails.height_m}m
Design Requirements: ${roomDetails.design_requirements}

Rules:
1. Provide a list of "elements" (furniture items like wardrobe, bed, desk, door, window).
2. For each element, specify "type", "dimensions" (width_m, depth_m, height_m), "position" (x, y coordinate offsets relative to room center or walls, and "pos_wall" being one of: 'north', 'east', 'south', 'west'), and "material".
3. Provide room "finishes" including flooring material, ceiling type, and paint colors, calculating the area in m2 (flooring/ceiling area = length * width, paint area = 2 * height * (length + width) - door/window allowances).
4. Do not exceed the physical limits of the room: Length ${roomDetails.length_m}m, Width ${roomDetails.width_m}m.
5. Make sure positions do not overlap.

Respond ONLY with a valid JSON matching this schema:
{
  "elements": [
    {
      "id": "string (unique)",
      "type": "string",
      "dimensions": { "width_m": 0.0, "depth_m": 0.0, "height_m": 0.0 },
      "position": { "x": 0.0, "y": 0.0, "wall": "north/east/south/west" },
      "material": "string"
    }
  ],
  "finishes": {
    "flooring": { "material": "string", "area_m2": 0.0 },
    "ceiling": { "type": "string", "area_m2": 0.0 },
    "paint": { "color": "string", "area_m2": 0.0 }
  }
}
`;

  try {
    // We use gemini-2.5-flash which is perfect for structured outputs
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash',
      contents: prompt,
      config: {
        responseMimeType: "application/json"
      }
    });

    const resultText = response.text;
    const parsedData = JSON.parse(resultText);
    return parsedData;
  } catch (error) {
    console.error("Gemini analysis error, running rule-based fallback:", error.message);
    return getFallbackDesign(roomDetails);
  }
}

/**
 * Validates layout dimensions and checks for collisions.
 */
function validateLayout(dimensions, elements) {
  const { length_m, width_m } = dimensions;
  const errors = [];

  // Check if elements fit inside boundaries
  elements.forEach(el => {
    const w = el.dimensions.width_m;
    const d = el.dimensions.depth_m;
    
    // Check basic dimension checks
    if (w > length_m || d > width_m) {
      errors.push(`Element ${el.type} (${w}mx${d}m) exceeds room boundaries (${length_m}mx${width_m}m).`);
    }
  });

  // Calculate overlapping bounds (Simplified 2D bounding box intersection check)
  for (let i = 0; i < elements.length; i++) {
    for (let j = i + 1; j < elements.length; j++) {
      const e1 = elements[i];
      const e2 = elements[j];
      
      // If they are on the same wall, check overlap along width
      if (e1.position.wall === e2.position.wall) {
        const dist = Math.abs(e1.position.x - e2.position.x);
        const minSafeDist = (e1.dimensions.width_m + e2.dimensions.width_m) / 2;
        if (dist < minSafeDist) {
          errors.push(`Overlap detected between ${e1.type} and ${e2.type} along the ${e1.position.wall} wall.`);
        }
      }
    }
  }

  return {
    valid: errors.length === 0,
    errors
  };
}

/**
 * Fallback design model generator in case of network/API errors.
 */
function getFallbackDesign(room) {
  const area = room.length_m * room.width_m;
  const wallArea = 2 * room.height_m * (room.length_m + room.width_m);

  // Smart defaults based on room names
  const nameLower = room.name.toLowerCase();
  let elements = [];
  let finishes = {
    flooring: { material: "سيراميك فرز أول", area_m2: area },
    ceiling: { type: "جبسي مع بيت نور", area_m2: area },
    paint: { color: "أبيض دافئ مطفي", area_m2: wallArea - 4 } // 4m2 allowance for doors/windows
  };

  if (nameLower.includes("نوم") || nameLower.includes("bedroom")) {
    elements = [
      {
        id: "bed_1",
        type: "سرير مزدوج",
        dimensions: { width_m: 1.8, depth_m: 2.0, height_m: 0.8 },
        position: { x: room.length_m / 2 - 1, y: 0.1, wall: "south" },
        material: "خشب زان"
      },
      {
        id: "wardrobe_1",
        type: "دولاب ملابس",
        dimensions: { width_m: 2.4, depth_m: 0.6, height_m: 2.2 },
        position: { x: 0, y: room.width_m - 0.7, wall: "north" },
        material: "خشب أبيض مطفي"
      }
    ];
  } else if (nameLower.includes("معيشة") || nameLower.includes("living") || nameLower.includes("صالون")) {
    elements = [
      {
        id: "sofa_1",
        type: "كنبة ثلاثية",
        dimensions: { width_m: 2.2, depth_m: 0.9, height_m: 0.85 },
        position: { x: 0, y: 0.1, wall: "south" },
        material: "قماش قطيفة كحلي"
      },
      {
        id: "tv_table_1",
        type: "طاولة تلفزيون",
        dimensions: { width_m: 1.6, depth_m: 0.4, height_m: 0.5 },
        position: { x: 0, y: room.width_m - 0.5, wall: "north" },
        material: "خشب أرو"
      }
    ];
  } else {
    // Default setup
    elements = [
      {
        id: "door_1",
        type: "باب غطاء خشبي",
        dimensions: { width_m: 0.9, depth_m: 0.1, height_m: 2.1 },
        position: { x: 0.5, y: 0, wall: "west" },
        material: "خشب"
      }
    ];
  }

  return { elements, finishes };
}

module.exports = {
  analyzeRoom,
  validateLayout,
  getFallbackDesign
};
