/**
 * Defect/limit wording about penalties, shared by the server LIMIT check and the board.
 * Only wording about fuel burn asks for EXTRA fuel; a take-off/landing performance
 * penalty (runway, brakes, weights) is a different limit and never proves missing fuel.
 */
const FUEL_BURN =
  /FUEL\s+PENALT(?:Y|IES)|INCREASE[DS]?\s+(?:IN\s+)?FUEL\s+(?:CONSUMPTION|BURN|FLOW)|FUEL\s+(?:CONSUMPTION|BURN|FLOW)\s+(?:IS\s+|ARE\s+)?INCREASE[DS]?|HIGHER\s+FUEL\s+(?:CONSUMPTION|BURN|FLOW)|FUEL\s+(?:CONSUMPTION|BURN)\s+PENALT(?:Y|IES)|FUEL\s+PLANNING/i;
const PERFORMANCE =
  /(?:PERFORMANCE|FLIGHT\s+MANUAL)\s+PENALT(?:Y|IES)|PENALT(?:Y|IES)\s+(?:ARE|IS)\s+APPLIED/i;

export interface PenaltyVerdict {
  check: "fuel_penalty" | "performance_penalty";
  /** True only when the defect needs EXTRA fuel and the plan carries none. */
  critical: boolean;
  evidence: string;
}

const fmt = (n: number) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, " ");

export function penaltyVerdict(
  text: string,
  plannedExtra: number | null | undefined,
  units: string | null | undefined,
): PenaltyVerdict | null {
  const t = text || "";
  if (FUEL_BURN.test(t)) {
    const extra = Number(plannedExtra);
    const has = Number.isFinite(extra) && extra > 0;
    const unit = (units || "KG").trim() || "KG";
    return {
      check: "fuel_penalty",
      critical: !has,
      evidence: has
        ? `Defect làm tăng tiêu thụ nhiên liệu — kế hoạch đã có EXTRA ${fmt(extra)} ${unit}; xác nhận đủ theo MEL`
        : "Defect làm tăng tiêu thụ nhiên liệu — OFP phải cộng EXTRA fuel; kế hoạch CHƯA có EXTRA",
    };
  }
  if (PERFORMANCE.test(t)) {
    return {
      check: "performance_penalty",
      critical: false,
      evidence: "Performance penalty cất/hạ cánh — tính lại tính năng theo MEL; không phải yêu cầu EXTRA fuel",
    };
  }
  return null;
}
