const SAFE_LIMIT_ML = 1000;

function getGlassSummary(goalMl, glassSizeMl) {
  const fullGlasses = Math.floor(goalMl / glassSizeMl);
  const partialGlassMl = goalMl % glassSizeMl;

  if (partialGlassMl === 0) return `${fullGlasses} full glasses`;
  if (fullGlasses === 0) return `${goalMl} ml in 1 glass`;
  return `${fullGlasses} full + ${partialGlassMl} ml in a partial glass`;
}

export function getWaterPlan({ shiftHours, water: { goalMl, perAlertMl, glassSizeMl } }) {
  const alertCount = Math.ceil(goalMl / perAlertMl);
  const hourlyIntake = (alertCount * perAlertMl) / shiftHours;
  const glassCount = Math.ceil(goalMl / glassSizeMl);

  return {
    alertCount,
    alertMinutes: Math.round((shiftHours * 60) / alertCount),
    hourlyIntake,
    isAlertTooBig: perAlertMl > SAFE_LIMIT_ML,
    isHourlyTooBig: hourlyIntake > SAFE_LIMIT_ML,
    glassSummary: getGlassSummary(goalMl, glassSizeMl),
    glassFills: Array.from(
      { length: glassCount },
      (_, index) => (Math.min(glassSizeMl, goalMl - index * glassSizeMl) / glassSizeMl) * 100
    ),
  };
}
