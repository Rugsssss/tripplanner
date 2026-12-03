interface WeatherCardProps {
  temperature: number;
  suggestedItems: string[];
    alerts: string[];
}

export default function WeatherCard({
  temperature,
  suggestedItems,
  alerts
}: WeatherCardProps) {
  return (
    <div className="mt-6 rounded-3xl bg-brand-white p-6 shadow-sm">
      <h3 className="text-xl font-semibold text-brand-deep">
        Weather & Packing
      </h3>

      <p className="mt-4 text-3xl font-semibold text-brand-teal">
        {temperature}°C
      </p>

      {alerts.length > 0 && (
        <div className="mt-4 space-y-2">
          {alerts.map((alert) => (
            <div
              key={alert}
              className="
                rounded-xl
                border
                border-brand-yellow
                bg-brand-yellow/15
                px-4
                py-3
                text-sm
                text-brand-deep
              "
            >
              ⚠️ {alert}
            </div>
          ))}
        </div>
      )}

      <div className="mt-5">
        <p className="font-semibold text-brand-deep">
          Suggested Packing
        </p>

        <ul className="mt-2 space-y-2">
          {suggestedItems.map((item) => (
            <li
              key={item}
              className="text-sm text-brand-ink"
            >
              ✓ {item}
            </li>
          ))}
        </ul>
      </div>
    </div>
  );
}