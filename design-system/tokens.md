# Design Tokens

Use these CSS variables as the source of truth:

```css
:root {
  --bond-bg-0:#090d13; --bond-bg-1:#101722; --bond-bg-2:#172231;
  --bond-surface-1:#202c3b; --bond-surface-2:#2b3949;
  --bond-border:#536171; --bond-border-strong:#8d7950;
  --bond-text-primary:#f2ead8; --bond-text-secondary:#b9b5a9;
  --bond-text-muted:#858b91; --bond-text-inverse:#11151b;
  --bond-gold:#d5ad5b; --bond-gold-bright:#f1d28a;
  --bond-teal:#55c5bd; --bond-arcane:#8f83df;
  --bond-health:#d85b5b; --bond-mana:#579fe0; --bond-stamina:#70b879;
  --bond-warning:#e4a84f; --bond-danger:#e05252; --bond-success:#70b879;
  --bond-space-1:4px; --bond-space-2:8px; --bond-space-3:12px;
  --bond-space-4:16px; --bond-space-5:20px; --bond-space-6:24px;
  --bond-space-8:32px; --bond-space-10:40px; --bond-space-12:48px;
  --bond-radius-sm:4px; --bond-radius-md:8px; --bond-radius-lg:12px;
  --bond-shadow-panel:0 8px 28px rgba(0,0,0,.38);
  --bond-shadow-raised:0 3px 0 rgba(0,0,0,.42),0 8px 18px rgba(0,0,0,.24);
  --bond-glow-gold:0 0 12px rgba(213,173,91,.18);
  --bond-motion-fast:120ms; --bond-motion-normal:200ms; --bond-motion-slow:320ms;
  --bond-ease:cubic-bezier(.2,.7,.2,1);
}
```

Use gold for emphasis, not every border. Pair status colors with labels/icons/shapes. Prefer 4px spacing increments. Avoid pure black for large surfaces. Keep contrast high over textures.
