import SwiftData
import SwiftUI

struct StudyView: View {
    @Environment(\.modelContext) private var context
    @Environment(\.dismiss) private var dismiss
    let tint: Color
    private let total: Int
    private let startedAt = Date()
    @State private var queue: [Card]
    @State private var flipped = false
    @State private var reviewed = 0
    @State private var correct = 0

    init(cards: [Card], tint: Color) {
        self.tint = tint
        self.total = cards.count
        _queue = State(initialValue: cards.shuffled())
    }

    var body: some View {
        NavigationStack {
            VStack(spacing: 24) {
                if let card = queue.first {
                    ProgressView(value: Double(total - queue.count), total: Double(max(total, 1)))
                        .tint(tint)
                    Text("\(queue.count) left")
                        .font(.subheadline)
                        .foregroundStyle(.secondary)

                    cardFace(card)

                    if flipped {
                        HStack(spacing: 16) {
                            answerButton("Again", systemImage: "arrow.counterclockwise", color: .red) {
                                answer(card, correct: false)
                            }
                            answerButton("Got it", systemImage: "checkmark", color: .green) {
                                answer(card, correct: true)
                            }
                        }
                    } else {
                        Text("Tap the card to see the answer")
                            .font(.subheadline)
                            .foregroundStyle(.secondary)
                            .frame(height: 50)
                    }
                } else {
                    finished
                }
            }
            .padding()
            .navigationTitle("Study")
            .navigationBarTitleDisplayMode(.inline)
            .toolbar {
                ToolbarItem(placement: .cancellationAction) {
                    Button("Close") { dismiss() }
                }
            }
            .onDisappear(perform: saveSession)
        }
    }

    private func cardFace(_ card: Card) -> some View {
        RoundedRectangle(cornerRadius: 24)
            .fill(flipped ? AnyShapeStyle(tint.gradient) : AnyShapeStyle(Color(.secondarySystemBackground)))
            .overlay {
                VStack(spacing: 12) {
                    Text(flipped ? "ANSWER" : "QUESTION")
                        .font(.caption.weight(.semibold))
                        .opacity(0.6)
                    Text(flipped ? card.back : card.front)
                        .font(.title.weight(.semibold))
                        .multilineTextAlignment(.center)
                        .minimumScaleFactor(0.4)
                }
                .foregroundStyle(flipped ? Color.white : Color.primary)
                .padding(24)
                // Counter-rotate so the text is not mirrored on the back.
                .rotation3DEffect(.degrees(flipped ? 180 : 0), axis: (x: 0, y: 1, z: 0))
            }
            .rotation3DEffect(.degrees(flipped ? 180 : 0), axis: (x: 0, y: 1, z: 0))
            .frame(maxHeight: .infinity)
            .onTapGesture {
                withAnimation(.spring(duration: 0.4)) { flipped.toggle() }
            }
    }

    private func answerButton(
        _ title: String, systemImage: String, color: Color, action: @escaping () -> Void
    ) -> some View {
        Button(action: action) {
            Label(title, systemImage: systemImage)
                .font(.headline)
                .frame(maxWidth: .infinity)
                .frame(height: 50)
        }
        .buttonStyle(.borderedProminent)
        .tint(color)
    }

    private var finished: some View {
        VStack(spacing: 16) {
            Spacer()
            Image(systemName: "checkmark.seal.fill")
                .font(.system(size: 72))
                .foregroundStyle(tint)
            Text("Session complete")
                .font(.title.bold())
            Text("\(correct) of \(reviewed) answers correct")
                .foregroundStyle(.secondary)
            Spacer()
            Button {
                dismiss()
            } label: {
                Text("Done")
                    .font(.headline)
                    .frame(maxWidth: .infinity)
                    .frame(height: 50)
            }
            .buttonStyle(.borderedProminent)
            .tint(tint)
        }
    }

    private func answer(_ card: Card, correct isCorrect: Bool) {
        card.answer(correct: isCorrect)
        reviewed += 1
        queue.removeFirst()
        if isCorrect {
            correct += 1
        } else {
            // Missed cards come back at the end of this session.
            queue.append(card)
        }
        flipped = false
    }

    private func saveSession() {
        guard reviewed > 0 else { return }
        let seconds = Int(Date().timeIntervalSince(startedAt))
        context.insert(StudySession(seconds: seconds, cardsReviewed: reviewed, kind: "cards"))
    }
}
