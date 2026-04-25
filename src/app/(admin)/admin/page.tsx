import { redirect } from "next/navigation";

// Admin index redirects to the approvals page
export default function AdminIndexPage() {
  redirect("/admin/approvals");
}
