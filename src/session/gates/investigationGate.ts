/**
 * Investigation quotas, pack unlocking, and lead times.
 *
 * Implements Specification section 3.2 / 8:
 * - Free packs (EP1 to EP6) unlocked immediately upon request.
 * - Paid packs ordered with capital cost and 1-period delivery lead time.
 */

import type { WorldRecord } from "../../core/world/world";

export const FREE_PACK_QUOTA = 6;

export interface PaidPackOrderInfo {
  packId: string;
  costCents: number;
  leadTimePeriods: number;
}

export const PAID_PACK_PRICES: Record<string, PaidPackOrderInfo> = {
  "PAID-SURVEY": { packId: "PAID-SURVEY", costCents: 80000, leadTimePeriods: 1 }, // 800 CU
  "PAID-MYSTERY": { packId: "PAID-MYSTERY", costCents: 60000, leadTimePeriods: 1 }, // 600 CU
  "PAID-PRICE": { packId: "PAID-PRICE", costCents: 100000, leadTimePeriods: 1 }, // 1,000 CU
};

/**
 * Requests an evidence pack. Returns true if successfully unlocked or ordered.
 */
export function requestEvidencePack(
  world: WorldRecord,
  packId: string,
): { success: boolean; message: string; costCents: number } {
  if (world.investigation.unlockedPacks.includes(packId)) {
    return { success: false, message: `Evidence pack ${packId} is already unlocked.`, costCents: 0 };
  }

  const isPaid = packId.startsWith("PAID-");

  if (!isPaid) {
    // Free evidence pack (EP1 - EP6)
    if (world.investigation.freeRequestsUsed >= FREE_PACK_QUOTA) {
      return { success: false, message: "Free investigation quota exhausted.", costCents: 0 };
    }
    world.investigation.freeRequestsUsed += 1;
    world.investigation.unlockedPacks.push(packId);
    return { success: true, message: `Free evidence pack ${packId} unlocked.`, costCents: 0 };
  }

  // Paid evidence pack
  const packInfo = PAID_PACK_PRICES[packId];
  if (!packInfo) {
    return { success: false, message: `Unknown evidence pack ${packId}.`, costCents: 0 };
  }

  if (world.company.cash < packInfo.costCents) {
    return {
      success: false,
      message: `Insufficient cash to purchase ${packId} (${packInfo.costCents / 100} CU required).`,
      costCents: 0,
    };
  }

  const alreadyOrdered = world.investigation.paidPacksArriving.some((p) => p.packId === packId);
  if (alreadyOrdered) {
    return { success: false, message: `Evidence pack ${packId} has already been commissioned.`, costCents: 0 };
  }

  const arrivesInPeriod = world.clock.period + packInfo.leadTimePeriods;
  world.investigation.paidPacksArriving.push({ packId, arrivesInPeriod });
  world.company.cash -= packInfo.costCents;

  return {
    success: true,
    message: `Commissioned ${packId} for ${packInfo.costCents / 100} CU. Analysis arrives in Period ${arrivesInPeriod}.`,
    costCents: packInfo.costCents,
  };
}

/**
 * Delivers paid packs whose arrival period has arrived.
 */
export function deliverArrivedPaidPacks(world: WorldRecord): string[] {
  const currentPeriod = world.clock.period;
  const arrived: string[] = [];
  const remaining: { packId: string; arrivesInPeriod: number }[] = [];

  for (const item of world.investigation.paidPacksArriving) {
    if (item.arrivesInPeriod <= currentPeriod) {
      if (!world.investigation.unlockedPacks.includes(item.packId)) {
        world.investigation.unlockedPacks.push(item.packId);
      }
      arrived.push(item.packId);
    } else {
      remaining.push(item);
    }
  }

  world.investigation.paidPacksArriving = remaining;
  return arrived;
}
