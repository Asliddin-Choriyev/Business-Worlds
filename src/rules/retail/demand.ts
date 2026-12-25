/**
 * Customer demand and market mechanics.
 *
 * Models:
 * - Price elasticity of demand (nominal -1.2, per EP5 / scenario)
 * - Competitor staple pricing and drift (Rule R-C2, competitor index 0.88)
 * - Marketing response curve with diminishing returns
 * - Customer satisfaction (CSAT) retention feedback
 */

import { roundHalfUp, safeDivide, type Cents } from "../../core/money";
import type { WorldRecord } from "../../core/world/world";
import type { DecisionPlan } from "./decisions";

export const BASELINE_PRICE_CENTS: Cents = 2500; // 25.00 CU
export const BASELINE_MARKETING_CENTS: Cents = 384000; // 3,840 CU
export const BASELINE_DEMAND = 4480;
export const BASELINE_CSAT = 68;
export const NOMINAL_PRICE_ELASTICITY = -1.2;

export interface DemandConfig {
  elasticity?: number;
  competitorStapleIndex?: number;
  competitorSensitivity?: number;
  marketingSensitivity?: number;
  csatSensitivity?: number;
}

export interface DemandBreakdown {
  orders: number;
  priceMultiplier: number;
  competitorMultiplier: number;
  marketingMultiplier: number;
  csatMultiplier: number;
}

/**
 * Calculates customer order demand based on player decisions and current market conditions.
 */
export function calculateDemand(
  plan: DecisionPlan,
  world: WorldRecord,
  config?: DemandConfig,
): DemandBreakdown {
  // Baseline market demand is 4,480 orders
  const baseDemand = BASELINE_DEMAND;

  // 1. Price Elasticity: (P / P0) ^ elasticity
  const elasticity = config?.elasticity ?? NOMINAL_PRICE_ELASTICITY;
  const priceRatio = safeDivide(plan.price, BASELINE_PRICE_CENTS);
  const priceMultiplier = Math.pow(Math.max(0.1, priceRatio), elasticity);

  // 2. Competitor Pricing (Rule R-C2)
  // Competitor staple index (baseline 0.88), adjusted by driftIndex.
  // When our price rises relative to competitor, staple volume shifts away.
  const baseCompIndex = config?.competitorStapleIndex ?? world.competition.competitorStapleIndex;
  const compSensitivity = config?.competitorSensitivity ?? 0.35;
  const compIndex = baseCompIndex * world.competition.driftIndex;
  const priceDisparity = priceRatio - (compIndex / 0.88);
  // 50% of revenue is in staples (EP5); 3 competitor stores amplify sensitivity
  const competitorMultiplier = Math.max(0.5, Math.min(1.5, 1 - compSensitivity * priceDisparity));

  // 3. Marketing Spend (Diminishing returns curve)
  const mktSensitivity = config?.marketingSensitivity ?? 0.15;
  const marketingRatio = safeDivide(plan.marketing, BASELINE_MARKETING_CENTS);
  const marketingMultiplier = Math.max(
    0.6,
    Math.min(1.4, 1 + mktSensitivity * Math.log(Math.max(0.1, marketingRatio))),
  );

  // 4. CSAT Retention Multiplier
  const csatDiff = world.customers.csat - BASELINE_CSAT;
  const csatSens = config?.csatSensitivity ?? 0.005;
  const csatMultiplier = Math.max(0.7, Math.min(1.3, 1 + csatDiff * csatSens));

  // Combined demand, rounded once half-up
  const rawOrders = baseDemand * priceMultiplier * competitorMultiplier * marketingMultiplier * csatMultiplier;
  const orders = Math.max(0, roundHalfUp(rawOrders));

  return {
    orders,
    priceMultiplier,
    competitorMultiplier,
    marketingMultiplier,
    csatMultiplier,
  };
}
