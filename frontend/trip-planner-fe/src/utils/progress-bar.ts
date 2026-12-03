export function progressBar(
  value: number,
  max: number,
  emoji: string,
) {
  
    const filled =
    value === 0
        ? 0
        : Math.max(
            1,
            Math.round((value / max) * 5),
        );

  return (
    emoji.repeat(filled) +
    "⬜".repeat(5 - filled)
  );
}