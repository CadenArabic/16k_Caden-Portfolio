import Charts
import SwiftData
import SwiftUI

struct DayStat: Identifiable {
    let id: Date
    let minutes: Double
}

struct StatsView: View {
    @Query(sort: \StudySession.date) private var sessions: [StudySession]

    private var calendar: Calendar { Calendar.current }
    private var today: Date { calendar.startOfDay(for: .now) }

    private var todaySessions: [StudySession] {
        sessions.filter { calendar.isDate($0.date, inSameDayAs: .now) }
    }

    private var minutesToday: Int { todaySessions.reduce(0) { $0 + $1.seconds } / 60 }
    private var cardsToday: Int { todaySessions.reduce(0) { $0 + $1.cardsReviewed } }
    private var totalHours: Double { Double(sessions.reduce(0) { $0 + $1.seconds }) / 3600 }

    /// Days in a row with at least one session, counting back from today (or yesterday).
    private var streak: Int {
        let days = Set(sessions.map { calendar.startOfDay(for: $0.date) })
        var day = today
        if !days.contains(day) {
            day = calendar.date(byAdding: .day, value: -1, to: day) ?? day
        }
        var count = 0
        while days.contains(day) {
            count += 1
            guard let previous = calendar.date(byAdding: .day, value: -1, to: day) else { break }
            day = previous
        }
        return count
    }

    private var lastWeek: [DayStat] {
        (0..<7).reversed().compactMap { offset in
            guard let day = calendar.date(byAdding: .day, value: -offset, to: today) else { return nil }
            let seconds = sessions
                .filter { calendar.isDate($0.date, inSameDayAs: day) }
                .reduce(0) { $0 + $1.seconds }
            return DayStat(id: day, minutes: Double(seconds) / 60)
        }
    }

    var body: some View {
        NavigationStack {
            ScrollView {
                VStack(spacing: 16) {
                    LazyVGrid(columns: [GridItem(.flexible()), GridItem(.flexible())], spacing: 12) {
                        StatTile(title: "Day streak", value: "\(streak)", systemImage: "flame.fill", color: .orange)
                        StatTile(title: "Minutes today", value: "\(minutesToday)", systemImage: "clock.fill", color: .blue)
                        StatTile(title: "Cards today", value: "\(cardsToday)", systemImage: "rectangle.stack.fill", color: .purple)
                        StatTile(
                            title: "Total hours", value: String(format: "%.1f", totalHours),
                            systemImage: "hourglass", color: .green)
                    }

                    VStack(alignment: .leading, spacing: 12) {
                        Text("Last 7 days")
                            .font(.headline)
                        Chart(lastWeek) { stat in
                            BarMark(
                                x: .value("Day", stat.id, unit: .day),
                                y: .value("Minutes", stat.minutes)
                            )
                            .foregroundStyle(Color.blue.gradient)
                            .cornerRadius(4)
                        }
                        .chartXAxis {
                            AxisMarks(values: .stride(by: .day)) { _ in
                                AxisValueLabel(format: .dateTime.weekday(.narrow), centered: true)
                            }
                        }
                        .frame(height: 180)
                        Text("Minutes studied per day")
                            .font(.caption)
                            .foregroundStyle(.secondary)
                    }
                    .padding()
                    .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 16))
                }
                .padding()
            }
            .navigationTitle("Progress")
        }
    }
}

struct StatTile: View {
    let title: String
    let value: String
    let systemImage: String
    let color: Color

    var body: some View {
        VStack(alignment: .leading, spacing: 8) {
            Image(systemName: systemImage)
                .font(.title3)
                .foregroundStyle(color)
            Text(value)
                .font(.system(size: 32, weight: .bold, design: .rounded))
            Text(title)
                .font(.subheadline)
                .foregroundStyle(.secondary)
        }
        .frame(maxWidth: .infinity, alignment: .leading)
        .padding()
        .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 16))
    }
}
