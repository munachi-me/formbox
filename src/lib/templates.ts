import type { QuestionType, QuestionSettings } from "@/db/schema";

export interface TemplateQuestion {
  type: QuestionType;
  title: string;
  description: string;
  required: boolean;
  options: string[];
  settings: QuestionSettings;
}

export interface FormTemplate {
  id: string;
  name: string;
  category: string;
  description: string;
  icon: string;
  questions: TemplateQuestion[];
}

const q = (
  type: QuestionType,
  title: string,
  opts: Partial<TemplateQuestion> = {}
): TemplateQuestion => ({
  type,
  title,
  description: opts.description ?? "",
  required: opts.required ?? false,
  options: opts.options ?? [],
  settings: opts.settings ?? {},
});

export const TEMPLATES: FormTemplate[] = [
  {
    id: "contact",
    name: "Contact Us",
    category: "Contact",
    description: "A simple way for visitors to reach you.",
    icon: "Mail",
    questions: [
      q("short_text", "Full name", { required: true, settings: { placeholder: "Jane Doe" } }),
      q("email", "Email address", { required: true, settings: { placeholder: "jane@example.com" } }),
      q("phone", "Phone number", { settings: { placeholder: "+1 555 000 1234" } }),
      q("single_choice", "How can we help?", {
        required: true,
        options: ["General question", "Support", "Sales", "Partnership"],
      }),
      q("long_text", "Message", { required: true, settings: { placeholder: "Write your message…" } }),
    ],
  },
  {
    id: "event-registration",
    name: "Event Registration",
    category: "Events",
    description: "Collect attendee details for your next event.",
    icon: "CalendarDays",
    questions: [
      q("short_text", "Full name", { required: true }),
      q("email", "Email address", { required: true }),
      q("phone", "Phone number", { required: true }),
      q("single_choice", "Ticket type", {
        required: true,
        options: ["General admission", "VIP", "Student", "Group (4+)"],
      }),
      q("number", "Number of attendees", { required: true, settings: { placeholder: "1" } }),
      q("long_text", "Dietary requirements or accessibility needs", {}),
    ],
  },
  {
    id: "customer-feedback",
    name: "Customer Feedback",
    category: "Feedback",
    description: "Learn what customers think about your product or service.",
    icon: "MessageSquare",
    questions: [
      q("rating", "How would you rate your overall experience?", { required: true, settings: { maxRating: 5 } }),
      q("linear_scale", "How likely are you to recommend us?", {
        required: true,
        settings: { scaleMin: 1, scaleMax: 10, minLabel: "Not likely", maxLabel: "Very likely" },
      }),
      q("multiple_choice", "What did you like most?", {
        options: ["Quality", "Value for money", "Customer service", "Speed", "Ease of use"],
      }),
      q("long_text", "What could we improve?", {}),
      q("yes_no", "Would you like us to follow up?", {}),
    ],
  },
  {
    id: "job-application",
    name: "Job Application",
    category: "Hiring",
    description: "Screen candidates with structured application questions.",
    icon: "Briefcase",
    questions: [
      q("short_text", "Full name", { required: true }),
      q("email", "Email address", { required: true }),
      q("phone", "Phone number", { required: true }),
      q("short_text", "Current job title", { required: true }),
      q("number", "Years of experience", { required: true, settings: { placeholder: "3" } }),
      q("single_choice", "Availability", {
        required: true,
        options: ["Immediately", "2 weeks notice", "1 month notice", "Flexible"],
      }),
      q("long_text", "Why do you want to work with us?", { required: true }),
      q("long_text", "Link to portfolio or CV (paste URL)", {}),
    ],
  },
  {
    id: "course-registration",
    name: "Course Registration",
    category: "Education",
    description: "Enroll students in your course or workshop.",
    icon: "GraduationCap",
    questions: [
      q("short_text", "Full name", { required: true }),
      q("email", "Email address", { required: true }),
      q("single_choice", "Preferred schedule", {
        required: true,
        options: ["Weekday mornings", "Weekday evenings", "Weekends", "Online / self-paced"],
      }),
      q("single_choice", "Experience level", {
        required: true,
        options: ["Beginner", "Intermediate", "Advanced"],
      }),
      q("long_text", "What do you hope to achieve?", {}),
    ],
  },
  {
    id: "survey",
    name: "General Survey",
    category: "Surveys",
    description: "A versatile survey template for research and opinions.",
    icon: "ClipboardList",
    questions: [
      q("short_text", "Your name (optional)", {}),
      q("single_choice", "Age group", {
        required: true,
        options: ["Under 18", "18–24", "25–34", "35–44", "45–54", "55+"],
      }),
      q("multiple_choice", "Which topics interest you?", {
        options: ["Technology", "Business", "Health", "Education", "Entertainment", "Sports"],
      }),
      q("linear_scale", "How satisfied are you overall?", {
        required: true,
        settings: { scaleMin: 1, scaleMax: 5, minLabel: "Very dissatisfied", maxLabel: "Very satisfied" },
      }),
      q("long_text", "Any additional comments?", {}),
    ],
  },
  {
    id: "event-feedback",
    name: "Event Feedback",
    category: "Feedback",
    description: "Gather post-event feedback to make the next one better.",
    icon: "Star",
    questions: [
      q("rating", "How would you rate the event?", { required: true, settings: { maxRating: 5 } }),
      q("single_choice", "How did you hear about the event?", {
        options: ["Social media", "Friend / colleague", "Email", "Website", "Other"],
      }),
      q("multiple_choice", "What did you enjoy most?", {
        options: ["Speakers", "Networking", "Content", "Venue", "Food & drinks"],
      }),
      q("yes_no", "Would you attend a similar event again?", { required: true }),
      q("long_text", "Suggestions for next time", {}),
    ],
  },
  {
    id: "product-review",
    name: "Product Review",
    category: "Feedback",
    description: "Collect detailed product reviews from buyers.",
    icon: "ShoppingBag",
    questions: [
      q("short_text", "Product name", { required: true }),
      q("rating", "Overall rating", { required: true, settings: { maxRating: 5 } }),
      q("single_choice", "Would you recommend this product?", {
        required: true,
        options: ["Yes", "No", "Maybe"],
      }),
      q("multiple_choice", "What stood out?", {
        options: ["Quality", "Design", "Price", "Performance", "Packaging"],
      }),
      q("long_text", "Your review", { required: true }),
    ],
  },
];

export function getTemplate(id: string): FormTemplate | undefined {
  return TEMPLATES.find((t) => t.id === id);
}
