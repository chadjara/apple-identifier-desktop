import SwiftUI
import UIKit
import WebKit

// Drive the existing WKWebView field with SwiftUI's animation transactions.
// Only numeric presentation values cross this bridge, never the search text.
private final class SearchState: ObservableObject {
    @Published var pressToken = 0
    @Published var pressed = false
    @Published var icons: [Int:Int] = [:]
    @Published var focused = false
    @Published var warning = 0
    @Published var revision = 0
}

private struct Motion: View {
    @ObservedObject var state: SearchState
    let bridge: SearchBridge
    @Environment(\.accessibilityReduceMotion) private var reduce
    @State private var focus: CGFloat = 0

    var body: some View {
        WarningTrack(bridge: bridge, revision: state.revision, warning: state.warning,
                     reduced: reduce, focus: focus)
            .id(state.warning)
            .background(
                ZStack {
                    if state.pressToken > 0 {
                        DevicePress(bridge: bridge, token: state.pressToken,
                                    pressed: state.pressed, reduced: reduce)
                            .id(state.pressToken)
                    }
                    ForEach(state.icons.values.sorted(), id: \.self) { token in
                        FamilyPulse(bridge: bridge, token: token, reduced: reduce)
                    }
                }
            )
            .onAppear { focus = state.focused ? 1 : 0 }
            .onChange(of: state.focused) { active in
                withAnimation(reduce ? .easeOut(duration: 0.14) :
                    .spring(response: 0.36, dampingFraction: 0.86)) {
                    focus = active ? 1 : 0
                }
            }
    }
}

// A fresh identity resets the clock and cancels the preceding dismissal task.
// Focus stays in the parent so an edit never restarts the focus spring.
private struct WarningTrack: View {
    let bridge: SearchBridge
    let revision: Int
    let warning: Int
    let reduced: Bool
    let focus: CGFloat
    @State private var elapsed: CGFloat = 0
    @State private var label: CGFloat = 1

    var body: some View {
        Color.clear
            .modifier(Presentation(bridge: bridge, revision: revision,
                                   reduced: reduced, focus: focus, elapsed: elapsed, label: label))
            .task {
                guard warning != 0 else { return }
                withAnimation(.linear(duration: 1.4)) { elapsed = 1.4 }
                do { try await Task.sleep(nanoseconds: 10_000_000_000) }
                catch { return }
                guard !Task.isCancelled, bridge.state.warning == warning else { return }
                withAnimation(.easeOut(duration: 0.22)) { label = 0 }
            }
    }
}

private struct Presentation: AnimatableModifier {
    let bridge: SearchBridge
    let revision: Int
    let reduced: Bool
    var focus: CGFloat
    var elapsed: CGFloat
    var label: CGFloat
    var animatableData: AnimatablePair<CGFloat, AnimatablePair<CGFloat,CGFloat>> {
        get { .init(focus, .init(elapsed, label)) }
        set { focus = newValue.first; elapsed = newValue.second.first; label = newValue.second.second }
    }
    func body(content: Content) -> some View {
        let t = max(0, elapsed)
        let phase = min(t / 0.45, 1)
        let shake: CGFloat = reduced ? 0 : 5 * sin(phase * 6 * .pi) * (1 - phase)
        let pulse = max(0, min(t / 0.12, (0.95 - t) / 0.83, 1))
        let arrow = max(0, min(t / 0.18, (1.4 - t) / 0.2, 1))
        let scale: CGFloat = reduced ? 1 : 1 + 0.03 * focus
        let fade = min(1, t / 0.16)
        let values: [CGFloat] = [scale, shake, min(1,max(0,focus)), pulse,
                                 reduced ? 0 : arrow * arrow * (3 - 2 * arrow), label * fade * (2 - fade)]
        return content.background(FrameSink(bridge: bridge, revision: revision, values: values))
    }
}

// A new identity starts at full size, even if a different card is rebounding.
private struct DevicePress: View {
    let bridge: SearchBridge
    let token: Int
    let pressed: Bool
    let reduced: Bool
    @State private var scale: CGFloat = 1

    private func update(_ down: Bool) {
        let animation: Animation = down ? .easeOut(duration: 0.09)
            : .spring(response: 0.32, dampingFraction: 0.67)
        withAnimation(reduced ? nil : animation) { scale = down ? 0.88 : 1 }
    }

    var body: some View {
        Color.clear
            .modifier(PressPresentation(bridge: bridge, token: token, scale: reduced ? 1 : scale))
            .onAppear { update(pressed) }
            .onChange(of: pressed) { update($0) }
    }
}

private struct PressPresentation: AnimatableModifier {
    let bridge: SearchBridge
    let token: Int
    var scale: CGFloat
    var animatableData: CGFloat {
        get { scale }
        set { scale = newValue }
    }
    func body(content: Content) -> some View {
        content.background(FrameSink(bridge: bridge, revision: -token, values: [scale], icon: true))
    }
}

// Independent identities keep one row entering the viewport from restarting another.
private struct FamilyPulse: View {
    let bridge: SearchBridge
    let token: Int
    let reduced: Bool
    @State private var progress: CGFloat = 0

    var body: some View {
        Color.clear
            .modifier(IconPresentation(bridge: bridge, token: token,
                                       progress: reduced ? 1 : progress))
            .onAppear {
                withAnimation(.linear(duration: 0.68)) { progress = 1 }
            }
    }
}

private struct IconPresentation: AnimatableModifier {
    let bridge: SearchBridge
    let token: Int
    var progress: CGFloat
    var animatableData: CGFloat {
        get { progress }
        set { progress = newValue }
    }
    func body(content: Content) -> some View {
        let t = min(1, max(0, progress))
        let decay = (1 - t) * (1 - t)
        let scale = 1 + 0.12 * sin(3 * .pi * t) * decay
        let glow = sin(.pi * t) * (1 - t)
        return content.background(FrameSink(bridge: bridge, revision: token,
                                            values: [scale, glow], icon: true))
    }
}

private struct FrameSink: UIViewRepresentable {
    let bridge: SearchBridge
    let revision: Int
    let values: [CGFloat]
    var icon = false
    func makeUIView(context: Context) -> UIView { UIView() }
    func updateUIView(_ uiView: UIView, context: Context) {
        bridge.render(revision, values, icon: icon)
    }
}

private var motionHostKey: UInt8 = 0

private final class SearchBridge: NSObject, WKScriptMessageHandler {
    weak var web: WKWebView?
    let state = SearchState()
    private var pending: [Int:String] = [:]
    private var busy = false
    private let selection = UISelectionFeedbackGenerator()

    func attach(_ web: WKWebView) {
        self.web = web
        let controller = UIHostingController(rootView: Motion(state: state, bridge: self))
        // Retain the host even when Tauri is still attaching its root controller.
        objc_setAssociatedObject(web, &motionHostKey, controller, .OBJC_ASSOCIATION_RETAIN_NONATOMIC)
        web.nextController?.addChild(controller)
        controller.view.backgroundColor = .clear
        controller.view.frame = CGRect(x: 0, y: 0, width: 1, height: 1)
        controller.view.isUserInteractionEnabled = false
        controller.view.accessibilityElementsHidden = true
        web.addSubview(controller.view)
        if let parent = controller.parent { controller.didMove(toParent: parent) }
        web.configuration.userContentController.add(self, name: "searchMotion")
    }

    func userContentController(_ controller: WKUserContentController, didReceive message: WKScriptMessage) {
        guard message.frameInfo.isMainFrame, let data = message.body as? [String:Any],
              let revision = data["revision"] as? Int, let event = data["event"] as? String else { return }
        switch event {
        case "deviceDown":
            guard revision > 0 else { return }
            selection.prepare()
            state.pressToken = revision
            state.pressed = true
        case "deviceUp":
            if revision == state.pressToken { state.pressed = false }
        case "deviceSelected":
            selection.selectionChanged()
        case "family":
            guard let slot = data["slot"] as? Int, (0..<8).contains(slot), revision > 0 else { return }
            state.icons[slot] = revision
        case "focus", "blur": state.focused = event == "focus"
        case "clear":
            state.revision = revision
            state.warning = 0
        case "miss":
            guard revision == state.revision, state.warning != revision else { return }
            state.warning = revision
            UINotificationFeedbackGenerator().notificationOccurred(.warning)
        default: break
        }
    }

    // Coalesce frames when WebKit is busy instead of queuing stale motion.
    func render(_ revision: Int, _ values: [CGFloat], icon: Bool) {
        if icon && revision < 0 {
            guard revision == -state.pressToken else { return }
            pending[-1] = "window.techPressFrame?.(\(-revision),\(values[0]))"
        } else if icon {
            pending[revision] = "window.techFamilyFrame?.(\(revision),\(values))"
        } else {
            guard revision == state.revision else { return }
            pending[0] = "window.techSearchFrame?.(\(revision),\(values))"
        }
        flush()
    }
    private func flush() {
        guard !busy, let web = web, !pending.isEmpty else { return }
        let script = pending.values.joined(separator: ";")
        pending.removeAll(keepingCapacity: true)
        busy = true
        web.evaluateJavaScript(script) { [weak self] _, _ in
            self?.busy = false
            self?.flush()
        }
    }
}

@_cdecl("tech_search_install")
public func installSearch(_ pointer: UnsafeMutableRawPointer) {
    let web = Unmanaged<WKWebView>.fromOpaque(pointer).takeUnretainedValue()
    SearchBridge().attach(web)
    AppearanceBridge().attach(web)
}

extension UIResponder {
    var nextController: UIViewController? {
        (self as? UIViewController) ?? next?.nextController
    }
}
