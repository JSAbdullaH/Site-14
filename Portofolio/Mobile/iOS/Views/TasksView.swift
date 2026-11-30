import SwiftUI

/// The wearer's tasks from their manager: overdue first, then today, then upcoming.
struct TasksView: View {
    @EnvironmentObject private var model: AppModel
    @State private var tasks: MyTasks?
    @State private var error: String?

    var body: some View {
        NavigationStack {
            List {
                if let tasks {
                    if tasks.data.isEmpty {
                        ContentUnavailableView("No tasks", systemImage: "checklist", description: Text("Tasks your manager gives you show up here."))
                    } else {
                        groups(tasks)
                    }
                } else if let error {
                    Section { Label(error, systemImage: "exclamationmark.triangle").foregroundStyle(.secondary) }
                } else {
                    Section { HStack { ProgressView(); Text("Loading tasks…").foregroundStyle(.secondary) } }
                }
            }
            .navigationTitle("My tasks")
            .navigationBarTitleDisplayMode(.inline)
            .refreshable { await load() }
            .task { await load() }
        }
    }

    @ViewBuilder
    private func groups(_ tasks: MyTasks) -> some View {
        let overdue = tasks.data.filter(\.overdue)
        let today = tasks.data.filter { $0.scheduledFor == tasks.date }
        let later = tasks.data.filter { $0.scheduledFor > tasks.date }

        if !overdue.isEmpty {
            Section("Overdue") { ForEach(overdue) { TaskRow(task: $0, showDate: true) } }
        }
        Section("Today") {
            if today.isEmpty {
                Text("Nothing for today.").foregroundStyle(.secondary)
            } else {
                ForEach(today) { TaskRow(task: $0, showDate: false) }
            }
        }
        if !later.isEmpty {
            Section("Coming up") { ForEach(later) { TaskRow(task: $0, showDate: true) } }
        }
    }

    private func load() async {
        guard let device = model.device else { return }
        do {
            tasks = try await APIClient(baseURL: device.apiBaseURL).myTasks(device)
            error = nil
        } catch let e as APIError {
            if tasks == nil || e.code == "DEVICE_UNASSIGNED" { tasks = nil; error = e.message }
        } catch {
            if tasks == nil { self.error = error.localizedDescription }
        }
    }
}

private struct TaskRow: View {
    let task: MyTask
    let showDate: Bool

    var body: some View {
        HStack(alignment: .top, spacing: 12) {
            Image(systemName: icon)
                .font(.title3)
                .foregroundStyle(color)
                .frame(width: 28)
            VStack(alignment: .leading, spacing: 3) {
                Text(task.title)
                    .strikethrough(task.status == .done)
                    .foregroundStyle(task.status == .done ? .secondary : .primary)
                Text(details).font(.caption).foregroundStyle(.secondary)
            }
            Spacer(minLength: 8)
            Text(statusText)
                .font(.caption.weight(.semibold))
                .padding(.horizontal, 8)
                .padding(.vertical, 3)
                .background(color.opacity(0.15), in: Capsule())
                .foregroundStyle(color)
        }
        .padding(.vertical, 2)
        .accessibilityElement(children: .combine)
    }

    private var details: String {
        var parts = [task.site, "From \(task.assignedBy)"]
        if showDate, let date = Self.parse(task.scheduledFor) {
            parts.insert(date.formatted(.dateTime.weekday(.abbreviated).day().month(.abbreviated)), at: 0)
        }
        return parts.joined(separator: " · ")
    }

    private var statusText: String {
        if task.overdue { return "Overdue" }
        switch task.status {
        case .todo: return "To do"
        case .inProgress: return "In progress"
        case .done: return "Done"
        }
    }

    private var icon: String {
        switch task.status {
        case .todo: return "circle"
        case .inProgress: return "circle.lefthalf.filled"
        case .done: return "checkmark.circle.fill"
        }
    }

    private var color: Color {
        if task.overdue { return .red }
        switch task.status {
        case .todo: return .secondary
        case .inProgress: return .orange
        case .done: return .green
        }
    }

    private static func parse(_ day: String) -> Date? {
        let f = DateFormatter()
        f.calendar = Calendar(identifier: .gregorian)
        f.locale = Locale(identifier: "en_US_POSIX")
        f.dateFormat = "yyyy-MM-dd"
        return f.date(from: day)
    }
}
