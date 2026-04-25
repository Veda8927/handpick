import { describe, it, expect } from "vitest";
import { readFileSync } from "fs";
import { resolve } from "path";

const src = readFileSync(resolve(__dirname, "middleware.ts"), "utf-8");

/**
 * These tests enforce that the middleware continues to protect the right routes
 * and never regresses role-based authorization.
 */

describe("Protected routes", () => {
  it("protects /account", () => {
    expect(src).toMatch(/PROTECTED_ROUTES\s*=\s*\[[^\]]*"\/account"/);
  });

  it("protects /dashboard", () => {
    expect(src).toMatch(/PROTECTED_ROUTES\s*=\s*\[[^\]]*"\/dashboard"/);
  });

  it("protects /admin", () => {
    expect(src).toMatch(/PROTECTED_ROUTES\s*=\s*\[[^\]]*"\/admin"/);
  });

  it("protects /book", () => {
    expect(src).toMatch(/PROTECTED_ROUTES\s*=\s*\[[^\]]*"\/book"/);
  });

  it("redirects unauthenticated users to /login with next param", () => {
    expect(src).toContain('loginUrl.pathname = "/login"');
    expect(src).toContain('loginUrl.searchParams.set("next", pathname)');
  });
});

describe("Auth-only route redirects", () => {
  it("redirects authenticated users away from /login", () => {
    expect(src).toMatch(/AUTH_ROUTES\s*=\s*\[[^\]]*"\/login"/);
  });

  it("redirects authenticated users away from /signup", () => {
    expect(src).toMatch(/AUTH_ROUTES\s*=\s*\[[^\]]*"\/signup"/);
  });
});

describe("RBAC - role-based access control", () => {
  it("only providers can access /dashboard", () => {
    expect(src).toMatch(/pathname\.startsWith\("\/dashboard"\)[\s\S]*role\s*!==\s*"provider"/);
  });

  it("only admins can access /admin", () => {
    expect(src).toMatch(/pathname\.startsWith\("\/admin"\)[\s\S]*role\s*!==\s*"admin"/);
  });

  it("role check queries the users table", () => {
    expect(src).toContain('.from("users")');
    expect(src).toContain('.select("role")');
  });

  it("non-matching roles redirect to home", () => {
    // Both dashboard and admin reject → redirect to /
    const matches = src.match(/NextResponse\.redirect\(new URL\("\/"/g);
    expect(matches?.length ?? 0).toBeGreaterThanOrEqual(2);
  });
});

describe("Cookie handling", () => {
  it("uses createServerClient from @supabase/ssr", () => {
    expect(src).toContain('from "@supabase/ssr"');
    expect(src).toContain("createServerClient");
  });

  it("sets cookies on both request and response", () => {
    // Cookie setAll forwards to both req and res so SSR stays in sync
    expect(src).toContain("request.cookies.set");
    expect(src).toContain("supabaseResponse.cookies.set");
  });
});
