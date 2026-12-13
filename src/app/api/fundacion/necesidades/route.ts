import { foundationSession, notSignedIn } from "@/lib/auth/server";
import { addNeed, NeedNotFoundError, readNeeds, updateNeed } from "@/lib/campaign/config";
import { storeReadOnlyResponse } from "@/lib/campaign/store-http";
import { PUBLIC_MESSAGES, publicError } from "@/lib/http/public-error";
import { newNeed, parseNeedChange, parseNeedInput, type NeedErrors } from "@/lib/needs/rules";

const invalid = (fields: NeedErrors) =>
  Response.json({ error: "Revisa los campos marcados.", fields }, { status: 400 });

const failed = (error: unknown) => {
  const readOnly = storeReadOnlyResponse(error);
  if (readOnly) return readOnly;
  return Response.json(
    { error: publicError(error, "api/fundacion/necesidades", PUBLIC_MESSAGES.save) },
    { status: 500 },
  );
};

/**
 * La fundación crea una necesidad para la que quiere recibir donaciones.
 * Su identificador sale del nombre y es el memo que llevarán esas donaciones.
 */
export async function POST(request: Request) {
  if (!(await foundationSession())) return notSignedIn();
  try {
    const result = parseNeedInput(await request.json().catch(() => null));
    if (!result.ok) return invalid(result.errors);
    // Los identificadores de las campañas quedan reservados: comparten el memo.
    const need = await addNeed((existing, campaigns) =>
      newNeed(result.input, existing, campaigns.map((campaign) => campaign.id)),
    );
    return Response.json({ ok: true, need }, { status: 201 });
  } catch (error) {
    return failed(error);
  }
}

/**
 * La fundación edita una necesidad o la pone en pausa. El identificador no
 * cambia, para que lo ya recibido siga contando para ella.
 */
export async function PATCH(request: Request) {
  if (!(await foundationSession())) return notSignedIn();
  try {
    const body = (await request.json().catch(() => null)) as Record<string, unknown> | null;
    const id = typeof body?.id === "string" ? body.id.trim().toUpperCase() : "";
    const current = (await readNeeds()).find((need) => need.id === id);
    if (!current) {
      return Response.json({ error: "No existe esa necesidad." }, { status: 404 });
    }
    const result = parseNeedChange(current, body);
    if (!result.ok) return invalid(result.errors);
    // Se aplica sobre la versión más reciente, por si cambió mientras se validaba.
    const need = await updateNeed(id, (latest) => {
      const applied = parseNeedChange(latest, body);
      return applied.ok ? applied.need : latest;
    });
    return Response.json({ ok: true, need });
  } catch (error) {
    if (error instanceof NeedNotFoundError) {
      return Response.json({ error: "No existe esa necesidad." }, { status: 404 });
    }
    return failed(error);
  }
}
