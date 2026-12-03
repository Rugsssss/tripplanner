import type { Trip } from "@/types/trip";

function countWeekdays(
  startDate: Date,
  endDate: Date,
) {
  let count = 0;

  const current = new Date(startDate);

  while (current <= endDate) {
    const day = current.getDay();

    if (day !== 0 && day !== 6) {
      count++;
    }

    current.setDate(
      current.getDate() + 1,
    );
  }

  return count;
}

export function calculateProfileStats(
  trips: Trip[],
) {
  const completedTrips = trips.filter(
    (trip) =>
      trip.endDate &&
      new Date(trip.endDate) < new Date(),
  );

  const tripCount =
    completedTrips.length;

  const upcomingCount = trips.filter(
    (trip) => {
      if (!trip.startDate) {
        return false;
      }

      return (
        new Date(trip.startDate) >
        new Date()
      );
    },
  ).length;

  const countryCount = new Set(
    completedTrips
      .map((trip) =>
        trip.destination
          ?.split(",")
          .pop()
          ?.trim(),
      )
      .filter(Boolean),
  ).size;

  const weekdayCounts =
    new Map<string, number>();

  completedTrips.forEach(
    (trip) => {
      if (!trip.startDate) {
        return;
      }

      const day = new Date(
        trip.startDate,
      ).toLocaleDateString(
        "en-AU",
        {
          weekday: "long",
        },
      );

      weekdayCounts.set(
        day,
        (weekdayCounts.get(day) ??
          0) + 1,
      );
    },
  );

  const favouriteTravelDay =
    [...weekdayCounts.entries()]
      .sort(
        (a, b) => b[1] - a[1],
      )[0]?.[0] ?? "None";

  const workDaysMissed =
    completedTrips.reduce(
      (total, trip) => {
        if (
          !trip.startDate ||
          !trip.endDate
        ) {
          return total;
        }

        return (
          total +
          countWeekdays(
            new Date(
              trip.startDate,
            ),
            new Date(
              trip.endDate,
            ),
          )
        );
      },
      0,
    );
    

    const mondayDays = completedTrips.reduce(
        (total, trip) => {
          if (!trip.startDate || !trip.endDate) {
            return total;
          }

          const current = new Date(trip.startDate);
          const end = new Date(trip.endDate);

          let mondays = 0;

          while (current <= end) {
            if (current.getDay() === 1) {
              mondays++;
            }

            current.setDate(
              current.getDate() + 1,
            );
          }

          return total + mondays;
        },
        0,
      );

      const fridayDays = completedTrips.reduce(
        (total, trip) => {
          if (!trip.startDate || !trip.endDate) {
            return total;
          }

          const current = new Date(trip.startDate);
          const end = new Date(trip.endDate);

          let fridays = 0;

          while (current <= end) {
            if (current.getDay() === 5) {
              fridays++;
            }

            current.setDate(
              current.getDate() + 1,
            );
          }

          return total + fridays;
        },
        0,
      );

      const weekendDaysTravelled =
        completedTrips.reduce(
          (total, trip) => {
            if (
              !trip.startDate ||
              !trip.endDate
            ) {
              return total;
            }

            const current =
              new Date(trip.startDate);

            const end =
              new Date(trip.endDate);

            let weekendDays = 0;

            while (current <= end) {
              const day =
                current.getDay();

              if (
                day === 0 ||
                day === 6
              ) {
                weekendDays++;
              }

              current.setDate(
                current.getDate() + 1,
              );
            }

            return total + weekendDays;
          },
          0,
        );

  return {
    tripCount,
    countryCount,
    upcomingCount,
    favouriteTravelDay,
    workDaysMissed,
    weekendDaysTravelled,
    // totalTravelDays,
    mondayDays,
    fridayDays,
    };
}