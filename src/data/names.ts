export const firstNamesBoys = [
  "Aarav", "Vivaan", "Aditya", "Vihaan", "Arjun", "Sai", "Reyansh", "Krishna",
  "Ishaan", "Rohan", "Kabir", "Aryan", "Dhruv", "Yash", "Rudra", "Shaurya",
  "Ayaan", "Kartik", "Om", "Devansh", "Parth", "Naman", "Advait", "Harsh",
];
export const firstNamesGirls = [
  "Ananya", "Diya", "Ira", "Myra", "Saanvi", "Aadhya", "Kiara", "Anika",
  "Navya", "Riya", "Siya", "Pari", "Avni", "Zara", "Ishita", "Tanvi",
  "Vanya", "Prisha", "Meera", "Kavya", "Sara", "Aditi", "Nitya", "Aarohi",
];
export const surnames = [
  "Sharma", "Verma", "Gupta", "Kumar", "Singh", "Reddy", "Iyer", "Nair",
  "Patel", "Mehta", "Joshi", "Rao", "Chatterjee", "Das", "Banerjee", "Kapoor",
  "Malhotra", "Chauhan", "Bhatt", "Menon", "Pillai", "Agarwal", "Bose", "Desai",
];
export const teacherSubjects = [
  "Mathematics", "Science", "English", "Social Studies", "Hindi", "Computer Science",
  "Physics", "Chemistry", "Biology", "Physical Education", "Art & Craft", "Sanskrit",
];
export const cities = [
  { city: "Bengaluru", state: "Karnataka" },
  { city: "Pune", state: "Maharashtra" },
  { city: "Chennai", state: "Tamil Nadu" },
  { city: "Hyderabad", state: "Telangana" },
  { city: "Jaipur", state: "Rajasthan" },
  { city: "Lucknow", state: "Uttar Pradesh" },
  { city: "Ahmedabad", state: "Gujarat" },
  { city: "Kolkata", state: "West Bengal" },
];

let seed = 42;
export function rand() {
  seed = (seed * 16807) % 2147483647;
  return (seed - 1) / 2147483646;
}
export function pick<T>(arr: T[]): T {
  return arr[Math.floor(rand() * arr.length)];
}
export function randInt(min: number, max: number) {
  return Math.floor(rand() * (max - min + 1)) + min;
}
export function fullName(gender: "Male" | "Female") {
  const first = gender === "Male" ? pick(firstNamesBoys) : pick(firstNamesGirls);
  return `${first} ${pick(surnames)}`;
}
export function phone() {
  return `9${randInt(100000000, 999999999)}`;
}
export function pincode() {
  return `${randInt(100000, 699999)}`;
}
