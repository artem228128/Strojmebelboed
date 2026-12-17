import { currentUser, isStaff } from "@/lib/server/auth";

// Who is signed in, for client components (header, configurator, forms).
export async function GET() {
  const u = await currentUser();
  return Response.json(
    { user: u ? { id: u.id, name: u.name, email: u.email, phone: u.phone, role: u.role, staff: isStaff(u) } : null },
    { headers: { "cache-control": "private, no-store" } },
  );
}
