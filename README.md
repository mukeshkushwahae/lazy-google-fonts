# Lazy Google Fonts

Lazy Google Fonts is a lightweight, dependency-free JavaScript plugin that loads Google Fonts without blocking page rendering, helping improve PageSpeed Insights scores and Core Web Vitals.

It works as a pure JavaScript solution with support for automatic font detection, manual and builder-based configuration, multiple lazy-loading strategies, and safe CDN usage across static sites, WordPress, and Blogger.

## Features

- Pure JavaScript (no build tools, no dependencies)
- Auto-detect existing Google Fonts
- Manual Google Font URL loading
- Font builder (family, weights, display)
- Multiple lazy-loading strategies
- Network-aware loading (slow connections)
- Visibility-aware loading (background tabs)
- LocalStorage cache with expiry
- Zero render-blocking CSS
- Safe for CDN, WordPress, and Blogger
- SPA / re-initialization safe

## Project Structure

```text
lazy-google-fonts/
├── src/
│   └── lazy-google-fonts.js
├── dist/
│   ├── lazy-google-fonts.js
│   └── lazy-google-fonts.min.js
├── examples/
│   ├── auto.html
│   ├── manual.html
│   ├── builder.html
│   ├── hybrid.html
│   ├── advanced.html
│   └── index.html
├── LICENSE.md
└── README.md
```

## Installation

### CDN (Recommended)

```html
<script src="https://cdn.jsdelivr.net/gh/mukeshkushwahae/lazy-google-fonts@main/dist/lazy-google-fonts.min.js"></script>
```

### Local

```html
<script src="dist/lazy-google-fonts.min.js"></script>
```

## Basic Usage (Auto Detect)

```html
<script>
  LazyGoogleFonts.init({
    mode: "auto"
  });
</script>
```

## Manual Mode

```html
<script>
  LazyGoogleFonts.init({
    mode: "manual",
    manualFonts: [
      "https://fonts.googleapis.com/css2?family=Poppins:wght@400;600&display=swap"
    ]
  });
</script>
```

## Builder Mode

```html
<script>
  LazyGoogleFonts.init({
    mode: "builder",
    builderFonts: [
      {
        family: "Poppins",
        weights: [300, 400, 600],
        display: "swap"
      }
    ]
  });
</script>
```

## Hybrid Mode

```html
<script>
  LazyGoogleFonts.init({
    mode: "hybrid",
    // manualFonts: [
    //   "https://fonts.googleapis.com/css2?family=Inter:wght@400;600&display=swap"
    // ],
    builderFonts: [
      {
        family: "Poppins",
        weights: [400, 600],
        display: "swap"
      }
    ],
    strategy: {
      type: "viewport",
      viewportMargin: "300px"
    }
  });
</script>
```

## Advanced Configuration

```html
<script>
  LazyGoogleFonts.init({
    mode: "builder",
  
    builderFonts: [
      {
        family: "Poppins",
        weights: [300, 400, 600],
        display: "swap"
      }
    ],
  
    strategy: {
      type: "viewport",
      viewportMargin: "400px",
      // events: ["scroll", "click"]
    },
  
    cache: true,
    cacheDays: 7,
    debug: true
  });
</script>
```

## Loading Strategies

| Strategy      | Description |
|---------------|-------------|
| instant       | Load immediately |
| interaction   | Load on user interaction |
| viewport      | Load near viewport |
| idle          | Load when browser is idle |
| timeout       | Load after delay |

## Performance Benefits

- Removes render-blocking font requests
- Improves FCP and LCP
- Helps achieve better PageSpeed scores

## License

MIT License © [Mukesh Kushwaha](https://github.com/mukeshkushwahae)
