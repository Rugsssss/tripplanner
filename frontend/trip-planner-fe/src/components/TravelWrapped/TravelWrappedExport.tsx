interface TravelWrappedExportProps {
  type:
    | "instagram-post"
    | "instagram-story"
    | "x-post"
    | "facebook";

  tripCount: number;
  destinationCount: number;
  daysTravelled: number;
  achievement: string;
}

export default function TravelWrappedExport({
  type,
  tripCount,
  destinationCount,
  daysTravelled,
  achievement,
}: TravelWrappedExportProps) {
  if (type === "instagram-story") {
    return (
      <div
      style={{
            width: "1080px",
            height: "1920px",
            backgroundColor: "#004643",
            color: "#ffffff",
        }}
        className="
          flex
          flex-col
          items-center
          justify-center
        "
      >
        <h1 className="text-8xl font-bold">
          🎒 TRIPPLANNER
        </h1>

        <h2 className="mt-4 text-6xl">
          WRAPPED
        </h2>

        <div style={{
            marginTop: "100px",
            fontSize: "48px",
        }}>
          <p>✈️ {tripCount} Trips</p>
          <p>🌍 {destinationCount} Destinations</p>
          <p>
            🛫 {daysTravelled} Days travelled
          </p>
          <p>🏆 {achievement}</p>
        </div>

        <p className="mt-24 text-4xl">
          #TripPlanner
        </p>
      </div>
    );
  }

  if (type === "facebook") {
    return (
      <div
      style={{
            width: "1200px",
            height: "630px",
            backgroundColor: "#004643",
            color: "#ffffff",
        }}
        className="
          flex
          items-center
          justify-between
          px-20
        "
      >
        <div>
          <h1
            style={{
                fontSize: "80px",
                fontWeight: 700,
            }}
            >
            🎒 TRIPPLANNER
            </h1>

          <p className="mt-6 text-3xl">
            ✈️ {tripCount} Trips
          </p>

          <p className="text-3xl">
            🌍 {destinationCount} Destinations
          </p>

          <p className="text-3xl">
            🛫 {daysTravelled} Days travelled
          </p>
        </div>

        <div className="text-4xl">
          🏆 {achievement}
        </div>
      </div>
    );
  }

  if (type === "x-post") {
        return (
            <div
            style={{
                width: "1600px",
                height: "900px",
                backgroundColor: "#004643",
                color: "#ffffff",
            }}
            className="
                flex
                items-center
                justify-between
                px-20
            "
            >
            <div>
                <h1 className="text-7xl font-bold">
                🎒 TRIPPLANNER WRAPPED
                </h1>

                <p className="mt-10 text-4xl">
                ✈️ {tripCount} Trips
                </p>

                <p className="mt-4 text-4xl">
                🌍 {destinationCount} Destinations
                </p>

                <p className="mt-4 text-4xl">
                🛫 {daysTravelled} Days travelled
                </p>
            </div>

            <div className="text-right">
                <div className="text-8xl">🏆</div>

                <p className="mt-6 text-5xl font-semibold">
                {achievement}
                </p>

                <p className="mt-12 text-3xl">
                #TripPlanner
                </p>
            </div>
            </div>
        );
        }

  return (
    <div
        style={{
            width: "1080px",
            height: "1080px",
            backgroundColor: "#004643",
            color: "#ffffff",
        }}
      className="
        flex
        flex-col
        items-center
        justify-center
      "
    >
      <h1 className="text-7xl font-bold">
        🎒 TRIPPLANNER WRAPPED
      </h1>

      <div className="mt-20 space-y-8 text-4xl">
        <p>✈️ {tripCount} Trips</p>
        <p>🌍 {destinationCount} Destinations</p>
        <p>
          🛫 {daysTravelled} Days travelled
        </p>
        <p>🏆 {achievement}</p>
      </div>

      <p className="mt-20 text-3xl">
        #TripPlanner
      </p>
    </div>
  );
}