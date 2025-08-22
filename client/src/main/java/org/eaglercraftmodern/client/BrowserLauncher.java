package org.eaglercraftmodern.client;

/**
 * BrowserLauncher is the bootstrap entry for TeaVM.
 * This will initialize the Minecraft client in the browser.
 * 
 * TODO:
 *  - Wire up main loop and rendering
 *  - Load decompiled Minecraft 1.20.1 classes
 *  - Connect to WebSocket for multiplayer
 */
import org.teavm.jso.JSBody;
import org.teavm.jso.JSObject;
import org.teavm.jso.browser.Window;
import org.teavm.jso.dom.events.Event;
import org.teavm.jso.dom.events.KeyboardEvent;
import org.teavm.jso.dom.events.MouseEvent;
import org.teavm.jso.dom.html.HTMLCanvasElement;
import org.teavm.jso.dom.html.HTMLElement;
import org.teavm.jso.dom.html.HTMLDocument;
import org.teavm.jso.websocket.WebSocket;
import org.teavm.jso.typedarrays.Uint8Array;

import org.teavm.jso.JSBody;
import org.teavm.jso.JSObject;
import org.teavm.jso.browser.Window;
import org.teavm.jso.dom.events.Event;
import org.teavm.jso.dom.events.KeyboardEvent;
import org.teavm.jso.dom.html.HTMLCanvasElement;
import org.teavm.jso.dom.html.HTMLElement;
import org.teavm.jso.dom.html.HTMLDocument;
import org.teavm.jso.gl.webgl2.WebGL2RenderingContext;
import org.teavm.jso.typedarrays.Uint8Array;
import org.teavm.jso.websocket.WebSocket;

public class BrowserLauncher {
    private static WebSocket socket;

    public static void main(String[] args) {
        System.out.println("EaglerCraft Modern client loaded (WebGL2 bootstrap)");

        // Find or create #mc-canvas element
        HTMLElement container = HTMLDocument.current().getElementById("mc-canvas");
        if (container == null) {
            System.err.println("#mc-canvas element not found!");
            return;
        }

        // Create a canvas and append it to the container
        HTMLCanvasElement canvas = HTMLDocument.current().createElement("canvas").cast();
        canvas.setWidth(960);  // TODO: adjust as needed
        canvas.setHeight(540);
        canvas.setAttribute("style", "border:1px solid #222; display:block;");
        container.appendChild(canvas);

        // Try to get a WebGL2 context (typed)
        WebGL2RenderingContext gl = (WebGL2RenderingContext) canvas.getContext("webgl2");
        if (gl != null) {
            System.out.println("WebGL2 context initialized successfully.");
            // TODO: Integrate WebGL adapter and rendering loop here
            // TODO: Hook decompiled Minecraft code to WebGL backend

            // --- Launch decompiled Minecraft client main ---
            try {
                // TODO: Replace 'MinecraftClient' with actual decompiled main class
                MinecraftClient.main(new String[0]);
            } catch (Throwable t) {
                System.err.println("Exception in Minecraft main entry: " + t.getMessage());
                t.printStackTrace();
            }
        } else {
            System.err.println("WebGL2 not supported or initialization failed.");
        }

        // Keyboard events: listen at Window level
        Window.current().addEventListener("keydown", BrowserLauncher::onKeyDown);
        Window.current().addEventListener("keyup", BrowserLauncher::onKeyUp);

        // Mouse events: listen on canvas using addEventListener
        addMouseEventListener(canvas, "mousemove", BrowserLauncher::onMouseMove);

        // Networking stub: connect to WebSocket server
        String wsUrl = "ws://" + Window.current().getLocation().getHost() + "/ws";
        socket = WebSocket.create(wsUrl);
        socket.setBinaryType("arraybuffer");
        socket.onOpen(() -> System.out.println("WebSocket connected"));
        socket.onMessage(evt -> {
            JSObject data = evt.getData();
            // TODO: Handle incoming ArrayBuffer (Uint8Array) for packets
            System.out.println("Received packet (stub)");
        });
        socket.onClose(() -> System.out.println("WebSocket closed"));
        socket.onError(() -> System.err.println("WebSocket error"));

        // TODO: Further WebGL integration and Minecraft hooks
    }

    // Send Uint8Array buffer through WebSocket
    public static void sendPacket(Uint8Array arr) {
        if (socket != null && socket.getReadyState() == WebSocket.OPEN) {
            socket.send(arr.getBuffer());
        }
    }

    // Keyboard event handlers
    private static void onKeyDown(Event evt) {
        KeyboardEvent ke = (KeyboardEvent) evt;
        // TODO: Handle keydown (ke.getKey())
    }
    private static void onKeyUp(Event evt) {
        KeyboardEvent ke = (KeyboardEvent) evt;
        // TODO: Handle keyup (ke.getKey())
    }

    // Mouse event handler (example for mousemove)
    private static void onMouseMove(Event evt) {
        // TODO: Handle mousemove event (evt)
    }

    // Utility: register mouse event listener using JSO/JSBody
    @JSBody(params = { "canvas", "eventType", "callback" }, script =
            "canvas.addEventListener(eventType, callback);")
    private static native void addMouseEventListener(HTMLCanvasElement canvas, String eventType, JSObject callback);
});

        socket.onmessage(evt -> {
            System.out.println("WebSocket message received, len=" +
                    evt.getData().toString().length());
            // TODO: Pass packet to Minecraft network handler
        });

        socket.onerror(evt -> {
            System.err.println("WebSocket error: " + evt);
        });

        socket.onclose(evt -> {
            System.out.println("WebSocket closed.");
            // TODO: Cleanup and reconnect logic
        });

        // --- Input: Keyboard and Mouse stubs ---
        // Keyboard
        canvas.listenKeyDown(ev -> {
            KeyboardEvent kev = ev.cast();
            System.out.println("KeyDown: " + kev.getKey() + " (code=" + kev.getKeyCode() + ")");
            // TODO: Translate to Minecraft key input packet
        });

        canvas.listenKeyUp(ev -> {
            KeyboardEvent kev = ev.cast();
            System.out.println("KeyUp: " + kev.getKey() + " (code=" + kev.getKeyCode() + ")");
            // TODO: Translate to Minecraft key input packet
        });

        // Mouse
        canvas.listenMouseMove(ev -> {
            MouseEvent mev = ev.cast();
            System.out.println("MouseMove: (" + mev.getClientX() + "," + mev.getClientY() + ")");
            // TODO: Translate to Minecraft mouse move packet
        });

        canvas.listenClick(ev -> {
            MouseEvent mev = ev.cast();
            System.out.println("MouseClick: (" + mev.getClientX() + "," + mev.getClientY() + ")");
            // TODO: Translate to Minecraft mouse click packet
        });

        // TODO: Initialize further input handling and packet routing
    }

    /**
     * Stub for sending a packet to the server.
     * @param data Byte array to send (will be sent as ArrayBuffer)
     */
    public static void sendPacket(byte[] data) {
        if (socket != null && socket.getReadyState() == WebSocket.OPEN) {
            Uint8Array arr = Uint8Array.create(data.length);
            for (int i = 0; i < data.length; ++i) {
                arr.set(i, data[i]);
            }
            socket.send(arr);
            // TODO: Integrate with Minecraft's actual packet serialization
        } else {
            System.err.println("WebSocket not open; cannot send packet.");
        }
    }

    // Helper to access window.location.host via JSBody (TeaVM)
    @JSBody(script = "return window.location.host;")
    private static native String getHost();

    // --- Event Listener registration helpers (TeaVM JSO lacks addEventListener on Canvas directly) ---
    // Polyfill for addEventListener on canvas
    static {
        HTMLCanvasElement.class.getDeclaredMethods(); // ensure class loading
    }
    static {
        // No-op static block to ensure class initialization
    }
}

// Extension interface for TeaVM event binding (workaround)
interface CanvasEventListenerExt extends HTMLCanvasElement {
    @JSBody(params = { "callback" }, script = "this.addEventListener('keydown',callback);")
    void listenKeyDown(org.teavm.jso.JSConsumer<Event> callback);

    @JSBody(params = { "callback" }, script = "this.addEventListener('keyup',callback);")
    void listenKeyUp(org.teavm.jso.JSConsumer<Event> callback);

    @JSBody(params = { "callback" }, script = "this.addEventListener('mousemove',callback);")
    void listenMouseMove(org.teavm.jso.JSConsumer<Event> callback);

    @JSBody(params = { "callback" }, script = "this.addEventListener('click',callback);")
    void listenClick(org.teavm.jso.JSConsumer<Event> callback);
}

// Enable casting in code: HTMLCanvasElement canvas = ...; ((CanvasEventListenerExt)canvas).listenX(...);