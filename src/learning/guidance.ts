/**
 * Model Rationale and Educational Guidance Content.
 *
 * SPECIFICATION RULE N17:
 * "The model rationale and rubric guidance contain NO expectation about complaint
 * categories the simulation does not model (damaged items, wrong items).
 * The simulation models only lateness-related complaints and capacity overflow."
 */

export interface ModelRationale {
  title: string;
  problemStatement: string;
  keyDrivers: string[];
  recommendedStrategy: string;
  educationalTakeaway: string;
}

export const MODEL_RATIONALE: ModelRationale = {
  title: "GreenBasket Turnaround: Baseline Diagnosis and Strategic Justification",
  problemStatement:
    "Over the latest month, GreenBasket Market grew sales by 12.0% (to 112,000 CU) but net profit declined by 8.0% (to 11,040 CU), reducing operating margin from 12.0% to 9.86%. This profitless growth squeeze is driven by two distinct cost spikes rather than declining sales.",
  keyDrivers: [
    "Purchasing Cost Inflation: Supplier unit cost rose from 13.50 to 14.00 CU, increasing COGS by 2.00 percentage points of revenue (EP1).",
    "Delivery Capacity Bottleneck: Order growth expanded home delivery volume to 1,792 orders against an internal driver fleet capacity of 1,600 orders. The resulting 192 overflow deliveries required expensive outsourced couriers at 12.50 CU per delivery, driving delivery costs from 6.5% to 7.86% of revenue (+1.36 pp) and reducing on-time delivery to 89.29% (EP2).",
    "Competitive Price Disparity: A discount competitor opened three stores with staple items priced ~12% lower (index 0.88), creating pressure on staple grocery sales mix (EP4, EP5).",
  ],
  recommendedStrategy:
    "Adopt a balanced turnaround approach: (1) Hire 1 additional delivery driver (5 drivers total) to expand internal fleet capacity to 2,000 deliveries, eliminating 192 overflow deliveries, cutting spot courier surcharges, and restoring on-time delivery to 100%; (2) Modestly adjust price to 25.50 CU (+2%) to rebuild gross margin while managing price elasticity (-1.2); (3) Maintain disciplined marketing spend (3,500 CU) to preserve operating cash.",
  educationalTakeaway:
    "Symptoms (falling profit, rising delivery complaints) must be separated from root causes (supplier cost increases, delivery fleet capacity shortfall). Solving operational bottlenecks directly addresses service failures and eliminates emergency surcharges.",
};

export interface DiagnosticQuestion {
  id: string;
  category: "diagnosis" | "evidence" | "strategy" | "reflection";
  prompt: string;
  hints: string[];
}

export const DIAGNOSTIC_PROMPTS: readonly DiagnosticQuestion[] = [
  {
    id: "diag-1",
    category: "diagnosis",
    prompt: "Which two cost categories experienced the largest increase as a percentage of revenue?",
    hints: [
      "Consult Evidence Pack 1 (Cost Trend).",
      "Look at the shift in percentage points (pp) between previous and current month.",
    ],
  },
  {
    id: "diag-2",
    category: "evidence",
    prompt: "Why did delivery costs increase from 6,500 CU to 8,800 CU when sales only rose 12%?",
    hints: [
      "Check Evidence Pack 2 (Delivery Logs).",
      "Compare actual deliveries with driver capacity (400 per driver) and calculate overflow spot courier costs.",
    ],
  },
  {
    id: "diag-3",
    category: "strategy",
    prompt: "What is the financial trade-off of hiring a 5th delivery driver versus continuing to use outsourced overflow couriers?",
    hints: [
      "1 driver costs 1,600 CU fixed fleet + 1,400 CU labour = 3,000 CU.",
      "192 overflow deliveries currently cost 192 x 12.50 = 2,400 CU, but 1 driver provides 400 capacity.",
      "Consider the impact of 100% on-time delivery on customer satisfaction (CSAT) and churn.",
    ],
  },
  {
    id: "diag-4",
    category: "reflection",
    prompt: "If the discount competitor launches a price promotion on staple goods, how should GreenBasket respond?",
    hints: [
      "Review Evidence Pack 5 (Sales Mix and Elasticity). Staples represent 50% of revenue.",
      "A direct price war may compress margins drastically, whereas emphasizing delivery reliability and quality protects customer retention.",
    ],
  },
];
