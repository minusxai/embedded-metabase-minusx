## Embedded Metabase + MinusX Example

> **Live Demo**: [https://embed-demo.minusx.ai](https://embed-demo.minusx.ai)

This repo demonstrates how to add MinusX support to an application that embeds Metabase dashboards and questions. The proxy server handles injecting the MinusX js and custom css into the Metabase iFrame. With that, MinusX just works exactly like it does in the browser extension.

![app.png](./imgs/app.png)
![app2.png](./imgs/app2.png)

## Setup

Follow these steps to set up and run the embedded Metabase + MinusX application:

### 1. Install Dependencies

Run:

```sh
npm install
```

### 2. Environment Configuration

Create a `.env` file in the root directory with the following variables:

```env
# A dashboard path which you wish to embed. Example: /dashboard/1-e-commerce-insights
METABASE_DASHBOARD_PATH=your_dashboard_path

# An editor path which you wish to embed. Can be sql or mbql Example: /question/139-demo-mbql/notebook
METABASE_EDITOR_PATH=your_editor_path #Example: /question/139-demo-mbql/notebook

# Proxy Configuration
TARGET=https://your-metabase-instance.com
EXTENSION_TARGET=https://web.minusxapi.com/extension-build
EMBED_HOST=http://localhost:9090
```

### 3. Run Proxy Server
Start the proxy server that handles:
- **a.** Injecting MinusX into Metabase
- **b.** Serving Custom CSS

```sh
npm run proxy
```

### 4. Run Main Server
Start the application server. Sign in to the configured Metabase instance with your own account.

```sh
npm run server
```

### 5. Customize CSS (Optional)
Customize the appearance by modifying the `custom.css` file. This file contains styling for the MinusX integration and can be customized with your branding and theming preferences.

You can customize the appearance by modifying the `custom.css` file. This file is served when `/minusx.css` is requested, allowing you to:

- Override default styles
- Define custom CSS variables (like the minusxGreen color palette)
- Apply custom branding and theming

The current `custom.css` includes CSS variables for a custom color palette:

```css
:root {
  --chakra-colors-minusxGreen-50: #ebf8ff;
  --chakra-colors-minusxGreen-100: #bee3f8;
  /* ... more color variables ... */
}
```

## Development Mode

Start the proxy server in MX dev mode to run minusx locally. You'll need a minusx repo in the parent folder and running in dev mode for this to work.

```sh
npm run proxy-mxdev
```

Visit [http://localhost:9090](http://localhost:9090)

## API Endpoints

The application provides the following endpoints:

- **`/analytics`** - Main dashboard view (embeds the configured dashboard path)
- **`/editor`** - Question builder interface (embeds the configured editor path)  
- **`/question?hash=<hash>`** - Direct question viewer (loads `/question#<hash>` from Metabase without authentication)

Example: `http://localhost:9090/question?hash=abc123` will load `http://localhost:9091/question#abc123`

## Architecture

This application consists of two main components that work together to provide MinusX integration with embedded Metabase:

### **server.js** (port 9090) - Main Application Server
The main application server serves as your primary application interface and handles:

- **User Interface**: Provides a custom dashboard UI with sidebar navigation for switching between Metabase dashboards and question builders

### **proxy.js** (port 9091) - Proxy Server
The proxy server acts as an intelligent middleware between your application and Metabase, handling:

- **MinusX JavaScript Injection**: Automatically injects the MinusX content script (`/contentScript.bundle.js`) into all Metabase HTML pages, enabling the MinusX side panel functionality
- **Custom CSS Serving**: Serves your custom CSS file at `/minusx.css` endpoint, allowing you to customize the MinusX interface appearance and branding
- **Asset Proxying**: Routes MinusX extension assets (JS bundles, CSS, SVG files) either from the production CDN (`web.minusxapi.com`) or from local filesystem in development mode
- **Content Security Policy (CSP) Modification**: Dynamically updates Metabase's CSP headers to allow MinusX frame sources, ensuring the MinusX side panel can load properly
- **Transparent Proxying**: Forwards all other requests to your Metabase instance while intercepting and modifying responses as needed

### Authentication

The demo displays the configured Metabase instance in an iframe. Each viewer signs in through the normal application login flows. The demo server requires no signing credentials.

## Request limits

The demo server and the proxy each accept 300 requests per minute per client.
This includes page assets, API calls and requests with cookies. Further requests
receive HTTP 429 with a `Retry-After` header. Each running process counts its own
requests. IPv6 clients share a counter within a /56 prefix.

By default the client address is the direct connection peer. Behind a reverse
proxy, set `TRUSTED_PROXY_CIDRS` to the exact addresses or CIDRs of your proxy
hops on both services. Configure the ingress proxy to overwrite or append the
observed client address to `X-Forwarded-For`. Only list networks you control.
With the default setting, clients behind one proxy share that proxy's allowance.
