
import { GoogleGenAI, Type } from "@google/genai";
import mammoth from 'mammoth';

// Use PDFJS from window to avoid top-level await build issues with ES modules
const pdfjsLib = (window as any).pdfjsLib;
if (pdfjsLib) {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/pdf.worker.min.js';
}

// Helper to convert Blob/File to Base64
export const fileToGenerativePart = async (file: File): Promise<{ inlineData: { data: string; mimeType: string } }> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve({
        inlineData: {
          data: base64String,
          mimeType: file.type
        },
      });
    };
    reader.onerror = reject;
    reader.readAsDataURL(file);
  });
};

// Convert PDF first page to Image (Base64) - For Vision/Face Detection
const pdfToImage = async (file: File): Promise<string> => {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
        const page = await pdf.getPage(1);
        
        const viewport = page.getViewport({ scale: 2.0 }); // Scale up for better quality
        const canvas = document.createElement('canvas');
        const context = canvas.getContext('2d');
        
        if (!context) throw new Error("Canvas context not available");

        canvas.height = viewport.height;
        canvas.width = viewport.width;

        await page.render({ canvasContext: context, viewport: viewport }).promise;
        
        // Return raw base64 without prefix for Gemini
        return canvas.toDataURL('image/jpeg', 0.8).split(',')[1];
    } catch (error) {
        console.error("PDF Render Error:", error);
        throw error;
    }
};

// Extract full text from PDF (All Pages) - For Accuracy
const extractTextFromPdf = async (file: File): Promise<string> => {
  try {
      const arrayBuffer = await file.arrayBuffer();
      const pdf = await pdfjsLib.getDocument({ data: arrayBuffer }).promise;
      let fullText = '';
      
      // Iterate over all pages
      for (let i = 1; i <= pdf.numPages; i++) {
        const page = await pdf.getPage(i);
        const textContent = await page.getTextContent();
        const pageText = textContent.items.map((item: any) => item.str).join(' ');
        fullText += `\n--- Page ${i} ---\n${pageText}`;
      }
      return fullText;
  } catch (error) {
      console.error("PDF Text Extraction Error:", error);
      throw error;
  }
};

// Extract text from DOCX
const extractTextFromDocx = async (file: File): Promise<string> => {
    try {
        const arrayBuffer = await file.arrayBuffer();
        const result = await mammoth.extractRawText({ arrayBuffer });
        return result.value;
    } catch (error) {
        console.error("DOCX Extraction Error:", error);
        throw error;
    }
}

// Crop image based on bounding box [ymin, xmin, ymax, xmax] (0-1000 scale)
const cropImage = async (base64Image: string, box: number[]): Promise<string | undefined> => {
    if (!box || box.length !== 4) return undefined;
    
    const [ymin, xmin, ymax, xmax] = box;
    if (ymin === 0 && xmin === 0 && ymax === 0 && xmax === 0) return undefined;

    return new Promise((resolve) => {
        const img = new Image();
        img.onload = () => {
            const canvas = document.createElement('canvas');
            const ctx = canvas.getContext('2d');
            if (!ctx) { resolve(undefined); return; }

            const width = img.width;
            const height = img.height;

            // Convert 0-1000 scale to pixels
            const x = (xmin / 1000) * width;
            const y = (ymin / 1000) * height;
            const w = ((xmax - xmin) / 1000) * width;
            const h = ((ymax - ymin) / 1000) * height;

            // Add a small padding
            const padding = Math.max(w, h) * 0.1;
            const sx = Math.max(0, x - padding);
            const sy = Math.max(0, y - padding);
            const sw = Math.min(width - sx, w + padding * 2);
            const sh = Math.min(height - sy, h + padding * 2);

            canvas.width = sw;
            canvas.height = sh;

            ctx.drawImage(img, sx, sy, sw, sh, 0, 0, sw, sh);
            resolve(canvas.toDataURL('image/jpeg', 0.9));
        };
        img.src = `data:image/jpeg;base64,${base64Image}`;
    });
};

// Initialize Gemini client
const apiKey = process.env.API_KEY || ''; 
const ai = new GoogleGenAI({ apiKey });

export const parseCV = async (file: File): Promise<any> => {
  // Using Gemini 2.5 Flash (Replacement for deprecated 1.5 models)
  const modelId = 'gemini-2.5-flash';
  
  let inputs: any[] = [];
  let imageBase64ForCropping = '';
  let isVisionAvailable = false;

  // --- DATA INGESTION STRATEGY ---
  try {
      if (file.type === 'application/vnd.openxmlformats-officedocument.wordprocessingml.document') {
          // DOCX: Text only
          const text = await extractTextFromDocx(file);
          inputs.push({ text: `RESUME TEXT CONTENT:\n${text}` });
      } 
      else if (file.type === 'application/pdf') {
          // PDF HYBRID: Text (All Pages) + Vision (Page 1)
          const fullText = await extractTextFromPdf(file);
          inputs.push({ text: `RESUME TEXT CONTENT (Spanning ${file.size} bytes):\n${fullText}` });

          try {
              const page1Image = await pdfToImage(file);
              imageBase64ForCropping = page1Image;
              isVisionAvailable = true;
              inputs.push({ inlineData: { data: page1Image, mimeType: 'image/jpeg' } });
              inputs.push({ text: "Included above is the visual layout of Page 1 for reference and face detection." });
          } catch (e) {
              console.warn("Vision render failed for PDF, falling back to text-only analysis.");
          }
      } 
      else {
          // IMAGE: Vision only
          const part = await fileToGenerativePart(file);
          imageBase64ForCropping = part.inlineData.data;
          isVisionAvailable = true;
          inputs.push({ inlineData: { data: part.inlineData.data, mimeType: part.inlineData.mimeType } });
          inputs.push({ text: "Analyze this resume image." });
      }
  } catch (error) {
      console.error("File processing error:", error);
      throw new Error("Failed to read file content.");
  }

  const baseProperties = {
    name: { type: Type.STRING },
    email: { type: Type.STRING },
    phone: { type: Type.STRING },
    totalExperienceYears: { type: Type.NUMBER },
    currentLocation: { type: Type.STRING },
    preferredLocation: { type: Type.STRING },
    skills: { type: Type.ARRAY, items: { type: Type.STRING } },
    role: { type: Type.STRING },
    summary: { type: Type.STRING },
    certifications: { type: Type.ARRAY, items: { type: Type.STRING } },
  };

  const schemaProperties = isVisionAvailable 
    ? { ...baseProperties, faceCoordinates: { type: Type.ARRAY, items: { type: Type.INTEGER }, description: "Bounding box [ymin, xmin, ymax, xmax] (0-1000)" } }
    : baseProperties;

  const prompt = `
    You are an expert HR AI. Goal: 100% Extraction Accuracy.
    
    1. **Analyze Full Text**: Do not stop at page 1.
    2. **Experience Calculation**: Mathematically sum up work history durations. Round to nearest 0.5 years.
    3. **Role**: Extract most recent/target job title.
    4. **Skills**: Hard technical skills only.
    5. **Face Detection**: If profile picture exists, return bounding box.
  `;
  
  inputs.push({ text: prompt });

  try {
    const response = await ai.models.generateContent({
      model: modelId,
      contents: { parts: inputs },
      config: {
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: schemaProperties,
          required: ["name", "skills", "role", "totalExperienceYears"],
        }
      }
    });

    if (response.text) {
      const data = JSON.parse(response.text);
      
      if (isVisionAvailable && data.faceCoordinates && data.faceCoordinates.some((c: number) => c > 0)) {
          try {
            const croppedFace = await cropImage(imageBase64ForCropping, data.faceCoordinates);
            if (croppedFace) {
                data.profileImage = croppedFace;
            }
          } catch (e) { console.warn("Face cropping failed", e); }
      }
      
      return data;
    }
    throw new Error("No text returned from model");
  } catch (error) {
    console.error("Gemini Parsing Error:", error);
    throw error;
  }
};

export const generateMatchAnalysis = async (jobDescription: string, candidateSummary: string): Promise<string> => {
    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: `Compare this candidate summary against the job requirement. Give a 1-sentence compatibility score and reason.\n\nCandidate: ${candidateSummary}\n\nJob: ${jobDescription}`,
        });
        return response.text || "Analysis failed.";
    } catch (e) {
        return "Analysis unavailable.";
    }
}
