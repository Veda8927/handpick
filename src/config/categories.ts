import {
  Scissors, Paintbrush, Sparkles, Wrench, Dumbbell,
  Camera, GraduationCap, Truck, ChefHat, Home,
  Zap, Car, TreePine, SprayCan, Music, Languages,
  UserRound, Package, ShoppingBag, Heart,
} from "lucide-react";
import type { LucideIcon } from "lucide-react";

export interface ServiceCategory {
  slug: string;
  label: string;
  icon: LucideIcon;
  group: string;
  available: boolean;
  description: string;
  image: string; // gradient bg color for the card
  color: string; // accent color for the category
}

export interface CategoryGroup {
  name: string;
  slug: string;
  icon: LucideIcon;
  color: string;
  image: string;
  available: boolean;
  description: string;
  categories: ServiceCategory[];
}

export const CATEGORY_GROUPS: CategoryGroup[] = [
  {
    name: "Beauty & Grooming",
    slug: "beauty",
    icon: Scissors,
    color: "#E8B4B8",
    image: "from-rose-100 to-pink-50",
    available: true,
    description: "Hair, makeup, nails & more",
    categories: [
      { slug: "hair_stylists", label: "Hair Stylists", icon: Scissors, group: "beauty", available: true, description: "Cuts, color, styling", image: "from-rose-100 to-rose-50", color: "#E8B4B8" },
      { slug: "barbers", label: "Barbers", icon: Scissors, group: "beauty", available: false, description: "Fades, trims, grooming", image: "from-rose-100 to-rose-50", color: "#E8B4B8" },
      { slug: "makeup_artists", label: "Makeup Artists", icon: Paintbrush, group: "beauty", available: false, description: "Events, bridal, editorial", image: "from-pink-100 to-pink-50", color: "#D4A0A7" },
    ],
  },
  {
    name: "Home & Auto",
    slug: "home",
    icon: Home,
    color: "#93C5FD",
    image: "from-blue-100 to-sky-50",
    available: false,
    description: "Cleaning, repairs, detailing",
    categories: [
      { slug: "house_cleaners", label: "House Cleaners", icon: Home, group: "home", available: false, description: "Deep clean, regular clean", image: "from-blue-100 to-blue-50", color: "#93C5FD" },
      { slug: "car_detailers", label: "Car Detailers", icon: Car, group: "home", available: false, description: "Interior, exterior, ceramic", image: "from-sky-100 to-sky-50", color: "#7DD3FC" },
      { slug: "painters", label: "Painters", icon: Paintbrush, group: "home", available: false, description: "Interior, exterior, murals", image: "from-blue-100 to-blue-50", color: "#93C5FD" },
      { slug: "pressure_washers", label: "Pressure Washers", icon: SprayCan, group: "home", available: false, description: "Driveways, decks, siding", image: "from-sky-100 to-sky-50", color: "#7DD3FC" },
      { slug: "landscapers", label: "Landscapers", icon: TreePine, group: "home", available: false, description: "Mowing, design, maintenance", image: "from-emerald-100 to-emerald-50", color: "#6EE7B7" },
    ],
  },
  {
    name: "Food",
    slug: "food",
    icon: ChefHat,
    color: "#FDBA74",
    image: "from-orange-100 to-amber-50",
    available: false,
    description: "Private chefs & bakers",
    categories: [
      { slug: "private_chefs", label: "Private Chefs", icon: ChefHat, group: "food", available: false, description: "Dinner parties, meal prep", image: "from-orange-100 to-orange-50", color: "#FDBA74" },
      { slug: "bakers", label: "Bakers", icon: ChefHat, group: "food", available: false, description: "Cakes, pastries, custom", image: "from-amber-100 to-amber-50", color: "#FCD34D" },
    ],
  },
  {
    name: "Skilled Trades",
    slug: "trades",
    icon: Wrench,
    color: "#A5B4FC",
    image: "from-indigo-100 to-violet-50",
    available: false,
    description: "Electricians, plumbers & more",
    categories: [
      { slug: "electricians", label: "Electricians", icon: Zap, group: "trades", available: false, description: "Wiring, outlets, repairs", image: "from-yellow-100 to-yellow-50", color: "#FDE047" },
      { slug: "plumbers", label: "Plumbers", icon: Wrench, group: "trades", available: false, description: "Leaks, installs, drains", image: "from-indigo-100 to-indigo-50", color: "#A5B4FC" },
      { slug: "handymen", label: "Handymen", icon: Wrench, group: "trades", available: false, description: "Fixes, installs, odd jobs", image: "from-slate-100 to-slate-50", color: "#94A3B8" },
    ],
  },
  {
    name: "Wellness",
    slug: "wellness",
    icon: Heart,
    color: "#86EFAC",
    image: "from-green-100 to-emerald-50",
    available: false,
    description: "Fitness, yoga & massage",
    categories: [
      { slug: "personal_trainers", label: "Personal Trainers", icon: Dumbbell, group: "wellness", available: false, description: "Fitness, strength, cardio", image: "from-green-100 to-green-50", color: "#86EFAC" },
      { slug: "yoga_instructors", label: "Yoga Instructors", icon: Heart, group: "wellness", available: false, description: "Vinyasa, hatha, private", image: "from-teal-100 to-teal-50", color: "#5EEAD4" },
      { slug: "massage_therapists", label: "Massage Therapists", icon: UserRound, group: "wellness", available: false, description: "Deep tissue, Swedish", image: "from-emerald-100 to-emerald-50", color: "#6EE7B7" },
    ],
  },
  {
    name: "Creative",
    slug: "creative",
    icon: Camera,
    color: "#C4B5FD",
    image: "from-violet-100 to-purple-50",
    available: false,
    description: "Photography, video & events",
    categories: [
      { slug: "photographers", label: "Photographers", icon: Camera, group: "creative", available: false, description: "Portraits, events, products", image: "from-violet-100 to-violet-50", color: "#C4B5FD" },
      { slug: "videographers", label: "Videographers", icon: Camera, group: "creative", available: false, description: "Weddings, promos, content", image: "from-purple-100 to-purple-50", color: "#D8B4FE" },
      { slug: "decorators", label: "Decorators", icon: Sparkles, group: "creative", available: false, description: "Events, interiors, staging", image: "from-fuchsia-100 to-fuchsia-50", color: "#F0ABFC" },
    ],
  },
  {
    name: "Education",
    slug: "education",
    icon: GraduationCap,
    color: "#67E8F9",
    image: "from-cyan-100 to-sky-50",
    available: false,
    description: "Tutoring, music & languages",
    categories: [
      { slug: "tutors", label: "Tutors", icon: GraduationCap, group: "education", available: false, description: "Math, science, test prep", image: "from-cyan-100 to-cyan-50", color: "#67E8F9" },
      { slug: "music_teachers", label: "Music Teachers", icon: Music, group: "education", available: false, description: "Piano, guitar, voice", image: "from-sky-100 to-sky-50", color: "#7DD3FC" },
      { slug: "language_instructors", label: "Language Instructors", icon: Languages, group: "education", available: false, description: "Spanish, French, ESL", image: "from-teal-100 to-teal-50", color: "#5EEAD4" },
    ],
  },
  {
    name: "Errands & Transport",
    slug: "errands",
    icon: Truck,
    color: "#FCA5A5",
    image: "from-red-100 to-orange-50",
    available: false,
    description: "Drivers, delivery & shopping",
    categories: [
      { slug: "personal_drivers", label: "Personal Drivers", icon: Truck, group: "errands", available: false, description: "Short trips, airport runs", image: "from-red-100 to-red-50", color: "#FCA5A5" },
      { slug: "pickup_delivery", label: "Pickup & Delivery", icon: Package, group: "errands", available: false, description: "Packages, furniture, moves", image: "from-orange-100 to-orange-50", color: "#FDBA74" },
      { slug: "grocery_runners", label: "Grocery Runners", icon: ShoppingBag, group: "errands", available: false, description: "Shopping, errands, returns", image: "from-amber-100 to-amber-50", color: "#FCD34D" },
    ],
  },
];

export const ALL_CATEGORIES = CATEGORY_GROUPS.flatMap((g) => g.categories);
export const LIVE_CATEGORIES = ALL_CATEGORIES.filter((c) => c.available);
