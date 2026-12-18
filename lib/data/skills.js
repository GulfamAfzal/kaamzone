// One shared list of worker skills and job categories (RP-04, BE-10).

export const JOB_CATEGORIES = [
  'Construction', 'Electrical', 'Plumbing', 'Cleaning',
  'Driving', 'Cooking', 'Gardening', 'Moving', 'Other',
];

// Each worker skill maps to the job category it can do.
export const SKILL_TO_CATEGORY = {
  Electrician: 'Electrical',
  'AC Technician': 'Electrical',
  Plumber: 'Plumbing',
  Mason: 'Construction',
  Carpenter: 'Construction',
  Painter: 'Construction',
  Welder: 'Construction',
  'General Labor': 'Construction',
  'Domestic Helper': 'Cleaning',
  Driver: 'Driving',
  Cook: 'Cooking',
  Gardener: 'Gardening',
  'Security Guard': 'Other',
};

export const SKILLS = Object.keys(SKILL_TO_CATEGORY);

// Categories a worker should see. "Other" and "Moving" are open to everyone.
export function categoriesForSkills(skills = []) {
  const set = new Set(['Other', 'Moving']);
  for (const skill of skills) if (SKILL_TO_CATEGORY[skill]) set.add(SKILL_TO_CATEGORY[skill]);
  return [...set];
}
