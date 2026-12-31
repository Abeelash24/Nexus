// AXIOM — AI-Powered Candidate Fit Summary Edge Function
// Deno TypeScript environment running on Supabase Edge Functions
// Evaluates candidate skills against job requirements using Google Gemini API

import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2.117.2";

const corsHeaders = {
  "Access-Control-Allow-Origin": "*",
  "Access-Control-Allow-Headers": "authorization, x-client-info, apikey, content-type",
  "Access-Control-Allow-Methods": "POST, OPTIONS",
};

const FIT_MODELS = ["gemini-3.5-flash-lite", "gemini-3.8-flash"];
const RETRYABLE_STATUSES = new Set([404, 429, 500, 503, 504]);

interface FitSummaryPayload {
  student_skills?: string[] | string;
  job_requirements?: string[] | string;
  job_title?: string;
  candidate_name?: string;
  student_cgpa?: number;
  minimum_cgpa?: number;
}

serve(async (req: Request) => {
  // 1. Handle CORS Preflight
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  if (req.method !== "POST") {
    return new Response(
      JSON.stringify({ error: "Method Not Allowed. Use POST." }),
      { status: 405, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }

  try {
    // 2. Verify Caller Authentication & Role (Recruiter or Admin only)
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const supabaseServiceRoleKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    if (!supabaseUrl || !supabaseServiceRoleKey) {
      return new Response(
        JSON.stringify({ error: "Server configuration error: missing Supabase credentials." }),
        { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const authHeader = req.headers.get("Authorization") || "";
    const bearerMatch = authHeader.match(/^Bearer\s+(.+)$/i);
    const token = bearerMatch ? bearerMatch[1].trim() : "";
    if (!token) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Missing Bearer token." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const supabaseAdmin = createClient(supabaseUrl, supabaseServiceRoleKey, {
      auth: { autoRefreshToken: false, persistSession: false },
    });

    const { data: { user: callerUser }, error: callerError } = await supabaseAdmin.auth.getUser(token);
    if (callerError || !callerUser) {
      return new Response(
        JSON.stringify({ error: "Unauthorized: Invalid or expired authentication session." }),
        { status: 401, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    const { data: callerProfile, error: profileErr } = await supabaseAdmin
      .from("users")
      .select("role, is_active, status")
      .eq("id", callerUser.id)
      .maybeSingle();

    if (
      profileErr ||
      !callerProfile ||
      callerProfile.is_active === false ||
      callerProfile.status === "deactivated" ||
      (callerProfile.role !== "recruiter" && callerProfile.role !== "admin")
    ) {
      return new Response(
        JSON.stringify({ error: "Forbidden: Recruiter or administrator access required." }),
        { status: 403, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 3. Parse request JSON
    let body: FitSummaryPayload = {};
    try {
      body = await req.json();
    } catch {
      return new Response(
        JSON.stringify({ error: "Invalid JSON body. Expected student_skills and job_requirements." }),
        { status: 400, headers: { ...corsHeaders, "Content-Type": "application/json" } }
      );
    }

    // 4. Normalize input arrays
    const rawSkills = body.student_skills;
    const rawRequirements = body.job_requirements;
    const jobTitle = (body.job_title || "Target Role").trim();
    const candidateName = (body.candidate_name || "Candidate").trim();
    const studentCgpa = body.student_cgpa;
    const minimumCgpa = body.minimum_cgpa;

    const studentSkills: string[] = Array.isArray(rawSkills)
      ? rawSkills.map(s => String(s).trim()).filter(Boolean)
      : typeof rawSkills === "string"
      ? rawSkills.split(/[,;\n]+/).map(s => s.trim()).filter(Boolean)
      : [];

    const jobRequirements: string[] = Array.isArray(rawRequirements)
      ? rawRequirements.map(r => String(r).trim()).filter(Boolean)
      : typeof rawRequirements === "string"
      ? rawRequirements.split(/[,;\n]+/).map(r => r.trim()).filter(Boolean)
      : [];

    const studentSkillsLower = new Set(studentSkills.map(s => s.toLowerCase()));
    const matchedSkills = jobRequirements.filter(reqItem => studentSkillsLower.has(reqItem.toLowerCase()));
    const missingSkills = jobRequirements.filter(reqItem => !studentSkillsLower.has(reqItem.toLowerCase()));

    const totalReqs = Math.max(jobRequirements.length, 1);
    const matchPercentage = Math.min(100, Math.round((matchedSkills.length / totalReqs) * 100));
    const matchLevel = matchPercentage >= 75 ? "High Fit" : matchPercentage >= 45 ? "Moderate Fit" : "Needs Review";

    // 5. Call active Gemini Flash models with x-goog-api-key header & part.thought filtering
    const geminiApiKey = (Deno.env.get("GEMINI_API_KEY") || Deno.env.get("GOOGLE_AI_API_KEY") || "").trim();
    let summaryText = "";
    let source = "gemini";

    if (geminiApiKey) {
      const prompt = `You are an expert technical recruiter and talent evaluation specialist conducting candidate screening for a top-tier software and engineering campus placement drive.

Candidate Name: ${candidateName}
Target Role: ${jobTitle}
${studentCgpa !== undefined ? `Candidate Academic CGPA: ${studentCgpa} / 10.0` : ""}
${minimumCgpa !== undefined ? `Minimum Required CGPA: ${minimumCgpa} / 10.0` : ""}
Candidate Technical Skills: ${studentSkills.length > 0 ? studentSkills.join(", ") : "None specified"}
Job Role Requirements: ${jobRequirements.length > 0 ? jobRequirements.join(", ") : "General software engineering competencies"}
Pre-computed Skill Overlap:
- Matched Skills: ${matchedSkills.length > 0 ? matchedSkills.join(", ") : "None"}
- Missing Skills / Requirements: ${missingSkills.length > 0 ? missingSkills.join(", ") : "None"}

INSTRUCTIONS:
Generate a concise, authoritative evaluation of EXACTLY TWO (2) SENTENCES evaluating the candidate's fit for this role:
- Sentence 1: Highlight the candidate's strongest skill alignments and relevant technical proficiencies for the role.
- Sentence 2: Identify any potential skill gaps, missing prerequisites, or specific technical areas that should be probed in upcoming interview rounds.

Formatting Rules:
- Output MUST be exactly two sentences.
- Do NOT include greetings, intro phrases (e.g. "Here is the summary"), bullet points, or markdown formatting.
- Respond in valid JSON format:
{
  "summary": "First sentence highlighting strong matches. Second sentence identifying skill gaps and interview suggestions."
}`;

      for (const model of FIT_MODELS) {
        try {
          const geminiEndpoint = `https://generativelanguage.googleapis.com/v1beta/models/${model}:generateContent`;
          const response = await fetch(geminiEndpoint, {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              "x-goog-api-key": geminiApiKey,
            },
            body: JSON.stringify({
              contents: [{ parts: [{ text: prompt }] }],
              generationConfig: {
                temperature: 0.2,
                maxOutputTokens: 1024,
                responseMimeType: "application/json",
              },
            }),
          });

          if (response.ok) {
            const result = await response.json();
            const parts = result.candidates?.[0]?.content?.parts || [];
            const candidateText = parts
              .filter((p: any) => p && p.thought !== true && typeof p.text === "string")
              .map((p: any) => p.text)
              .join("")
              .trim();

            if (candidateText) {
              const cleanJson = candidateText.replace(/^```(?:json)?\s*/i, "").replace(/\s*```$/i, "").trim();
              const parsed = JSON.parse(cleanJson);
              if (parsed.summary && typeof parsed.summary === "string") {
                summaryText = parsed.summary.trim();
                break;
              }
            }
          } else if (RETRYABLE_STATUSES.has(response.status)) {
            console.warn(`Gemini ${model} returned ${response.status}, trying next fallback...`);
            continue;
          } else {
            console.warn(`Gemini ${model} returned ${response.status}:`, await response.text());
            break;
          }
        } catch (geminiErr) {
          console.warn(`Gemini ${model} error:`, geminiErr);
        }
      }
    }

    // 6. Fallback Heuristic Generator (guarantees availability if key unset or transient failure)
    if (!summaryText) {
      source = "heuristic_model";
      const matchedSnippet = matchedSkills.length > 0
        ? matchedSkills.slice(0, 3).join(", ")
        : studentSkills.slice(0, 3).join(", ") || "core technical fundamentals";

      const missingSnippet = missingSkills.length > 0
        ? missingSkills.slice(0, 3).join(", ")
        : "advanced domain architecture";

      if (matchPercentage >= 75) {
        summaryText = `${candidateName} demonstrates strong technical alignment in ${matchedSnippet}, positioning them as a high-potential day-one contributor for the ${jobTitle} role. While overall technical fit is robust, verifying hands-on depth in ${missingSnippet} during technical rounds is recommended.`;
      } else if (matchPercentage >= 40) {
        summaryText = `${candidateName} showcases foundational proficiency in ${matchedSnippet}, satisfying several core baseline requirements for the ${jobTitle} position. However, noticeable gaps in ${missingSnippet} indicate that targeted interview probing and potential ramp-up support will be essential.`;
      } else {
        summaryText = `${candidateName} possesses transferable baseline skills including ${matchedSnippet}, but exhibits significant gaps against key ${jobTitle} requirements such as ${missingSnippet}. Deeper technical screening is advised to assess the candidate's learning agility and domain depth before advancement.`;
      }
    }

    return new Response(
      JSON.stringify({
        success: true,
        summary: summaryText,
        match_percentage: matchPercentage,
        match_level: matchLevel,
        matched_skills: matchedSkills,
        missing_skills: missingSkills,
        source: source,
        candidate_name: candidateName,
        job_title: jobTitle,
        evaluated_at: new Date().toISOString(),
      }),
      {
        status: 200,
        headers: { ...corsHeaders, "Content-Type": "application/json" },
      }
    );
  } catch (err: any) {
    console.error("Unhandled error in generate-fit-summary:", err);
    return new Response(
      JSON.stringify({
        success: false,
        error: err?.message || "Internal server error generating candidate fit summary.",
      }),
      { status: 500, headers: { ...corsHeaders, "Content-Type": "application/json" } }
    );
  }
});
