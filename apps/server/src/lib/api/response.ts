import { NextResponse } from "next/server";

export function ok<T>(data: T, status = 200): NextResponse {
  return NextResponse.json({ data, error: null }, { status });
}

export function err(code: string, message: string, status: number): NextResponse {
  return NextResponse.json({ data: null, error: { code, message } }, { status });
}

export function paginated<T>(
  items: T[],
  total: number,
  page: number,
  limit: number,
): NextResponse {
  return ok({ items, total, page, limit });
}
