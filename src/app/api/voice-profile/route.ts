import { NextResponse } from "next/server";
import { mutateDb } from "@/lib/store";
import type { VoiceProfile } from "@/lib/types";

export async function PUT(request: Request) {
  try {
    const body = (await request.json()) as Partial<VoiceProfile>;
    const updated = await mutateDb((state) => {
      state.voiceProfile = {
        persona: body.persona ?? state.voiceProfile.persona,
        roleTitle:
          typeof body.roleTitle === "string"
            ? body.roleTitle.trim()
            : state.voiceProfile.roleTitle,
        audience:
          typeof body.audience === "string"
            ? body.audience.trim()
            : state.voiceProfile.audience,
        toneRules: Array.isArray(body.toneRules)
          ? body.toneRules.map((r) => r.trim()).filter(Boolean)
          : state.voiceProfile.toneRules,
        samplePosts:
          typeof body.samplePosts === "string"
            ? body.samplePosts
            : state.voiceProfile.samplePosts,
      };
      return state.voiceProfile;
    });
    return NextResponse.json({ voiceProfile: updated });
  } catch {
    return NextResponse.json(
      { error: "Invalid voice profile payload." },
      { status: 400 }
    );
  }
}
