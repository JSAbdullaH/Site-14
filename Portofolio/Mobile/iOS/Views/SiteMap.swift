import MapKit
import SwiftUI
#if canImport(GoogleMaps)
import GoogleMaps
#endif

/// The site on a map. In the card it is locked (no pan, zoom or rotate) so scrolling the
/// screen never drags the map; tapping it opens the full-screen map, where it moves freely.
struct SiteMapCard: View {
    let site: Site
    @State private var fullScreen = false

    var body: some View {
        Button {
            fullScreen = true
        } label: {
            SiteMap(site: site, interactive: false)
                .allowsHitTesting(false)
                .overlay(alignment: .bottomTrailing) {
                    Label("Full screen", systemImage: "arrow.up.left.and.arrow.down.right")
                        .font(.caption.weight(.semibold))
                        .padding(.horizontal, 10)
                        .padding(.vertical, 6)
                        .background(.regularMaterial, in: Capsule())
                        .padding(10)
                }
                .contentShape(Rectangle())
        }
        .buttonStyle(.plain)
        .accessibilityLabel("Map of \(site.name)")
        .accessibilityHint("Opens the map full screen, where you can move it.")
        .fullScreenCover(isPresented: $fullScreen) {
            FullScreenSiteMap(site: site)
        }
    }
}

struct FullScreenSiteMap: View {
    let site: Site
    @Environment(\.dismiss) private var dismiss
    @State private var recenter = 0

    var body: some View {
        SiteMap(site: site, interactive: true, recenter: recenter)
            .ignoresSafeArea()
            .overlay(alignment: .topLeading) {
                Button {
                    dismiss()
                } label: {
                    Image(systemName: "xmark")
                        .font(.headline)
                        .frame(width: 44, height: 44)
                        .background(.regularMaterial, in: Circle())
                }
                .accessibilityLabel("Close map")
                .padding()
            }
            .overlay(alignment: .bottom) {
                Button {
                    recenter += 1
                } label: {
                    Label("Show the site", systemImage: "building.2.fill")
                        .font(.subheadline.weight(.semibold))
                        .padding(.horizontal, 16)
                        .padding(.vertical, 10)
                        .background(.regularMaterial, in: Capsule())
                }
                .padding(.bottom, 32)
            }
    }
}

/// Google Maps when the app has a key (GMSApiKey in Info.plist), Apple Maps otherwise.
struct SiteMap: View {
    let site: Site
    let interactive: Bool
    var recenter = 0

    var body: some View {
        #if canImport(GoogleMaps)
        if GoogleMapsSetup.isReady {
            GoogleSiteMap(site: site, interactive: interactive, recenter: recenter)
        } else {
            AppleSiteMap(site: site, interactive: interactive, recenter: recenter)
        }
        #else
        AppleSiteMap(site: site, interactive: interactive, recenter: recenter)
        #endif
    }
}

enum GoogleMapsSetup {
    static var apiKey: String? {
        let key = (Bundle.main.object(forInfoDictionaryKey: "GMSApiKey") as? String)?.trimmingCharacters(in: .whitespaces) ?? ""
        return key.isEmpty || key.hasPrefix("$(") ? nil : key
    }

    private(set) static var isReady = false

    /// Called once at launch.
    static func start() {
        #if canImport(GoogleMaps)
        guard let key = apiKey else { return }
        isReady = GMSServices.provideAPIKey(key)
        #endif
    }
}

// MARK: Google Maps

#if canImport(GoogleMaps)
struct GoogleSiteMap: UIViewRepresentable {
    let site: Site
    let interactive: Bool
    let recenter: Int

    final class Coordinator {
        var siteID: String?
        var recenter = 0
    }

    func makeCoordinator() -> Coordinator { Coordinator() }

    func makeUIView(context: Context) -> FittingMapView {
        let view = FittingMapView()
        let map = view.map
        map.isMyLocationEnabled = true
        map.settings.setAllGesturesEnabled(interactive)
        map.settings.myLocationButton = interactive
        map.settings.compassButton = interactive
        map.isUserInteractionEnabled = interactive
        map.padding = interactive ? UIEdgeInsets(top: 60, left: 0, bottom: 80, right: 0) : .zero
        return view
    }

    func updateUIView(_ view: FittingMapView, context: Context) {
        let c = context.coordinator
        if c.siteID != site.id {
            c.siteID = site.id
            draw(on: view.map)
            view.fit(bounds(), animated: false)
        }
        if c.recenter != recenter {
            c.recenter = recenter
            view.fit(bounds(), animated: true)
        }
    }

    private func path(_ polygon: GeoPolygon) -> GMSMutablePath {
        let path = GMSMutablePath()
        polygon.outline.forEach { path.add($0) }
        return path
    }

    private func bounds() -> GMSCoordinateBounds {
        GMSCoordinateBounds(path: path(site.boundary))
    }

    private func draw(on map: GMSMapView) {
        map.clear()
        let accent = UIColor(named: "AccentColor") ?? .systemOrange

        let outline = GMSPolygon(path: path(site.boundary))
        outline.fillColor = accent.withAlphaComponent(0.12)
        outline.strokeColor = accent
        outline.strokeWidth = 2
        outline.map = map

        for zone in site.zones {
            let color: UIColor = zone.isOutdoor ? .systemYellow : .systemBlue
            let shape = GMSPolygon(path: path(zone.boundary))
            shape.fillColor = color.withAlphaComponent(0.22)
            shape.strokeColor = color
            shape.strokeWidth = 1
            shape.title = zone.name
            shape.isTappable = interactive
            shape.map = map
            if let center = SiteGeometry.center(of: zone.boundary) {
                let marker = GMSMarker(position: center)
                marker.title = zone.name
                marker.icon = GMSMarker.markerImage(with: color)
                marker.map = map
            }
        }

        if let center = SiteGeometry.center(of: site.boundary) {
            let marker = GMSMarker(position: center)
            marker.title = site.name
            marker.snippet = site.client
            marker.icon = GMSMarker.markerImage(with: accent)
            marker.map = map
        }
    }
}

/// Holds the map and fits the camera once it has a size: a fit asked for before layout,
/// while the map is still zero by zero, would zoom out to the whole world.
final class FittingMapView: UIView {
    let map: GMSMapView
    private var pending: (GMSCoordinateBounds, Bool)?

    init() {
        map = GMSMapView(options: GMSMapViewOptions())
        super.init(frame: .zero)
        map.translatesAutoresizingMaskIntoConstraints = false
        addSubview(map)
        NSLayoutConstraint.activate([
            map.leadingAnchor.constraint(equalTo: leadingAnchor),
            map.trailingAnchor.constraint(equalTo: trailingAnchor),
            map.topAnchor.constraint(equalTo: topAnchor),
            map.bottomAnchor.constraint(equalTo: bottomAnchor),
        ])
    }

    required init?(coder: NSCoder) { fatalError("init(coder:) is not used") }

    func fit(_ bounds: GMSCoordinateBounds, animated: Bool) {
        pending = (bounds, animated)
        setNeedsLayout()
    }

    override func layoutSubviews() {
        super.layoutSubviews()
        guard let (bounds, animated) = pending, self.bounds.width > 0, self.bounds.height > 0 else { return }
        pending = nil
        let update = GMSCameraUpdate.fit(bounds, withPadding: 32)
        if animated { map.animate(with: update) } else { map.moveCamera(update) }
    }
}
#endif

// MARK: Apple Maps (no Google key)

struct AppleSiteMap: View {
    let site: Site
    let interactive: Bool
    let recenter: Int
    @State private var camera: MapCameraPosition = .automatic

    var body: some View {
        Map(position: $camera, interactionModes: interactive ? .all : []) {
            MapPolygon(coordinates: site.boundary.outline)
                .foregroundStyle(Color.accentColor.opacity(0.12))
                .stroke(Color.accentColor, lineWidth: 2)
            ForEach(site.zones) { zone in
                MapPolygon(coordinates: zone.boundary.outline)
                    .foregroundStyle((zone.isOutdoor ? Color.yellow : Color.blue).opacity(0.22))
                    .stroke(zone.isOutdoor ? Color.yellow : Color.blue, lineWidth: 1)
                if let center = SiteGeometry.center(of: zone.boundary) {
                    Annotation(zone.name, coordinate: center, anchor: .center) { EmptyView() }
                }
            }
            if let center = SiteGeometry.center(of: site.boundary) {
                Marker(site.name, systemImage: "building.2.fill", coordinate: center)
                    .tint(Color.accentColor)
            }
            UserAnnotation()
        }
        .mapControls {
            if interactive {
                MapUserLocationButton()
                MapCompass()
            }
        }
        .onChange(of: site.id) { _, _ in camera = .automatic }
        .onChange(of: recenter) { _, _ in withAnimation { camera = .automatic } }
    }
}
