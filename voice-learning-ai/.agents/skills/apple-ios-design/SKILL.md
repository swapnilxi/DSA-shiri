---
name: apple-ios-design
description: >-
  Apple Human Interface Guidelines (HIG) design skill. Covers iOS/iPadOS UI
  patterns, SwiftUI best practices, SF Symbols, Dynamic Type, haptics, gesture
  system, navigation models, accessibility (VoiceOver, Dynamic Type, Reduce
  Motion), and design principles directly from Apple's HIG. Activate when
  designing, reviewing, or building any iOS/iPadOS/macOS/watchOS/visionOS app UI.
---

# Apple iOS Design — Human Interface Guidelines

The definitive reference for building native Apple platform UIs that feel at home
on iOS. All guidance is sourced from Apple's HIG (developer.apple.com/design).

---

## Core Apple Design Principles

| Principle | What it means in practice |
|---|---|
| **Aesthetic integrity** | UI fits the app's purpose — a productivity app is calm, a game is expressive |
| **Consistency** | Use system controls so users already know how they work |
| **Direct manipulation** | Let users touch content directly, not operate abstract controls |
| **Feedback** | Every action gets a visual, audio, or haptic response |
| **Metaphors** | UI elements suggest real-world interactions (sheets slide up, alerts interrupt) |
| **User control** | Users initiate, cancel, and reverse; app never acts without permission |

---

## Typography — Dynamic Type

Always support Dynamic Type. Never hardcode font sizes.

### SwiftUI system fonts
```swift
Text("Title")       .font(.largeTitle)   // 34pt default
Text("Heading")     .font(.title)        // 28pt
Text("Title 2")     .font(.title2)       // 22pt
Text("Title 3")     .font(.title3)       // 20pt
Text("Headline")    .font(.headline)     // 17pt semibold
Text("Body")        .font(.body)         // 17pt
Text("Callout")     .font(.callout)      // 16pt
Text("Subheadline") .font(.subheadline)  // 15pt
Text("Footnote")    .font(.footnote)     // 13pt
Text("Caption")     .font(.caption)      // 12pt
Text("Caption 2")   .font(.caption2)     // 11pt
```

### Weight modifiers
```swift
.font(.body.weight(.semibold))
.fontWeight(.bold)
.fontDesign(.rounded)   // SF Pro Rounded — friendly, approachable
.fontDesign(.monospaced) // SF Mono — code, numbers
```

### Rules
- ✅ Always use `.body` or above for primary content
- ✅ Minimum legible size: `.caption2` (11pt) — only for truly secondary info
- ✅ Use `.fontWeight(.semibold)` for emphasis inside body text
- ❌ Never use `Font.system(size: 14)` without `.weight()` and size class adaptations
- ❌ Never ignore `.accessibilityLargeContentViewerEnabled` for large-type users

---

## Color System

### System Colors (always adaptive — light/dark automatic)
```swift
// Semantic — use these, never raw hex
Color.primary          // main text
Color.secondary        // secondary text
Color.tertiary         // placeholder, disabled
Color.quaternary       // faintest text layer

// Accent
Color.accentColor      // app tint — set in Asset Catalog

// System backgrounds (layered model)
Color(uiColor: .systemBackground)        // base layer
Color(uiColor: .secondarySystemBackground) // cards
Color(uiColor: .tertiarySystemBackground)  // grouped sections

// System fills (for controls in content)
Color(uiColor: .systemFill)
Color(uiColor: .secondarySystemFill)
Color(uiColor: .tertiarySystemFill)
Color(uiColor: .quaternarySystemFill)

// Grouped backgrounds (settings-style layout)
Color(uiColor: .systemGroupedBackground)
Color(uiColor: .secondarySystemGroupedBackground)
Color(uiColor: .tertiarySystemGroupedBackground)
```

### System Semantic Colors
```swift
Color(uiColor: .systemRed)
Color(uiColor: .systemOrange)
Color(uiColor: .systemYellow)
Color(uiColor: .systemGreen)
Color(uiColor: .systemMint)
Color(uiColor: .systemTeal)
Color(uiColor: .systemCyan)
Color(uiColor: .systemBlue)
Color(uiColor: .systemIndigo)
Color(uiColor: .systemPurple)
Color(uiColor: .systemPink)
Color(uiColor: .systemBrown)

// Grays
Color(uiColor: .systemGray)   // through .systemGray6
```

### Rules
- ✅ Always pair with dark mode — test both
- ✅ Use semantic colors (`.systemBlue`) not raw hex
- ✅ Check contrast: 4.5:1 for normal text, 3:1 for large text (WCAG AA)
- ✅ Use `Color.accentColor` for primary interactive elements
- ❌ Never hardcode `Color(hex: "#007AFF")` — it won't adapt to dark mode

---

## SF Symbols

Apple's icon system — 6,000+ symbols, all weight- and size-adaptive.

### Basic usage
```swift
Image(systemName: "star.fill")
Image(systemName: "arrow.right.circle.fill")
Image(systemName: "mic.fill")
Image(systemName: "waveform")
Image(systemName: "brain.head.profile")
```

### Rendering modes
```swift
// Monochrome (default) — single color
Image(systemName: "star.fill")
  .foregroundStyle(.yellow)

// Hierarchical — multi-layer with opacity
Image(systemName: "star.fill")
  .symbolRenderingMode(.hierarchical)
  .foregroundStyle(.yellow)

// Palette — full color control per layer
Image(systemName: "star.fill")
  .symbolRenderingMode(.palette)
  .foregroundStyle(.yellow, .orange)

// Multicolor — symbol's built-in colors
Image(systemName: "star.fill")
  .symbolRenderingMode(.multicolor)
```

### Variable value (animated progress, signal strength)
```swift
Image(systemName: "speaker.wave.3.fill", variableValue: 0.7)
Image(systemName: "wifi", variableValue: signalStrength)
```

### Symbol effects (iOS 17+)
```swift
Image(systemName: "bell.fill")
  .symbolEffect(.bounce, value: notificationCount)
  .symbolEffect(.pulse)
  .symbolEffect(.variableColor)
```

### Weight matching
```swift
// Always match symbol weight to text weight
Label("Send", systemImage: "paperplane.fill")
  .fontWeight(.semibold)   // both text and symbol adapt
```

### Popular symbols for learning/education apps
```
brain.head.profile       — AI, intelligence
books.vertical.fill      — library, study
pencil.and.paper         — practice, notes
mic.fill                 — voice, recording
waveform                 — audio, voice analysis
chart.bar.fill           — progress, stats
checkmark.circle.fill    — correct, complete
xmark.circle.fill        — incorrect, error
star.fill                — favourite, achievement
trophy.fill              — achievement, success
flame.fill               — streak
clock.fill               — timer
arrow.triangle.2.circlepath — repeat, retry
lightbulb.fill           — hint, idea
questionmark.circle.fill — unknown, help
graduationcap.fill       — learning, education
```

---

## Navigation Patterns

### Navigation Stack (push/pop — most common)
```swift
NavigationStack {
  List(items) { item in
    NavigationLink(value: item) {
      ItemRow(item: item)
    }
  }
  .navigationTitle("Questions")
  .navigationBarTitleDisplayMode(.large)  // or .inline
  .navigationDestination(for: Item.self) { item in
    ItemDetailView(item: item)
  }
}
```

### Tab Bar (top-level sections)
```swift
TabView(selection: $selectedTab) {
  DashboardView()
    .tabItem { Label("Home", systemImage: "house.fill") }
    .tag(Tab.home)
  PracticeView()
    .tabItem { Label("Practice", systemImage: "dumbbell.fill") }
    .tag(Tab.practice)
  ProfileView()
    .tabItem { Label("Profile", systemImage: "person.fill") }
    .tag(Tab.profile)
}
// Max 5 tabs. Use overflow menu (More) for 6+
```

### Sheet / Modal
```swift
// Use sheets for tasks — user initiated, can dismiss
.sheet(isPresented: $showingSettings) {
  SettingsView()
    .presentationDetents([.medium, .large])  // iOS 16+
    .presentationDragIndicator(.visible)
    .presentationCornerRadius(20)            // iOS 16+
}

// Use fullScreenCover for immersive experiences
.fullScreenCover(isPresented: $showingInterview) {
  InterviewView()
}
```

### Alert (destructive confirmation)
```swift
.alert("End Session?", isPresented: $showingAlert) {
  Button("End Session", role: .destructive) { endSession() }
  Button("Cancel", role: .cancel) { }
} message: {
  Text("Your progress so far has been saved.")
}
```

### Context Menu (long press)
```swift
.contextMenu {
  Button { shareQuestion() } label: {
    Label("Share", systemImage: "square.and.arrow.up")
  }
  Button(role: .destructive) { deleteQuestion() } label: {
    Label("Delete", systemImage: "trash")
  }
}
```

---

## Lists & Collections

### List (table view equivalent)
```swift
List {
  Section("Easy") {
    ForEach(easyQuestions) { q in
      QuestionRow(question: q)
        .swipeActions(edge: .trailing) {
          Button(role: .destructive) { delete(q) } label: {
            Label("Delete", systemImage: "trash")
          }
          Button { bookmark(q) } label: {
            Label("Bookmark", systemImage: "bookmark")
          }
          .tint(.orange)
        }
    }
  }
}
.listStyle(.insetGrouped)  // most common for content
// .plain / .grouped / .inset / .sidebar
```

### LazyVGrid / LazyHGrid
```swift
let columns = [GridItem(.adaptive(minimum: 160), spacing: 12)]

ScrollView {
  LazyVGrid(columns: columns, spacing: 12) {
    ForEach(cards) { card in
      CardView(card: card)
    }
  }
  .padding(.horizontal)
}
```

---

## Controls

### Button styles (native look)
```swift
Button("Start Interview") { start() }
  .buttonStyle(.borderedProminent)   // filled — primary action
  .controlSize(.large)

Button("Cancel") { cancel() }
  .buttonStyle(.bordered)            // outline — secondary
  .controlSize(.regular)

Button("Skip") { skip() }
  .buttonStyle(.plain)               // text only

// Destructive
Button("Delete", role: .destructive) { delete() }
  .buttonStyle(.borderedProminent)
```

### Toggle / Switch
```swift
Toggle("Follow-up Mode", isOn: $followUpMode)
  .tint(.green)   // custom tint for the thumb track
```

### Picker
```swift
Picker("Difficulty", selection: $difficulty) {
  Text("Easy").tag("Easy")
  Text("Medium").tag("Medium")
  Text("Hard").tag("Hard")
}
.pickerStyle(.segmented)   // or .menu, .wheel, .navigationLink
```

### Slider
```swift
Slider(value: $speed, in: 0.5...2.0, step: 0.25) {
  Text("Speed")
} minimumValueLabel: {
  Text("0.5×")
} maximumValueLabel: {
  Text("2×")
}
.tint(.blue)
```

### Stepper
```swift
Stepper("Questions: \(count)", value: $count, in: 1...20)
```

---

## Gestures

```swift
// Tap
.onTapGesture { handleTap() }
.onTapGesture(count: 2) { handleDoubleTap() }

// Long press — reveal hidden actions
.onLongPressGesture(minimumDuration: 0.5) { showContextMenu() }

// Drag — sortable lists, pan
.gesture(
  DragGesture()
    .onChanged { value in offset = value.translation }
    .onEnded   { value in finalizeDrag(value) }
)

// Swipe (custom — prefer .swipeActions on List rows)
.gesture(
  DragGesture(minimumDistance: 20, coordinateSpace: .local)
    .onEnded { value in
      if value.translation.width < -50 { swipeLeft() }
      if value.translation.width >  50 { swipeRight() }
    }
)

// Pinch / Magnify
.gesture(MagnificationGesture().onChanged { scale = $0 })

// Rotation
.gesture(RotationGesture().onChanged { angle = $0 })

// Simultaneous gestures
.simultaneousGesture(TapGesture().onEnded { _ in })
```

---

## Haptics

Always pair visual feedback with haptics for important interactions.

```swift
import UIKit

// Impact (physical collision feel)
let impact = UIImpactFeedbackGenerator(style: .light)   // button tap
let impact = UIImpactFeedbackGenerator(style: .medium)  // selection confirmed
let impact = UIImpactFeedbackGenerator(style: .heavy)   // destructive action
let impact = UIImpactFeedbackGenerator(style: .soft)    // subtle nudge
let impact = UIImpactFeedbackGenerator(style: .rigid)   // hard stop
impact.impactOccurred()

// Notification (outcome feedback)
let notify = UINotificationFeedbackGenerator()
notify.notificationOccurred(.success)   // task completed ✅
notify.notificationOccurred(.warning)   // caution ⚠️
notify.notificationOccurred(.error)     // failure ❌

// Selection (scrubbing through options)
let selection = UISelectionFeedbackGenerator()
selection.selectionChanged()   // while sliding, picking

// SwiftUI Core Haptics
.sensoryFeedback(.success, trigger: completedTask)
.sensoryFeedback(.error,   trigger: failedTask)
.sensoryFeedback(.impact,  trigger: buttonPressed)
```

### When to use haptics
| Interaction | Haptic |
|---|---|
| Button tap | `.light` impact |
| Destructive action confirm | `.heavy` impact |
| Task success | `.success` notification |
| Error | `.error` notification |
| Toggle switch | `.medium` impact |
| Scrubbing a slider | `.selectionChanged` |
| Pull-to-refresh | `.impact(.medium)` |
| Long press trigger | `.impact(.rigid)` |

---

## Animations

### Spring animations (Apple's default feel)
```swift
// Most common — snappy, responsive
withAnimation(.spring(response: 0.3, dampingFraction: 0.7)) {
  isExpanded.toggle()
}

// Smooth, gentle
withAnimation(.spring(response: 0.5, dampingFraction: 0.85)) {
  showDetail = true
}

// Bouncy (fun, gamified UIs)
withAnimation(.spring(response: 0.4, dampingFraction: 0.5)) {
  xpGained = true
}

// Shorthand (iOS 17+)
withAnimation(.bouncy) { ... }
withAnimation(.smooth) { ... }
withAnimation(.snappy) { ... }
```

### Transitions
```swift
// Slide in from bottom (sheets, cards)
.transition(.move(edge: .bottom).combined(with: .opacity))

// Scale + fade (alerts, popovers)
.transition(.scale(scale: 0.9).combined(with: .opacity))

// Asymmetric (enter/exit different)
.transition(.asymmetric(
  insertion:  .move(edge: .trailing).combined(with: .opacity),
  removal:    .move(edge: .leading).combined(with: .opacity)
))
```

### matchedGeometryEffect (hero animations)
```swift
@Namespace var namespace

// Source view
Image(card.image)
  .matchedGeometryEffect(id: card.id, in: namespace)

// Destination view (expanded)
Image(card.image)
  .matchedGeometryEffect(id: card.id, in: namespace)
```

### Respect Reduce Motion
```swift
@Environment(\.accessibilityReduceMotion) var reduceMotion

withAnimation(reduceMotion ? .none : .spring(response: 0.3)) {
  isExpanded.toggle()
}
```

---

## Accessibility

### VoiceOver
```swift
Text("87/100")
  .accessibilityLabel("Score: 87 out of 100")

Button { record() } label: { Image(systemName: "mic.fill") }
  .accessibilityLabel("Start recording your answer")
  .accessibilityHint("Double-tap to begin recording")

// Hide decorative elements
Image("background-wave")
  .accessibilityHidden(true)

// Group related elements
VStack {
  Text(question.title)
  Text(question.difficulty)
}
.accessibilityElement(children: .combine)

// Custom actions
.accessibilityAction(named: "Bookmark") { bookmark() }
```

### Dynamic Type (always support)
```swift
// Good — scales automatically
Text("Your Answer").font(.headline)

// If you must constrain (rare)
Text(longLabel)
  .lineLimit(2)
  .minimumScaleFactor(0.75)  // allow up to 25% shrink before truncating
```

### Color + contrast
```swift
// Never convey info by color alone — pair with shape/text
HStack {
  Circle().fill(isCorrect ? Color.green : Color.red)
    .frame(width: 8, height: 8)
  Text(isCorrect ? "Correct" : "Incorrect")
}
```

### Focus management
```swift
@AccessibilityFocusState private var isFocused: Bool

TextField("Answer", text: $answer)
  .accessibilityFocused($isFocused)
  .onAppear { isFocused = true }   // auto-focus first field
```

---

## Layout System

### Safe Areas — always respect
```swift
// Use safeAreaInset for custom bottom bars
.safeAreaInset(edge: .bottom) {
  RecordingBar()
    .background(.ultraThinMaterial)
}

// Ignore for full-bleed backgrounds only
.ignoresSafeArea(.all, edges: .top)  // behind nav bar

// Padding that respects safe area
.padding(.bottom, geometry.safeAreaInsets.bottom)
```

### GeometryReader (use sparingly)
```swift
// Only when you truly need exact measurements
GeometryReader { proxy in
  WaveformView(width: proxy.size.width)
}
// Alternative: use .frame(maxWidth: .infinity) first
```

### Size classes (iPad adaptation)
```swift
@Environment(\.horizontalSizeClass) var hSizeClass
@Environment(\.verticalSizeClass) var vSizeClass

if hSizeClass == .regular {
  // iPad: show sidebar + detail side-by-side
  NavigationSplitView { ... } detail: { ... }
} else {
  // iPhone: stack navigation
  NavigationStack { ... }
}
```

---

## Materials & Visual Effects (iOS 15+)

```swift
// Blur backgrounds (use on overlaid elements)
.background(.ultraThinMaterial)   // most transparent
.background(.thinMaterial)
.background(.regularMaterial)     // most common for sheets
.background(.thickMaterial)
.background(.ultraThickMaterial)  // least transparent

// Vibrancy (text on material)
Text("Status").foregroundStyle(.secondary)   // adapts to material

// Shader effects (iOS 17+)
.visualEffect { content, geometry in
  content.hueRotation(.degrees(geometry.frame(in: .global).minY / 10))
}
```

---

## Common UI Patterns for Learning Apps

### Question Card
```swift
VStack(alignment: .leading, spacing: 12) {
  HStack {
    Label(question.topic, systemImage: "tag.fill")
      .font(.caption.weight(.medium))
      .foregroundStyle(.secondary)
    Spacer()
    DifficultyBadge(difficulty: question.difficulty)
  }

  Text(question.text)
    .font(.body)
    .foregroundStyle(.primary)

  HStack {
    Label(question.company, systemImage: "building.2")
      .font(.caption2)
      .foregroundStyle(.tertiary)
    Spacer()
    BookmarkButton(isBookmarked: $isBookmarked)
  }
}
.padding()
.background(.secondarySystemGroupedBackground)
.clipShape(RoundedRectangle(cornerRadius: 16, style: .continuous))
```

### Score Ring
```swift
ZStack {
  Circle()
    .stroke(.quaternarySystemFill, lineWidth: 8)
  Circle()
    .trim(from: 0, to: score / 100)
    .stroke(
      AngularGradient(colors: [.blue, .purple], center: .center),
      style: StrokeStyle(lineWidth: 8, lineCap: .round)
    )
    .rotationEffect(.degrees(-90))
    .animation(.spring(response: 1.0, dampingFraction: 0.7), value: score)
  VStack(spacing: 2) {
    Text("\(Int(score))")
      .font(.title.weight(.bold))
      .contentTransition(.numericText())
    Text("/ 100")
      .font(.caption)
      .foregroundStyle(.secondary)
  }
}
.frame(width: 100, height: 100)
```

### Recording Mic Button
```swift
Button {
  isRecording ? stopRecording() : startRecording()
} label: {
  ZStack {
    if isRecording {
      Circle()
        .fill(.red.opacity(0.2))
        .scaleEffect(pulseScale)
        .onAppear {
          withAnimation(.easeInOut(duration: 1).repeatForever()) {
            pulseScale = 1.4
          }
        }
    }
    Circle()
      .fill(isRecording ? .red : .blue)
      .frame(width: 72, height: 72)
      .overlay {
        Image(systemName: isRecording ? "stop.fill" : "mic.fill")
          .font(.title2.weight(.semibold))
          .foregroundStyle(.white)
          .symbolEffect(.bounce, value: isRecording)
      }
  }
}
.sensoryFeedback(.impact, trigger: isRecording)
```

---

## HIG Checklist — Before Shipping Any Screen

- [ ] Works in both Light and Dark mode
- [ ] Supports all Dynamic Type sizes (xSmall → AX5)
- [ ] VoiceOver reads all content logically
- [ ] Respects Reduce Motion (`@Environment(\.accessibilityReduceMotion)`)
- [ ] No hardcoded colors — all from system/semantic palette
- [ ] All tap targets ≥ 44 × 44 pt
- [ ] Safe areas respected (notch, home indicator, Dynamic Island)
- [ ] Haptics on all primary actions
- [ ] Loading, empty, and error states all handled
- [ ] Keyboard avoidance works (forms, chat inputs)
- [ ] Runs on iPhone SE (smallest) and iPhone Pro Max (largest)
- [ ] Portrait + landscape if applicable
- [ ] iPad adaptation with size classes

---

## Resources

| Resource | URL |
|---|---|
| Apple HIG | developer.apple.com/design/human-interface-guidelines |
| SF Symbols browser | developer.apple.com/sf-symbols |
| Apple Design Resources (Figma/Sketch) | developer.apple.com/design/resources |
| SwiftUI docs | developer.apple.com/documentation/swiftui |
| WWDC sessions | developer.apple.com/videos |
