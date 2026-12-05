import SwiftUI

/// Today only: hours on the site, time in each zone, and every visit with what happened.
struct MyWorkView: View {
    @EnvironmentObject private var model: AppModel
    @State private var today: MyToday?
    @State private var error: String?
    @State private var loading = false

    var body: some View {
        NavigationStack {
            List {
                if let today {
                    summary(today)
                    zones(today)
                    visits(today)
                } else if let error {
                    Section { Label(error, systemImage: "exclamationmark.triangle").foregroundStyle(.secondary) }
                } else {
                    Section { HStack { ProgressView(); Text("Loading today…").foregroundStyle(.secondary) } }
                }
            }
            .navigationTitle("My work today")
            .navigationBarTitleDisplayMode(.inline)
            .refreshable { await load() }
            // Fresh numbers when the tab opens, then every minute while it stays open.
            .task {
                while !Task.isCancelled {
                    await load()
                    try? await Task.sleep(for: .seconds(60))
                }
            }
        }
    }

    // MARK: Sections

    private func summary(_ t: MyToday) -> some View {
        Section {
            VStack(alignment: .leading, spacing: 6) {
                Text("Time on site today").font(.subheadline).foregroundStyle(.secondary)
                Text(Duration.text(t.workedMinutes))
                    .font(.system(size: 40, weight: .bold, design: .rounded))
                    .monospacedDigit()
                HStack(spacing: 8) {
                    StatusDot(color: t.onShift ? .green : .gray, pulsing: t.onShift)
                    if t.onShift, let since = t.shiftStartedAt {
                        Text("On site since \(since, style: .time)")
                    } else {
                        Text(t.sessions.isEmpty ? "You have not been on the site today" : "Not on the site now")
                    }
                }
                .font(.subheadline)
            }
            .padding(.vertical, 6)

            LabeledContent("First arrived", value: t.firstSeen ?? "—")
            LabeledContent(t.onShift ? "Last seen" : "Left at", value: t.lastSeen ?? "—")
            LabeledContent("Visits", value: "\(t.sessions.count)")
            if t.offlineMinutes > 0 {
                LabeledContent("Phone offline", value: Duration.text(t.offlineMinutes))
            }
            if t.corrected {
                Label("Your manager adjusted today's record.", systemImage: "pencil.circle")
                    .font(.footnote)
                    .foregroundStyle(.secondary)
            }
        }
    }

    @ViewBuilder
    private func zones(_ t: MyToday) -> some View {
        if !t.minutesByZone.isEmpty {
            let longest = max(t.minutesByZone.map(\.minutes).max() ?? 1, 1)
            Section("Time by zone") {
                ForEach(Array(t.minutesByZone.enumerated()), id: \.offset) { _, row in
                    VStack(alignment: .leading, spacing: 6) {
                        HStack {
                            Text(row.zone?.name ?? "On site, outside the zones")
                                .foregroundStyle(row.zone == nil ? .secondary : .primary)
                            Spacer()
                            Text(Duration.text(row.minutes)).monospacedDigit().foregroundStyle(.secondary)
                        }
                        GeometryReader { geo in
                            Capsule()
                                .fill(row.zone == nil ? Color.gray.opacity(0.4) : Color.accentColor)
                                .frame(width: max(6, geo.size.width * CGFloat(row.minutes) / CGFloat(longest)))
                        }
                        .frame(height: 6)
                        .accessibilityHidden(true)
                    }
                    .padding(.vertical, 2)
                }
            }
        }
    }

    @ViewBuilder
    private func visits(_ t: MyToday) -> some View {
        ForEach(t.sessions) { visit in
            Section {
                ForEach(Array(visit.events.enumerated()), id: \.offset) { _, event in
                    HStack(alignment: .firstTextBaseline, spacing: 12) {
                        Text(event.at, style: .time)
                            .font(.subheadline.monospacedDigit())
                            .foregroundStyle(.secondary)
                            .frame(width: 64, alignment: .leading)
                        Label(EventText.title(event), systemImage: EventText.icon(event.type))
                            .font(.subheadline)
                    }
                }
            } header: {
                HStack {
                    Text(visit.site)
                    Spacer()
                    Text(visitRange(visit)).monospacedDigit()
                }
            } footer: {
                Text(visit.endedAt == nil ? "Still on site · \(Duration.text(visit.minutes)) so far" : Duration.text(visit.minutes))
            }
        }
    }

    private func visitRange(_ v: MyToday.Visit) -> String {
        let f = Date.FormatStyle(date: .omitted, time: .shortened)
        return "\(v.startedAt.formatted(f)) – \(v.endedAt?.formatted(f) ?? "now")"
    }

    // MARK: Loading

    private func load() async {
        guard let device = model.device, !loading else { return }
        loading = true
        defer { loading = false }
        do {
            today = try await APIClient(baseURL: device.apiBaseURL).myToday(device)
            error = nil
        } catch let e as APIError {
            if today == nil || e.code == "DEVICE_UNASSIGNED" { today = nil; error = e.message }
        } catch {
            if today == nil { self.error = error.localizedDescription }
        }
    }
}

enum Duration {
    /// 205 → "3 h 25 min", 40 → "40 min".
    static func text(_ minutes: Int) -> String {
        let h = minutes / 60
        let m = minutes % 60
        if h == 0 { return "\(m) min" }
        return m == 0 ? "\(h) h" : "\(h) h \(m) min"
    }
}

enum EventText {
    static func title(_ e: MyToday.Event) -> String {
        switch e.type {
        case "arrived": return "Arrived on site"
        case "entered_zone": return "Entered \(e.zone ?? "a zone")"
        case "left_zone": return "Left \(e.zone ?? "a zone")"
        case "offline": return e.minutes.map { "Phone offline for \(Duration.text($0))" } ?? "Phone offline"
        case "back_online": return "Phone back online"
        case "left_site": return "Left the site"
        default: return e.type.replacingOccurrences(of: "_", with: " ").capitalized
        }
    }

    static func icon(_ type: String) -> String {
        switch type {
        case "arrived": return "arrow.down.to.line"
        case "entered_zone": return "square.dashed.inset.filled"
        case "left_zone": return "square.dashed"
        case "offline": return "wifi.slash"
        case "back_online": return "wifi"
        case "left_site": return "arrow.up.right"
        default: return "circle"
        }
    }
}
