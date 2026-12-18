import SwiftUI
import UIKit
import WebKit

// Drive the existing WKWebView field with SwiftUI's animation transactions.
// Only numeric presentation values cross this bridge, never the search text.
private final class SearchState: ObservableObject {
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

private struct FrameSink: UIViewRepresentable {
    let bridge: SearchBridge
    let revision: Int
    let values: [CGFloat]
    func makeUIView(context: Context) -> UIView { UIView() }
    func updateUIView(_ uiView: UIView, context: Context) {
        bridge.render(revision, values)
    }
}

private var motionHostKey: UInt8 = 0

private final class SearchBridge: NSObject, WKScriptMessageHandler {
    weak var web: WKWebView?
    let state = SearchState()
    private var pending: String?
    private var busy = false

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
    func render(_ revision: Int, _ values: [CGFloat]) {
        guard revision == state.revision else { return }
        pending = "window.techSearchFrame?.(\(revision),\(values))"
        flush()
    }
    private func flush() {
        guard !busy, let web = web, let script = pending else { return }
        pending = nil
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
}

private extension UIResponder {
    var nextController: UIViewController? {
        (self as? UIViewController) ?? next?.nextController
    }
}
