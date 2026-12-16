import { NextResponse } from "next/server";
export { parsePagination, buildPagination } from "./pagination.js";

/**
 * Standard API success envelope.
 */
export function ok(data, { status = 200, pagination = undefined, headers = undefined } = {}) {
  const body = {
    ok: true,
    data,
    error: null,
  };
  if (pagination) {
    body.pagination = pagination;
  }
  return NextResponse.json(body, { status, headers });
}

/**
 * Standard API error envelope.
 */
export function fail(code, message, { status = 400, details = undefined, headers = undefined } = {}) {
  return NextResponse.json(
    {
      ok: false,
      data: null,
      error: {
        code,
        message,
        ...(details !== undefined ? { details } : {}),
      },
    },
    { status, headers }
  );
}
