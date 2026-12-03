/**
 * Punch Mobile USA — site content.
 *
 * EVERYTHING IN THIS FILE IS SAMPLE DATA FOR THE PREVIEW BUILD.
 * Plan prices, data amounts, phone prices and add-ons are placeholders.
 * Replace them with the real catalogue (or load them from the BSS / Telgoo5
 * plan API) before launch. Every page reads from here, so one edit updates
 * the whole site.
 */

export type PlanId = "jab" | "hook" | "uppercut" | "knockout";

export type Plan = {
  id: PlanId;
  /** Ticket number printed on the plan card. */
  no: string;
  name: string;
  tagline: string;
  /** Monthly price for one line, in whole dollars. */
  price: number;
  /** Display string for high-speed data. */
  data: string;
  /** High-speed data in GB, null = unlimited. */
  dataGb: number | null;
  hotspot: string;
  /** 1–4: how many holes are punched on the ticket. */
  punch: 1 | 2 | 3 | 4;
  features: string[];
  /** The plan we steer people toward. */
  featured?: boolean;
};

export const PLANS: Plan[] = [
  {
    id: "jab",
    no: "01",
    name: "Jab",
    tagline: "Light use, lowest bill.",
    price: 15,
    data: "5 GB",
    dataGb: 5,
    hotspot: "Uses plan data",
    punch: 1,
    features: ["Unlimited talk & text", "Wi-Fi calling", "5G access"],
  },
  {
    id: "hook",
    no: "02",
    name: "Hook",
    tagline: "The everyday plan.",
    price: 25,
    data: "15 GB",
    dataGb: 15,
    hotspot: "5 GB hotspot",
    punch: 2,
    features: ["Unlimited talk & text", "Wi-Fi calling", "5G access", "Visual voicemail"],
    featured: true,
  },
  {
    id: "uppercut",
    no: "03",
    name: "Uppercut",
    tagline: "Streaming without the math.",
    price: 35,
    data: "40 GB",
    dataGb: 40,
    hotspot: "15 GB hotspot",
    punch: 3,
    features: [
      "Unlimited talk & text",
      "Wi-Fi calling",
      "5G access",
      "Visual voicemail",
      "International texting",
    ],
  },
  {
    id: "knockout",
    no: "04",
    name: "Knockout",
    tagline: "Unlimited, top priority.",
    price: 50,
    data: "Unlimited",
    dataGb: null,
    hotspot: "30 GB hotspot",
    punch: 4,
    features: [
      "Unlimited talk & text",
      "Wi-Fi calling",
      "Premium 5G data",
      "Visual voicemail",
      "International texting",
      "Calling to Mexico & Canada",
    ],
  },
];

export const planById = (id: string | null | undefined): Plan | undefined =>
  PLANS.find((p) => p.id === id);

/** Multi-line pricing: from `minLines` lines, every line is `discountPerLine` cheaper. */
export const MULTI_LINE = { minLines: 3, discountPerLine: 5, maxLines: 5 } as const;

export function linePrice(plan: Plan, lineCount: number): number {
  return lineCount >= MULTI_LINE.minLines
    ? Math.max(plan.price - MULTI_LINE.discountPerLine, 0)
    : plan.price;
}

/** Things every plan includes — rendered as a spec sheet. */
export const INCLUDED: { label: string; detail: string }[] = [
  { label: "Talk & text", detail: "Unlimited nationwide, on every plan." },
  { label: "Network", detail: "5G where available, 4G LTE everywhere else." },
  { label: "Contract", detail: "None. Month to month, cancel any time." },
  { label: "Your number", detail: "Keep it. We handle the transfer." },
  { label: "SIM", detail: "eSIM in minutes, or a physical SIM by mail." },
  { label: "Wi-Fi calling", detail: "Calls and texts over Wi-Fi when signal is weak." },
];

export type AddOn = { id: string; name: string; detail: string; price: number };

export const ADD_ONS: AddOn[] = [
  { id: "data-2", name: "2 GB data top-up", detail: "Adds 2 GB high-speed data until renewal.", price: 10 },
  { id: "data-5", name: "5 GB data top-up", detail: "Adds 5 GB high-speed data until renewal.", price: 20 },
  { id: "hotspot-10", name: "10 GB hotspot boost", detail: "Extra hotspot allowance until renewal.", price: 10 },
  { id: "intl-call", name: "International calling", detail: "Pay-as-you-go credit for calls abroad.", price: 10 },
];

export type Phone = {
  id: string;
  brand: "Apple" | "Samsung" | "Google" | "Motorola";
  model: string;
  /** Price in whole dollars. */
  price: number;
  storage: string[];
  colors: { name: string; hex: string }[];
  screen: string;
  esim: boolean;
  fiveG: boolean;
  note?: string;
};

export const PHONES: Phone[] = [
  {
    id: "iphone-16",
    brand: "Apple",
    model: "iPhone 16",
    price: 729,
    storage: ["128 GB", "256 GB"],
    colors: [
      { name: "Black", hex: "#2b2b2d" },
      { name: "White", hex: "#ece9e2" },
      { name: "Teal", hex: "#9cc3bf" },
      { name: "Ultramarine", hex: "#5d6fd6" },
    ],
    screen: '6.1"',
    esim: true,
    fiveG: true,
  },
  {
    id: "iphone-16e",
    brand: "Apple",
    model: "iPhone 16e",
    price: 599,
    storage: ["128 GB", "256 GB"],
    colors: [
      { name: "Black", hex: "#2b2b2d" },
      { name: "White", hex: "#ece9e2" },
    ],
    screen: '6.1"',
    esim: true,
    fiveG: true,
  },
  {
    id: "galaxy-s25",
    brand: "Samsung",
    model: "Galaxy S25",
    price: 799,
    storage: ["128 GB", "256 GB"],
    colors: [
      { name: "Navy", hex: "#2c3550" },
      { name: "Icyblue", hex: "#bcd3e6" },
      { name: "Mint", hex: "#c5dccb" },
    ],
    screen: '6.2"',
    esim: true,
    fiveG: true,
  },
  {
    id: "pixel-9a",
    brand: "Google",
    model: "Pixel 9a",
    price: 499,
    storage: ["128 GB", "256 GB"],
    colors: [
      { name: "Obsidian", hex: "#2a2c2e" },
      { name: "Porcelain", hex: "#ebe6dc" },
      { name: "Iris", hex: "#a6a7d8" },
    ],
    screen: '6.3"',
    esim: true,
    fiveG: true,
  },
  {
    id: "galaxy-a16",
    brand: "Samsung",
    model: "Galaxy A16 5G",
    price: 199,
    storage: ["128 GB"],
    colors: [
      { name: "Blue Black", hex: "#23262d" },
      { name: "Light Gray", hex: "#cfd0cf" },
    ],
    screen: '6.7"',
    esim: false,
    fiveG: true,
  },
  {
    id: "moto-g-5g",
    brand: "Motorola",
    model: "moto g 5G (2025)",
    price: 199,
    storage: ["128 GB"],
    colors: [
      { name: "Forest Gray", hex: "#3d4440" },
      { name: "Sagebrush", hex: "#a9b39c" },
    ],
    screen: '6.7"',
    esim: true,
    fiveG: true,
  },
];

export const phoneById = (id: string | null | undefined): Phone | undefined =>
  PHONES.find((p) => p.id === id);

export type Faq = { q: string; a: string; topic: "Plans" | "Switching" | "Phones" | "Account" | "Programs" };

export const FAQS: Faq[] = [
  {
    topic: "Plans",
    q: "Is there a contract or a credit check?",
    a: "No. Every Punch plan is prepaid and month to month. You pay for the month ahead, and you can change or cancel your plan whenever you like.",
  },
  {
    topic: "Plans",
    q: "What happens when I use all my high-speed data?",
    a: "You stay connected. Data slows down until your plan renews, and talk and text stay unlimited. You can add a data top-up from your account or the Refill page at any time.",
  },
  {
    topic: "Plans",
    q: "How does the multi-line discount work?",
    a: "Put three or more lines on one account and every line is $5 a month cheaper. Lines can be on different plans.",
  },
  {
    topic: "Switching",
    q: "Can I keep my phone number?",
    a: "Yes. Choose “Transfer my number” at checkout or activation, and enter the account number and transfer PIN from your current carrier. Don’t cancel your old service first — the transfer does that for you.",
  },
  {
    topic: "Switching",
    q: "Will my phone work on Punch?",
    a: "Most unlocked phones from the last few years will. Dial *#06# to see your IMEI, then enter it on the Bring Your Phone page. The check tells you about 5G, VoLTE and eSIM support.",
  },
  {
    topic: "Switching",
    q: "eSIM or physical SIM — which should I pick?",
    a: "If your phone supports eSIM, it is the fastest way to start: you can be online in minutes without waiting for mail. Otherwise we ship a physical SIM kit, which works in any compatible phone.",
  },
  {
    topic: "Phones",
    q: "Are the phones you sell unlocked?",
    a: "Phones bought from Punch are set up for our network. Unlock eligibility follows the device unlocking policy published with our terms.",
  },
  {
    topic: "Account",
    q: "How do I pay my bill or refill?",
    a: "Use the Refill page with just your Punch number — no sign-in needed — or sign in to your account to turn on auto-refill.",
  },
  {
    topic: "Account",
    q: "How do I activate a SIM I already have?",
    a: "Go to Activate, enter the 19–20 digit SIM number (ICCID) printed on the card, pick a plan, and choose a new number or transfer your existing one.",
  },
  {
    topic: "Programs",
    q: "What is Lifeline?",
    a: "Lifeline is a federal program that lowers the monthly cost of phone or internet service for eligible households. One Lifeline benefit is allowed per household. See the Lifeline page to check if you may qualify.",
  },
  {
    topic: "Programs",
    q: "How do I become a Punch agent?",
    a: "Apply on the Agents page. Agents get an Agent ID and a personal link; every order placed through that link or with that ID is credited to them in the agent portal.",
  },
];

/** Federal Lifeline program facts (FCC / USAC). Keep in sync with lifelinesupport.org. */
export const LIFELINE = {
  benefit: "$9.25",
  tribalBenefit: "$34.25",
  incomeRule: "Household income at or below 135% of the Federal Poverty Guidelines",
  programs: [
    "Supplemental Nutrition Assistance Program (SNAP)",
    "Medicaid",
    "Supplemental Security Income (SSI)",
    "Federal Public Housing Assistance",
    "Veterans Pension or Survivors Benefit",
  ],
  tribalPrograms: [
    "Bureau of Indian Affairs General Assistance",
    "Tribally Administered TANF",
    "Food Distribution Program on Indian Reservations",
    "Tribal Head Start (income-qualifying only)",
  ],
};
