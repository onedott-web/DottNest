import { polygonArea } from "../core/polygon.js";

export function computeSheetMetrics(project, result) {
  const { sheet } = project;
  const placements = result?.placements || [];
  const unplaced = result?.unplaced || [];
  const grossAreaMm2 = sheet.widthMm * sheet.heightMm;
  const innerW = Math.max(0, sheet.widthMm - 2 * (sheet.marginMm ?? 0));
  const innerH = Math.max(0, sheet.heightMm - 2 * (sheet.marginMm ?? 0));
  const keepOutArea = (sheet.keepOuts || []).reduce((sum, ko) => sum + polygonArea(ko.points), 0);
  const usableAreaMm2 = Math.max(0, innerW * innerH - keepOutArea);

  const maxSheetIdx = placements.reduce((m, p) => Math.max(m, p.sheetIndex ?? 0), 0);
  const sheetCount = placements.length ? maxSheetIdx + 1 : 1;

  const sheets = [];
  for (let sIdx = 0; sIdx < sheetCount; sIdx += 1) {
    const onSheet = placements.filter((p) => (p.sheetIndex ?? 0) === sIdx);
    const placedNetAreaMm2 = onSheet.reduce((sum, p) => {
      const part = project.parts.find((item) => item.id === p.partId);
      if (part?.operation === "engrave") return sum;
      return sum + (p.areaMm2 || 0);
    }, 0);
    const maxX = onSheet.reduce((m, p) => Math.max(m, p.bounds?.maxX ?? 0), 0);
    const maxY = onSheet.reduce((m, p) => Math.max(m, p.bounds?.maxY ?? 0), 0);
    const margin = sheet.marginMm ?? 0;
    const occupiedWidthMm = onSheet.length ? Math.min(sheet.widthMm, maxX + margin) : 0;
    const occupiedHeightMm = onSheet.length ? Math.min(sheet.heightMm, maxY + margin) : 0;
    const occupiedLengthMm = occupiedHeightMm;
    const occupiedAreaMm2 = onSheet.length ? occupiedWidthMm * occupiedHeightMm : 0;
    const occupiedUtilizationPct = grossAreaMm2 > 0 ? (occupiedAreaMm2 / grossAreaMm2) * 100 : 0;
    const remainingSheetAreaMm2 = Math.max(0, grossAreaMm2 - occupiedAreaMm2);
    const remainingSheetPct = grossAreaMm2 > 0 ? (remainingSheetAreaMm2 / grossAreaMm2) * 100 : 100;
    const grossUtilizationPct = grossAreaMm2 > 0 ? (placedNetAreaMm2 / grossAreaMm2) * 100 : 0;
    const usableUtilizationPct = usableAreaMm2 > 0 ? (placedNetAreaMm2 / usableAreaMm2) * 100 : 0;
    const unusedGrossAreaMm2 = Math.max(0, grossAreaMm2 - placedNetAreaMm2);

    sheets.push({
      sheetIndex: sIdx,
      label: `Sheet ${String(sIdx + 1).padStart(2, "0")}`,
      placedCount: onSheet.length,
      grossAreaMm2,
      usableAreaMm2,
      placedNetAreaMm2,
      unusedGrossAreaMm2,
      grossUtilizationPct,
      usableUtilizationPct,
      occupiedLengthMm,
      occupiedAreaMm2,
      occupiedUtilizationPct,
      remainingSheetAreaMm2,
      remainingSheetPct,
    });
  }

  const totalPlacedArea = sheets.reduce((s, sh) => s + sh.placedNetAreaMm2, 0);
  const totalUsableArea = sheets.reduce((s, sh) => s + sh.usableAreaMm2, 0);
  const totalOccupiedLengthMm = sheets.reduce((s, sh) => s + sh.occupiedLengthMm, 0);

  return {
    sheets,
    totalPlacedCount: placements.length,
    totalUnplacedCount: unplaced.length,
    sheetCount: placements.length ? sheetCount : 0,
    totalPlacedAreaMm2: totalPlacedArea,
    totalUsableUtilizationPct: totalUsableArea > 0 ? (totalPlacedArea / totalUsableArea) * 100 : 0,
    totalOccupiedLengthMm,
  };
}

export function buildJsonReport(project, result, metrics) {
  return JSON.stringify(
    {
      generator: "DottNest",
      generatedAt: new Date().toISOString(),
      projectName: project.name,
      revision: project.revision,
      sheet: project.sheet,
      settings: project.settings,
      solver: result?.search || null,
      seed: result?.seed ?? project.settings?.seed ?? null,
      elapsedMs: result?.elapsedMs ?? null,
      validation: result?.validation || null,
      metrics,
      placements: (result?.placements || []).map((p) => ({
        instanceId: p.instanceId,
        partId: p.partId,
        sheetIndex: p.sheetIndex ?? 0,
        xMm: p.xMm,
        yMm: p.yMm,
        rotationDeg: p.rotationDeg,
        mirrored: Boolean(p.mirrored),
        locked: Boolean(p.locked),
        holeHostedBy: p.holeHostedBy || null,
      })),
      unplaced: result?.unplaced || [],
    },
    null,
    2,
  );
}

export function buildCsvReport(project, result, metrics) {
  const lines = [
    "sheet,instanceId,partName,operation,xMm,yMm,rotationDeg,mirrored,areaMm2",
  ];
  for (const p of result?.placements || []) {
    const part = project.parts.find((item) => item.id === p.partId);
    const name = (part?.name || p.partId).replace(/"/g, '""');
    lines.push(
      `${(p.sheetIndex ?? 0) + 1},"${p.instanceId}","${name}",${part?.operation || "cut"},${p.xMm.toFixed(3)},${p.yMm.toFixed(3)},${p.rotationDeg},${Boolean(p.mirrored)},${(p.areaMm2 || 0).toFixed(2)}`,
    );
  }
  lines.push("");
  lines.push("sheet,placedCount,usableUtilizationPct,occupiedLengthMm");
  for (const sh of metrics.sheets) {
    lines.push(`${sh.label},${sh.placedCount},${sh.usableUtilizationPct.toFixed(2)},${sh.occupiedLengthMm.toFixed(2)}`);
  }
  return lines.join("\n");
}
