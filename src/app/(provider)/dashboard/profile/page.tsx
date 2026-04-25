import ProfilePageBody from "./profile-page-body";

export const metadata = { title: "Profile" };

// During setup, this renders the full monolithic form so the stylist
// fills everything in one flow. In live mode, an IA chunk 2 follow-up
// could turn this into a hub with three cards linking to the sub-routes;
// for now it renders everything for parity with today's UX.
export default function ProfilePage() {
  return <ProfilePageBody />;
}
