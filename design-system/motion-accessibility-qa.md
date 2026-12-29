# Motion, Accessibility & Visual QA

## Motion
Micro interactions 100–140ms; standard transitions 180–240ms; panels 240–320ms. Motion communicates state, never delays interaction. Respect `prefers-reduced-motion`. Provide visible success, failure, pending, disabled, and selected feedback.

## Accessibility
Use semantic controls and labels. Keep visible keyboard focus. Maintain readable contrast. Never encode state by color alone. Provide accessible names for icon-only controls. Use practical 44×44px touch targets. Ensure text scaling does not clip. Return focus after dialogs close. Prevent game shortcuts firing while a text field/modal is active.

## Visual QA loop
Run app → capture screenshots → inspect at 100% → test keyboard/mouse/touch → fix top three issues → capture again.
Viewports: 1440×900, 1280×720, 768×1024, 390×844, 360×800.

Score 1–5: hierarchy, pixel consistency, readability, spacing, token consistency, interaction feedback, responsiveness, accessibility, visual stability. Production-critical screens should score at least 4 in every category. No clipping, overlap, inaccessible primary action, or new console errors. Never claim screenshots were reviewed unless actually inspected.
