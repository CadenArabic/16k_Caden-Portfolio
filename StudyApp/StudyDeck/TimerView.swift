import SwiftData
import SwiftUI
import UserNotifications

struct TimerView: View {
    enum Mode: String {
        case focus = "Focus"
        case rest = "Break"
    }

    @Environment(\.modelContext) private var context
    @AppStorage("focusMinutes") private var focusMinutes = 25
    @AppStorage("breakMinutes") private var breakMinutes = 5
    @State private var mode: Mode = .focus
    @State private var remaining = 25 * 60
    @State private var endDate: Date?
    @State private var inProgress = false

    private let ticker = Timer.publish(every: 0.25, on: .main, in: .common).autoconnect()
    private let notificationID = "studydeck.timer"

    private var duration: Int { (mode == .focus ? focusMinutes : breakMinutes) * 60 }
    private var isRunning: Bool { endDate != nil }
    private var tint: Color { mode == .focus ? .blue : .green }

    var body: some View {
        NavigationStack {
            VStack(spacing: 32) {
                Text(mode.rawValue.uppercased())
                    .font(.headline)
                    .foregroundStyle(tint)

                ZStack {
                    Circle().stroke(tint.opacity(0.15), lineWidth: 18)
                    Circle()
                        .trim(from: 0, to: CGFloat(remaining) / CGFloat(max(duration, 1)))
                        .stroke(tint, style: StrokeStyle(lineWidth: 18, lineCap: .round))
                        .rotationEffect(.degrees(-90))
                        .animation(.linear(duration: 0.25), value: remaining)
                    Text(String(format: "%02d:%02d", remaining / 60, remaining % 60))
                        .font(.system(size: 60, weight: .semibold, design: .rounded))
                        .monospacedDigit()
                }
                .frame(maxWidth: 280, maxHeight: 280)

                HStack(spacing: 16) {
                    Button(action: reset) {
                        Label("Reset", systemImage: "arrow.counterclockwise")
                            .frame(maxWidth: .infinity)
                            .frame(height: 50)
                    }
                    .buttonStyle(.bordered)
                    .disabled(!inProgress)

                    Button(action: isRunning ? pause : start) {
                        Label(isRunning ? "Pause" : "Start", systemImage: isRunning ? "pause.fill" : "play.fill")
                            .font(.headline)
                            .frame(maxWidth: .infinity)
                            .frame(height: 50)
                    }
                    .buttonStyle(.borderedProminent)
                }
                .tint(tint)

                if !inProgress {
                    VStack(spacing: 0) {
                        Stepper("Focus: \(focusMinutes) min", value: $focusMinutes, in: 5...90, step: 5)
                            .padding(.vertical, 8)
                        Divider()
                        Stepper("Break: \(breakMinutes) min", value: $breakMinutes, in: 1...30)
                            .padding(.vertical, 8)
                    }
                    .padding(.horizontal)
                    .background(Color(.secondarySystemBackground), in: RoundedRectangle(cornerRadius: 12))
                }
                Spacer()
            }
            .padding()
            .navigationTitle("Focus Timer")
            .onAppear { if !inProgress { remaining = duration } }
            .onChange(of: focusMinutes) { if !inProgress { remaining = duration } }
            .onChange(of: breakMinutes) { if !inProgress { remaining = duration } }
            .onReceive(ticker) { _ in tick() }
        }
    }

    /// Time is measured against a fixed end date, so it stays right if the app is in the background.
    private func tick() {
        guard let endDate else { return }
        remaining = max(0, Int(endDate.timeIntervalSinceNow.rounded(.up)))
        if remaining == 0 { complete() }
    }

    private func start() {
        inProgress = true
        endDate = Date().addingTimeInterval(Double(remaining))
        scheduleNotification()
    }

    private func pause() {
        endDate = nil
        cancelNotification()
    }

    private func reset() {
        endDate = nil
        inProgress = false
        remaining = duration
        cancelNotification()
    }

    private func complete() {
        endDate = nil
        inProgress = false
        if mode == .focus {
            context.insert(StudySession(seconds: focusMinutes * 60, cardsReviewed: 0, kind: "focus"))
            mode = .rest
        } else {
            mode = .focus
        }
        remaining = duration
        UINotificationFeedbackGenerator().notificationOccurred(.success)
    }

    private func scheduleNotification() {
        let center = UNUserNotificationCenter.current()
        let finishedMode = mode
        let seconds = Double(max(remaining, 1))
        let id = notificationID
        center.requestAuthorization(options: [.alert, .sound]) { granted, _ in
            guard granted else { return }
            let content = UNMutableNotificationContent()
            content.title = finishedMode == .focus ? "Focus session done" : "Break is over"
            content.body = finishedMode == .focus ? "Nice work. Time for a break." : "Ready for another round?"
            content.sound = .default
            let trigger = UNTimeIntervalNotificationTrigger(timeInterval: seconds, repeats: false)
            center.add(UNNotificationRequest(identifier: id, content: content, trigger: trigger))
        }
    }

    private func cancelNotification() {
        UNUserNotificationCenter.current().removePendingNotificationRequests(withIdentifiers: [notificationID])
    }
}
