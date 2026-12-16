import { ok, fail } from "@/lib/apiResponse";
import { getActiveProfile } from "@/lib/auth/guards";
import { prisma } from "@/lib/prisma";
import {
  MAX_SETTINGS_PAYLOAD_BYTES,
  WORKSPACE_SETTINGS_SCHEMA_VERSION,
  migrateWorkspaceSettings,
  validateWorkspaceSettingsPayload,
} from "@/features/settings/schema";

const NO_STORE_HEADERS = {
  "Cache-Control": "private, no-store, max-age=0",
};

export async function GET() {
  try {
    const { user, profile } = await getActiveProfile();
    if (!user) {
      return fail("UNAUTHORIZED", "Authentication required.", {
        status: 401,
        headers: NO_STORE_HEADERS,
      });
    }
    if (profile?.status === "SUSPENDED") {
      return fail("FORBIDDEN", "Account suspended.", {
        status: 403,
        headers: NO_STORE_HEADERS,
      });
    }

    const record = await prisma.workspaceSettings.findUnique({
      where: { userId: user.id },
    });

    if (!record) {
      return ok(
        {
          exists: false,
          settings: null,
          schemaVersion: WORKSPACE_SETTINGS_SCHEMA_VERSION,
          revision: 0,
          createdAt: null,
          updatedAt: null,
        },
        { status: 200, headers: NO_STORE_HEADERS },
      );
    }

    const migrated = migrateWorkspaceSettings(record.settingsJson);
    return ok(
      {
        exists: true,
        id: record.id,
        settings: migrated,
        schemaVersion: record.schemaVersion,
        revision: record.revision,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      },
      { status: 200, headers: NO_STORE_HEADERS },
    );
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to load workspace settings.", {
      status: 500,
      details: err?.message,
      headers: NO_STORE_HEADERS,
    });
  }
}

export async function PUT(request) {
  try {
    const { user, profile } = await getActiveProfile();
    if (!user) {
      return fail("UNAUTHORIZED", "Authentication required.", {
        status: 401,
        headers: NO_STORE_HEADERS,
      });
    }
    if (profile?.status === "SUSPENDED") {
      return fail("FORBIDDEN", "Account suspended.", {
        status: 403,
        headers: NO_STORE_HEADERS,
      });
    }

    const contentLength = Number(request.headers.get("content-length") || 0);
    if (contentLength > MAX_SETTINGS_PAYLOAD_BYTES) {
      return fail("PAYLOAD_TOO_LARGE", "Settings payload exceeds maximum allowed size.", {
        status: 400,
        headers: NO_STORE_HEADERS,
      });
    }

    let rawText = "";
    try {
      rawText = await request.text();
    } catch {
      return fail("INVALID_BODY", "Could not read request body.", {
        status: 400,
        headers: NO_STORE_HEADERS,
      });
    }

    if (rawText.length > MAX_SETTINGS_PAYLOAD_BYTES) {
      return fail("PAYLOAD_TOO_LARGE", "Settings payload exceeds maximum allowed size.", {
        status: 400,
        headers: NO_STORE_HEADERS,
      });
    }

    let body;
    try {
      body = JSON.parse(rawText);
    } catch {
      return fail("INVALID_JSON", "Request body must be valid JSON.", {
        status: 400,
        headers: NO_STORE_HEADERS,
      });
    }

    if (!body || typeof body !== "object" || Array.isArray(body)) {
      return fail("INVALID_BODY", "Request body must be a JSON object.", {
        status: 400,
        headers: NO_STORE_HEADERS,
      });
    }

    const validation = validateWorkspaceSettingsPayload(body.settings, { strict: true });
    if (!validation.valid || !validation.value) {
      return fail("VALIDATION_ERROR", validation.errors[0] || "Invalid workspace settings.", {
        status: 400,
        details: { errors: validation.errors },
        headers: NO_STORE_HEADERS,
      });
    }

    const expectedRevision =
      body.expectedRevision === undefined || body.expectedRevision === null
        ? null
        : Number(body.expectedRevision);
    if (expectedRevision !== null && (!Number.isInteger(expectedRevision) || expectedRevision < 0)) {
      return fail("VALIDATION_ERROR", "expectedRevision must be a non-negative integer.", {
        status: 400,
        headers: NO_STORE_HEADERS,
      });
    }
    const forceOverwrite = Boolean(body.forceOverwrite);

    const outcome = await prisma.$transaction(async (tx) => {
      const existing = await tx.workspaceSettings.findUnique({
        where: { userId: user.id },
      });

      if (!existing) {
        if (!forceOverwrite && expectedRevision !== null && expectedRevision > 0) {
          return {
            conflict: true,
            latest: null,
          };
        }
        const created = await tx.workspaceSettings.create({
          data: {
            userId: user.id,
            settingsJson: validation.value,
            schemaVersion: WORKSPACE_SETTINGS_SCHEMA_VERSION,
            revision: 1,
          },
        });
        return { created: true, record: created };
      }

      if (!forceOverwrite && expectedRevision !== null && expectedRevision !== existing.revision) {
        return {
          conflict: true,
          latest: {
            settings: migrateWorkspaceSettings(existing.settingsJson),
            schemaVersion: existing.schemaVersion,
            revision: existing.revision,
            updatedAt: existing.updatedAt,
          },
        };
      }

      const updatedCount = await tx.workspaceSettings.updateMany({
        where: forceOverwrite
          ? { id: existing.id }
          : { id: existing.id, revision: existing.revision },
        data: {
          settingsJson: validation.value,
          schemaVersion: WORKSPACE_SETTINGS_SCHEMA_VERSION,
          revision: existing.revision + 1,
        },
      });

      if (updatedCount.count === 0) {
        const latest = await tx.workspaceSettings.findUnique({
          where: { userId: user.id },
        });
        return {
          conflict: true,
          latest: latest
            ? {
                settings: migrateWorkspaceSettings(latest.settingsJson),
                schemaVersion: latest.schemaVersion,
                revision: latest.revision,
                updatedAt: latest.updatedAt,
              }
            : null,
        };
      }

      const updated = await tx.workspaceSettings.findUnique({
        where: { id: existing.id },
      });
      return { created: false, record: updated };
    });

    if (outcome.conflict) {
      return fail("REVISION_CONFLICT", "Your saved settings have changed on another device.", {
        status: 409,
        details: { latest: outcome.latest },
        headers: NO_STORE_HEADERS,
      });
    }

    const record = outcome.record;
    return ok(
      {
        exists: true,
        id: record.id,
        settings: migrateWorkspaceSettings(record.settingsJson),
        schemaVersion: record.schemaVersion,
        revision: record.revision,
        createdAt: record.createdAt,
        updatedAt: record.updatedAt,
      },
      {
        status: outcome.created ? 201 : 200,
        headers: NO_STORE_HEADERS,
      },
    );
  } catch (err) {
    return fail("INTERNAL_ERROR", "Failed to save workspace settings.", {
      status: 500,
      details: err?.message,
      headers: NO_STORE_HEADERS,
    });
  }
}
