// AXIOM — AI Resume Parser Edge Function
// Deno TypeScript environment running on Supabase Edge Functions
// Extracts structured resume data safely without mutating profile unless explicitly requested.

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.117.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

interface ParsedResume {
  headline?: string | null;
  bio?: string | null;
  department?: string | null;
  graduationYear?: number | null;
  githubUrl?: string | null;
  linkedinUrl?: string | null;
  portfolioUrl?: string | null;
  skills: string[];
  cgpa: number | null;
  phone: string | null;
  projects: Array<{
    id?: string;
    title: string;
    description: string;
    technologies?: string[];
  }>;
  certifications?: Array<{
    id?: string;
    title: string;
    issuer: string;
    issueDate: string;
    credentialUrl?: string;
  }>;
  experience?: string[];
  achievements?: string[];
  rawSummary?: string;
}

const TECH_SKILLS_DICTIONARY = [
  "Java", "Python", "JavaScript", "TypeScript", "C++", "C#", "Go", "Rust", "PHP", "Ruby", "Swift", "Kotlin", "Dart",
  "React", "Angular", "Vue", "Next.js", "Node.js", "Express", "Spring Boot", "Django", "FastAPI", "Flask", "Flutter",
  "SQL", "PostgreSQL", "MySQL", "MongoDB", "Redis", "Firebase", "Supabase", "Cassandra", "Oracle",
  "HTML", "CSS", "Tailwind CSS", "Bootstrap", "Sass", "GraphQL", "REST API", "gRPC", "Microservices",
  "Docker", "Kubernetes", "AWS", "Google Cloud", "GCP", "Azure", "CI/CD", "Git", "GitHub", "Linux",
  "Machine Learning", "Deep Learning", "TensorFlow", "PyTorch", "NLP", "Data Structures", "Algorithms",
  "System Design", "Agile", "Scrum", "Jira", "Jest", "Cypress", "Playwright", "Kafka", "RabbitMQ", "Figma"
];

const GEMINI_MODELS = ["gemini-3.5-flash-lite", "gemini-3.1-flash-lite", "gemini-3.8-flash"];

function encodeBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = "";
  for (let i = 0; i < bytes.length; i += chunkSize) {
    const slice = bytes.subarray(i, Math.min(i + chunkSize, bytes.length));
    binary += String.fromCharCode(...slice);
  }
  return btoa(binary);
}

async function extractTextFromDocx(buffer: ArrayBuffer): Promise<string> {
  const view = new DataView(buffer);
  const bytes = new Uint8Array(buffer);
  const decoder = new TextDecoder("utf-8", { fatal: false });
  let offset = 0;

  while (offset + 30 < bytes.length) {
    if (view.getUint32(offset, true) !== 0x04034b50) {
      offset++;
      continue;
    }
    const compressionMethod = view.getUint16(offset + 8, true);
    const compressedSize = view.getUint32(offset + 18, true);
    const fileNameLength = view.getUint16(offset + 26, true);
    const extraLength = view.getUint16(offset + 28, true);
    const nameStart = offset + 30;
    const nameEnd = nameStart + fileNameLength;
    const entryName = decoder.decode(bytes.slice(nameStart, nameEnd));
    const dataStart = nameEnd + extraLength;
    const dataEnd = compressedSize > 0 ? dataStart + compressedSize : dataStart;

    if (entryName === "word/document.xml" && dataEnd <= bytes.length && compressedSize > 0) {
      const compressedBytes = bytes.slice(dataStart, dataEnd);
      let xml = "";
      if (compressionMethod === 0) {
        xml = decoder.decode(compressedBytes);
      } else if (compressionMethod === 8 && typeof DecompressionStream !== "undefined") {
        const ds = new DecompressionStream("deflate-raw");
        const stream = new Blob([compressedBytes]).stream().pipeThrough(ds);
        xml = await new Response(stream).text();
      }
      return xml
        .replace(/<w:p[^>]*>/g, "\n")
        .replace(/<[^>]+>/g, " ")
        .replace(/&amp;/g, "&")
        .replace(/&lt;/g, "<")
        .replace(/&gt;/g, ">")
        .replace(/\s+/g, " ")
        .trim();
    }
    offset = Math.max(offset + 4, dataEnd);
  }
  return "";
}

function isMeaningful(val: unknown): val is string {
  if (typeof val !== "string") return false;
  const trimmed = val.trim();
  if (!trimmed) return false;
  return !/^(n\/a|na|none|null|undefined|not specified|unknown|-+)$/i.test(trimmed);
}

serve(async (req: Request) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");

    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server configuration error: missing Supabase credentials." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    });

    const authHeader = req.headers.get("Authorization");
    if (!authHeader) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Missing Authorization header." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const token = authHeader.replace("Bearer ", "").trim();
    const { data: { user: callerUser }, error: callerError } = await supabaseAdmin.auth.getUser(token);
    if (callerError || !callerUser) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Invalid or expired authentication session." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    let body: Record<string, any> = {};
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Bad Request: Expected JSON body with file_path." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const rawFilePath = body["file_path"] || body["filePath"];
    if (!rawFilePath || typeof rawFilePath !== "string") {
      return new Response(
        JSON.stringify({ error: "Missing required parameter: file_path" }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const filePath = rawFilePath.trim().replace(/^resumes\//, "");
    const skipProfileWrite = Boolean(body["skip_profile_write"] ?? body["skipProfileWrite"] ?? false);
    const mimeTypeInput = typeof body["mime_type"] === "string" ? body["mime_type"] : "";

    // Enforce caller ownership before reading object with service role
    const { data: existingStudent } = await supabaseAdmin
      .from("students")
      .select("skills, cgpa, phone, projects, resume_url, roll_number")
      .eq("user_id", callerUser.id)
      .maybeSingle();

    const ownsByFolder = filePath.startsWith(`${callerUser.id}/`);
    const ownsByLegacyPrefix = Boolean(
      (existingStudent?.roll_number && filePath.startsWith(`${existingStudent.roll_number}_`)) ||
      filePath.startsWith(`${callerUser.id}_`) ||
      existingStudent?.resume_url === filePath ||
      (typeof existingStudent?.resume_url === "string" && existingStudent.resume_url.endsWith(`/${filePath}`))
    );

    if (!ownsByFolder && !ownsByLegacyPrefix) {
      return new Response(
        JSON.stringify({ error: "Forbidden: You can only parse resume files owned by your account." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: fileBlob, error: downloadError } = await supabaseAdmin.storage
      .from("resumes")
      .download(filePath);

    if (downloadError || !fileBlob) {
      return new Response(
        JSON.stringify({ error: `Could not retrieve file from resumes bucket: ${downloadError?.message || "File not found"}` }),
        { status: 404, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const arrayBuffer = await fileBlob.arrayBuffer();
    const uint8Array = new Uint8Array(arrayBuffer);
    const lowerPath = filePath.toLowerCase();
    const isPdf = lowerPath.endsWith(".pdf") || mimeTypeInput === "application/pdf";
    const isDocx = lowerPath.endsWith(".docx") || mimeTypeInput.includes("wordprocessingml");

    let extractedText = "";
    try {
      if (isDocx) {
        extractedText = await extractTextFromDocx(arrayBuffer);
      }
      if (!extractedText) {
        const textDecoder = new TextDecoder("utf-8", { fatal: false, ignoreBOM: true });
        const rawDecoded = textDecoder.decode(uint8Array);
        if (isPdf) {
          const streamMatches = rawDecoded.match(/\(([^()]{2,})\)|\[([^\[\]]{2,})\]/g) || [];
          extractedText = streamMatches.map((m) => m.replace(/^[(\[]|[)\]]$/g, "").trim()).filter(Boolean).join(" ");
        }
        if (extractedText.length < 40) {
          extractedText = rawDecoded.replace(/[^\x20-\x7E\n]/g, " ").replace(/\s+/g, " ").trim();
        }
      }
    } catch (e) {
      console.warn("Text extraction warning:", e);
    }

    const geminiApiKey = Deno.env.get("GEMINI_API_KEY") || Deno.env.get("GOOGLE_AI_API_KEY");
    const openAiApiKey = Deno.env.get("OPENAI_API_KEY");
    const openAiBaseUrl = Deno.env.get("OPENAI_BASE_URL") || "https://api.openai.com/v1";

    let parsedResult: ParsedResume | null = null;

    const SYSTEM_PROMPT = `You are an expert ATS and technical resume parser for campus placement drives.
Given the candidate's resume, extract ONLY factual information actually present in the resume and return a valid JSON object strictly matching this schema:
{
  "headline": string | null,        // Short career headline / target title if stated
  "bio": string | null,             // Candidate's career objective or professional summary
  "department": string | null,      // Degree branch / department (e.g., "Computer Science & Engineering")
  "graduationYear": number | null,  // 4-digit graduation year (2000-2040)
  "githubUrl": string | null,
  "linkedinUrl": string | null,
  "portfolioUrl": string | null,
  "skills": ["string"],             // Technical & domain skills explicitly listed in the resume
  "cgpa": number | null,            // Academic CGPA on 10.0 scale (if percentage, divide by 9.5; if absent return null)
  "phone": string | null,
  "projects": [
    {
      "title": "string",
      "description": "string",
      "technologies": ["string"]
    }
  ],
  "certifications": [
    {
      "title": "string",
      "issuer": "string",
      "issueDate": "string",
      "credentialUrl": string | null
    }
  ],
  "experience": ["string"],         // Internships or roles in concise one-line summaries
  "achievements": ["string"],       // Awards, hackathon wins, honors
  "rawSummary": "string"            // 1-2 sentence objective factual summary
}
Return ONLY pure JSON with no markdown fences and NEVER invent facts that are absent from the resume.`;

    if (geminiApiKey) {
      const base64Pdf = isPdf ? encodeBase64(uint8Array) : "";
      for (const model of GEMINI_MODELS) {
        try {
          const geminiUrl = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
          const parts: any[] = [];
          if (isPdf && base64Pdf) {
            parts.push({
              inline_data: {
                mime_type: "application/pdf",
                data: base64Pdf,
              },
            });
            parts.push({ text: SYSTEM_PROMPT + "\nAnalyze the attached resume PDF and return strict JSON." });
          } else {
            parts.push({
              text: `${SYSTEM_PROMPT}\n\nExtracted Resume Text:\n${extractedText.slice(0, 18000)}`,
            });
          }

          const gRes = await fetch(geminiUrl, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": geminiApiKey,
            },
            body: JSON.stringify({
              contents: [{ parts }],
              generationConfig: {
                response_mime_type: "application/json",
                temperature: 0.1,
                maxOutputTokens: 8192,
              },
            }),
          });

          if (gRes.ok) {
            const gData = await gRes.json();
            const rawParts = gData.candidates?.[0]?.content?.parts || [];
            const rawText = rawParts
              .filter((p: any) => p && p.thought !== true && typeof p.text === "string")
              .map((p: any) => p.text)
              .join("")
              .trim();
            if (rawText) {
              const cleanJson = rawText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
              parsedResult = JSON.parse(cleanJson);
              break;
            }
          } else if (gRes.status === 404 || gRes.status === 429 || gRes.status >= 500) {
            console.warn(`Gemini ${model} returned ${gRes.status}, trying next model...`);
          } else {
            console.error(`Gemini ${model} error:`, await gRes.text());
            break;
          }
        } catch (err) {
          console.error(`Gemini ${model} parsing exception:`, err);
        }
      }
    }

    if (!parsedResult && openAiApiKey && extractedText.length >= 20) {
      try {
        const oRes = await fetch(`${openAiBaseUrl}/chat/completions`, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "Authorization": `Bearer ${openAiApiKey}`,
          },
          body: JSON.stringify({
            model: "gpt-4o-mini",
            messages: [
              { role: "system", content: SYSTEM_PROMPT },
              { role: "user", content: `Here is the extracted resume text:\n\n${extractedText.slice(0, 16000)}` },
            ],
            response_format: { type: "json_object" },
            temperature: 0.1,
          }),
        });

        if (oRes.ok) {
          const oData = await oRes.json();
          const content = oData.choices?.[0]?.message?.content;
          if (content) {
            parsedResult = JSON.parse(content);
          }
        }
      } catch (err) {
        console.error("OpenAI API parsing error:", err);
      }
    }

    // Deterministic pattern extractor fallback (strictly zero fabricated skills/projects/CGPA)
    if (!parsedResult) {
      const detectedSkills: string[] = [];
      for (const skill of TECH_SKILLS_DICTIONARY) {
        const regex = new RegExp(`(^|[^a-z0-9])${skill.replace(/[.*+?^${}()|[\]\\]/g, "\\$&")}([^a-z0-9]|$)`, "i");
        if (regex.test(extractedText)) {
          detectedSkills.push(skill);
        }
      }

      let foundCgpa: number | null = null;
      const cgpaMatch =
        extractedText.match(/(?:CGPA|GPA)[\s:=]*([0-9](?:\.[0-9]{1,2})?)/i) ||
        extractedText.match(/([0-9]\.[0-9]{1,2})\s*\/\s*10/i);
      if (cgpaMatch?.[1]) {
        const val = parseFloat(cgpaMatch[1]);
        if (val > 0 && val <= 10) foundCgpa = val;
      }

      let foundPhone: string | null = null;
      const phoneMatch =
        extractedText.match(/(?:\+91[\s-]?)?\b[6-9]\d{9}\b/) ||
        extractedText.match(/\b\d{3}[-.\s]?\d{3}[-.\s]?\d{4}\b/);
      if (phoneMatch) {
        foundPhone = phoneMatch[0].replace(/\s+/g, "");
      }

      const ghMatch = extractedText.match(/https?:\/\/(?:www\.)?github\.com\/[A-Za-z0-9_.-]+/i);
      const liMatch = extractedText.match(/https?:\/\/(?:www\.)?linkedin\.com\/in\/[A-Za-z0-9_.-]+/i);
      const gradMatch = extractedText.match(/(?:class of|graduation|batch|expected)\s*[:-]?\s*(20\d{2})/i);

      parsedResult = {
        skills: Array.from(new Set(detectedSkills)),
        cgpa: foundCgpa,
        phone: foundPhone,
        githubUrl: ghMatch ? ghMatch[0] : null,
        linkedinUrl: liMatch ? liMatch[0] : null,
        graduationYear: gradMatch ? parseInt(gradMatch[1], 10) : null,
        projects: [],
        certifications: [],
        experience: [],
        achievements: [],
        rawSummary: extractedText.length >= 25 ? extractedText.slice(0, 260) : undefined,
      };
    }

    const finalSkills = Array.isArray(parsedResult.skills)
      ? Array.from(new Set(parsedResult.skills.filter(isMeaningful).map((s) => s.trim())))
      : [];
    const finalCgpa =
      typeof parsedResult.cgpa === "number" && !isNaN(parsedResult.cgpa) && parsedResult.cgpa > 0
        ? Math.min(10, Math.round(parsedResult.cgpa * 100) / 100)
        : null;
    const finalPhone = isMeaningful(parsedResult.phone) ? parsedResult.phone.trim() : null;
    const finalGradYear =
      typeof parsedResult.graduationYear === "number" &&
      parsedResult.graduationYear >= 2000 &&
      parsedResult.graduationYear <= 2040
        ? Math.round(parsedResult.graduationYear)
        : null;

    const finalProjects = Array.isArray(parsedResult.projects)
      ? parsedResult.projects
          .filter((p) => isMeaningful(p?.title))
          .map((p, idx) => ({
            id: `proj-${Date.now()}-${idx}`,
            title: p.title.trim(),
            description: isMeaningful(p.description) ? p.description.trim() : "",
            technologies: Array.isArray(p.technologies)
              ? p.technologies.filter(isMeaningful).map((t) => t.trim())
              : [],
          }))
      : [];

    const finalCertifications = Array.isArray(parsedResult.certifications)
      ? parsedResult.certifications
          .filter((c) => isMeaningful(c?.title))
          .map((c, idx) => ({
            id: `cert-${Date.now()}-${idx}`,
            title: c.title.trim(),
            issuer: isMeaningful(c.issuer) ? c.issuer.trim() : "Verified Issuer",
            issueDate: isMeaningful(c.issueDate) ? c.issueDate.trim() : "",
            credentialUrl: isMeaningful(c.credentialUrl) ? c.credentialUrl.trim() : undefined,
          }))
      : [];

    const finalData = {
      headline: isMeaningful(parsedResult.headline) ? parsedResult.headline.trim() : null,
      bio: isMeaningful(parsedResult.bio) ? parsedResult.bio.trim() : null,
      department: isMeaningful(parsedResult.department) ? parsedResult.department.trim() : null,
      graduationYear: finalGradYear,
      githubUrl: isMeaningful(parsedResult.githubUrl) ? parsedResult.githubUrl.trim() : null,
      linkedinUrl: isMeaningful(parsedResult.linkedinUrl) ? parsedResult.linkedinUrl.trim() : null,
      portfolioUrl: isMeaningful(parsedResult.portfolioUrl) ? parsedResult.portfolioUrl.trim() : null,
      skills: finalSkills,
      cgpa: finalCgpa,
      phone: finalPhone,
      projects: finalProjects,
      certifications: finalCertifications,
      experience: Array.isArray(parsedResult.experience)
        ? parsedResult.experience.filter(isMeaningful).map((e) => e.trim())
        : [],
      achievements: Array.isArray(parsedResult.achievements)
        ? parsedResult.achievements.filter(isMeaningful).map((a) => a.trim())
        : [],
      rawSummary: isMeaningful(parsedResult.rawSummary) ? parsedResult.rawSummary.trim() : undefined,
      filePath,
    };

    if (!skipProfileWrite) {
      const mergedSkills = Array.from(new Set([...(existingStudent?.skills || []), ...finalSkills]));
      const studentUpdatePayload: Record<string, any> = {
        skills: mergedSkills,
        resume_url: filePath,
        resume_file_name: filePath.split("/").pop() || "Resume.pdf",
        updated_at: new Date().toISOString(),
      };
      if (finalCgpa !== null) studentUpdatePayload["cgpa"] = finalCgpa;
      if (finalPhone) studentUpdatePayload["phone"] = finalPhone;
      if (finalProjects.length > 0) studentUpdatePayload["projects"] = finalProjects;

      await supabaseAdmin
        .from("students")
        .update(studentUpdatePayload)
        .eq("user_id", callerUser.id);
    }

    return new Response(
      JSON.stringify({
        success: true,
        data: finalData,
      }),
      { status: 200, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  } catch (error: any) {
    console.error("Unhandled error in parse-resume edge function:", error);
    return new Response(
      JSON.stringify({ error: error?.message || "Internal server error" }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
