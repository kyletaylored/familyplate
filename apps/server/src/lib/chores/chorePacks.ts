export interface ChorePackItem {
  name: string;
  icon: string;
  pointsValue: number;
}

export interface ChorePack {
  id: string;
  label: string;
  chores: ChorePackItem[];
}

// A starting-point catalog for the "Add from template" picker — selecting an
// item just creates a normal chore row via the existing POST /api/chores,
// editable/deletable like any other chore afterward. No dedicated schema;
// this is the same pattern as the bundled ingredient catalog/example recipes.
export const CHORE_PACKS: ChorePack[] = [
  {
    id: "daily-basics",
    label: "Daily Basics",
    chores: [
      { name: "Make bed", icon: "🛏️", pointsValue: 5 },
      { name: "Brush teeth", icon: "🪥", pointsValue: 5 },
      { name: "Get dressed", icon: "👕", pointsValue: 5 },
      { name: "Put away toys", icon: "🧸", pointsValue: 5 },
    ],
  },
  {
    id: "kitchen-helper",
    label: "Kitchen Helper",
    chores: [
      { name: "Set the table", icon: "🍽️", pointsValue: 5 },
      { name: "Clear the table", icon: "🧹", pointsValue: 5 },
      { name: "Load the dishwasher", icon: "🍴", pointsValue: 10 },
      { name: "Wipe the counters", icon: "🧽", pointsValue: 5 },
    ],
  },
  {
    id: "bedroom-laundry",
    label: "Bedroom & Laundry",
    chores: [
      { name: "Put away laundry", icon: "🧺", pointsValue: 10 },
      { name: "Vacuum bedroom", icon: "🧹", pointsValue: 10 },
      { name: "Change bedsheets", icon: "🛌", pointsValue: 15 },
    ],
  },
  {
    id: "pet-care",
    label: "Pet Care",
    chores: [
      { name: "Feed the pet", icon: "🐾", pointsValue: 5 },
      { name: "Walk the dog", icon: "🐕", pointsValue: 15 },
      { name: "Clean litter box", icon: "🐱", pointsValue: 10 },
    ],
  },
  {
    id: "outdoor",
    label: "Outdoor",
    chores: [
      { name: "Mow the lawn", icon: "🌱", pointsValue: 20 },
      { name: "Water the plants", icon: "🪴", pointsValue: 5 },
      { name: "Take out the trash", icon: "🗑️", pointsValue: 5 },
      { name: "Rake leaves", icon: "🍂", pointsValue: 15 },
    ],
  },
  {
    id: "school-routine",
    label: "School Routine",
    chores: [
      { name: "Pack backpack", icon: "🎒", pointsValue: 5 },
      { name: "Read for 20 minutes", icon: "📚", pointsValue: 10 },
      { name: "Homework check", icon: "📝", pointsValue: 10 },
    ],
  },
];
