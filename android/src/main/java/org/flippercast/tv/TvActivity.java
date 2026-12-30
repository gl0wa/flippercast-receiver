package org.flippercast.tv;

import android.app.Activity;
import android.content.Intent;
import android.graphics.Bitmap;
import android.graphics.Color;
import android.hardware.input.InputManager;
import android.net.*;
import android.os.*;
import android.view.*;
import android.widget.*;
import com.google.gson.JsonObject;
import com.google.zxing.BarcodeFormat;
import com.google.zxing.common.BitMatrix;
import com.google.zxing.qrcode.QRCodeWriter;
import java.io.IOException;
import java.net.Inet4Address;
import java.util.Objects;

public final class TvActivity extends Activity {
    private record Lan(Network network, Inet4Address address) {}
    private final Handler main = new Handler(Looper.getMainLooper());
    private Renderer renderer;
    private Controls controls;
    private Player player;
    private Bridge bridge;
    private Lan lan;
    private LanServer server;
    private PairingDiscovery discovery;
    private boolean running, resumed, singleNetwork;
    private String state;
    private LinearLayout overlay;
    private ImageView image;
    private TextView heading, info, actions;
    private String shownCode, comparison;
    private boolean holding;
    private Bridge.Stream offer;
    private long offerUntil;

    @Override protected void onCreate(Bundle saved) {
        super.onCreate(saved);
        renderer = new Renderer(this, this::fromTv);
        player = new Player(main, renderer::send, () -> toast("Stream unavailable. Retry from the ESP."));
        controls = new Controls(renderer::send, renderer::moveFocus);
        FrameLayout root = new FrameLayout(this);
        root.addView(renderer.view);
        overlay = new LinearLayout(this);
        overlay.setBackgroundColor(Color.rgb(15,22,34));
        overlay.setGravity(Gravity.CENTER);
        overlay.setVisibility(View.GONE);
        image = new ImageView(this);
        int size = (int) (232 * getResources().getDisplayMetrics().density);
        overlay.addView(image, size, size);
        LinearLayout text = new LinearLayout(this);
        text.setOrientation(LinearLayout.VERTICAL);
        text.setPadding(size / 6, 0, 0, 0);
        heading = label(text, 28, 0xffffac84);
        info = label(text, 19, Color.WHITE);
        actions = label(text, 15, 0xffc7d7e8);
        overlay.addView(text, new LinearLayout.LayoutParams(size * 2, -2));
        root.addView(overlay);
        setContentView(root);
        getSystemService(InputManager.class).registerInputDeviceListener(controls, main);
    }

    private TextView label(LinearLayout container, int size, int color) {
        TextView view = new TextView(this);
        view.setTextSize(size);
        view.setTextColor(color);
        view.setPadding(0, 12, 0, 12);
        container.addView(view);
        return view;
    }

    private void toast(String message) {
        Toast.makeText(this, message, Toast.LENGTH_LONG).show();
    }

    @SuppressWarnings("deprecation")
    private Lan findLan() {
        ConnectivityManager manager = getSystemService(ConnectivityManager.class);
        // Include offline networks that Android does not select as the default internet route.
        Network[] networks = manager.getAllNetworks();
        singleNetwork = networks.length == 1;
        for (Network network : networks) {
            NetworkCapabilities caps = manager.getNetworkCapabilities(network);
            LinkProperties props = manager.getLinkProperties(network);
            if (caps == null || props == null || caps.hasTransport(NetworkCapabilities.TRANSPORT_VPN)
                    || !(caps.hasTransport(NetworkCapabilities.TRANSPORT_WIFI)
                    || caps.hasTransport(NetworkCapabilities.TRANSPORT_ETHERNET))) continue;
            for (LinkAddress link : props.getLinkAddresses()) {
                if (link.getAddress() instanceof Inet4Address ip && ip.isSiteLocalAddress())
                    return new Lan(network, ip);
            }
        }
        return null;
    }

    private void connect(Lan current) {
        disconnect();
        lan = current;
        if (current == null) return;
        Bridge session = new Bridge(SystemClock::elapsedRealtime,
                json -> main.post(() -> {
                    if (lan == current) renderer.send(json);
                }), stream -> main.post(() -> {
                    if (lan != current || visible() || !bridge.active(stream)) return;
                    offer = stream;
                    offerUntil = SystemClock.elapsedRealtime() + 30000;
                    show();
                }));
        bridge = session;
        if (state != null) session.updateState(state);
        new Thread(() -> {
            try {
                LanServer next = new LanServer(current.address, LanServer.PORT, getAssets()::open, session);
                main.post(() -> {
                    if (lan != current) {
                        next.close();
                        return;
                    }
                    server = next;
                    discovery = PairingDiscovery.forNetwork(
                            getApplicationContext(), current.network, main::post);
                });
            } catch (IOException | SecurityException unavailable) {
                main.post(() -> { if (lan == current) disconnect(); });
            }
        }, "lan-bind").start();
    }

    private void disconnect() {
        lan = null;
        player.clear();
        hide();
        if (server != null) server.close();
        server = null;
        discovery = null;
        bridge = null;
    }

    private final Runnable ticker = this::tick;

    private void tick() {
        if (!running) return;
        Lan current = findLan();
        if (!Objects.equals(lan, current) || (server != null && !server.isOpen())) connect(current);
        if (bridge != null) {
            bridge.expire();
            player.tick(bridge);
        }
        if (visible()) refresh();
        main.postDelayed(ticker, 1000);
    }

    private void fromTv(String json) {
        try {
            JsonObject event = Wire.parse(json);
            String type = Wire.string(event, "type");
            if ("state".equals(type)) {
                state = json;
                if (bridge != null) bridge.updateState(json);
            } else if ("request".equals(type)) {
                if (bridge != null) bridge.enqueue(event);
                if ("player".equals(Wire.string(event, "action"))) player.command(event);
            }
        } catch (IOException | IllegalArgumentException ignored) {}
    }

    private boolean visible() { return overlay.getVisibility() == View.VISIBLE; }

    private void show() {
        overlay.setVisibility(View.VISIBLE);
        refresh();
    }

    private void hide() {
        if (discovery != null) discovery.setVisible(false);
        overlay.setVisibility(View.GONE);
        offer = null;
        comparison = shownCode = null;
        image.setImageBitmap(null);
    }

    private Bitmap qr(String text) {
        try {
            BitMatrix matrix = new QRCodeWriter().encode(text, BarcodeFormat.QR_CODE, 480, 480);
            int[] pixels = new int[480 * 480];
            for (int y = 0; y < 480; y++) for (int x = 0; x < 480; x++)
                pixels[y * 480 + x] = matrix.get(x, y) ? Color.BLACK : Color.WHITE;
            return Bitmap.createBitmap(pixels, 480, 480, Bitmap.Config.ARGB_8888);
        } catch (com.google.zxing.WriterException error) { return null; }
    }

    private void refresh() {
        image.setVisibility(View.GONE);
        if (offer != null) {
            if (discovery != null) discovery.setVisible(false);
            if (!bridge.active(offer) || SystemClock.elapsedRealtime() >= offerUntil) { hide(); return; }
            heading.setText("Play audio from this device?");
            info.setText("Experimental LAN stream\n" + offer.peer().getHostAddress() +
                    "\nOnly approve a track you requested.");
            actions.setText("OK   Play       Back   Decline");
            return;
        }
        Bridge.Panel panel = bridge.panel();
        comparison = panel.compare();
        // Older NSD implementations publish on every network and cannot be scoped.
        boolean scoped = Build.VERSION.SDK_INT >= 33 || singleNetwork;
        discovery.setVisible(resumed && scoped && server.isOpen()
                && comparison == null && panel.code() != null);
        if (comparison != null) {
            heading.setText(Bridge.ESP_NAME.equals(panel.name())
                    ? "Allow ESP input and SD downloads?" : "Allow this controller?");
            info.setText(panel.name() + "   ·   Input, files and RSSI samples\nMatch these characters   " + comparison +
                    "\nExpires in " + panel.seconds() + " seconds");
            actions.setText("OK   Allow       Back   Deny");
        } else if (panel.code() != null) {
            heading.setText("Pair a phone or ESP");
            String url = "http://" + server.host + "/";
            if (!panel.code().equals(shownCode)) {
                shownCode = panel.code();
                image.setImageBitmap(qr(url + "#code=" + shownCode));
            }
            image.setVisibility(View.VISIBLE);
            info.setText("Scan or open on this LAN\n" + url + "\n\nCode   " + shownCode +
                    "     ·     " + panel.seconds() + " s\n" + panel.sessions() + " connected");
            actions.setText("Left   Revoke all       Back   Close");
        } else {
            heading.setText("Pairing closed");
            info.setText("Request another code to try again.");
            actions.setText("OK   New code       Left   Revoke all       Back   Close");
        }
    }

    private void navigate(String key) {
        if (visible()) {
            if (key.equals("back") || key.equals("menu")) {
                bridge.cancel();
                hide();
            } else if (key.equals("left") && comparison == null && offer == null) {
                bridge.revokeAll();
                player.clear();
                hide();
                toast("All controllers disconnected");
            } else if (key.equals("ok")) {
                if (offer != null) {
                    if (bridge.active(offer) && SystemClock.elapsedRealtime() < offerUntil)
                        player.select(lan.network, offer);
                    hide();
                } else if (comparison != null && bridge.approve(comparison)) {
                    hide();
                    toast("Controller approved");
                } else {
                    if (bridge.panel().seconds() == 0) bridge.open();
                    refresh();
                }
            }
        } else if (key.equals("menu")) {
            if (server == null || !server.isOpen()) toast("Connect to a private Wi-Fi or Ethernet LAN, then retry.");
            else { bridge.open(); show(); }
        } else if (!player.control(key)) {
            renderer.send("{\"v\":1,\"type\":\"input\",\"key\":\"" + key + "\"}");
        }
    }

    private final Runnable longSelect = () -> {
        holding = false;
        navigate("menu");
    };

    @Override public boolean dispatchKeyEvent(KeyEvent event) {
        String key = Controls.key(event.getKeyCode());
        if (!visible() && controls.button(event)) return true;
        if (key.isEmpty()) return super.dispatchKeyEvent(event);
        boolean down = event.getAction() == KeyEvent.ACTION_DOWN;
        if (key.equals("ok")) {
            if (down && event.getRepeatCount() == 0) {
                holding = true;
                if (!visible()) main.postDelayed(longSelect, 750);
            } else if (!down) {
                main.removeCallbacks(longSelect);
                if (holding && !event.isCanceled()) navigate("ok");
                holding = false;
            }
        } else if (down && (event.getRepeatCount() == 0 || "up down left right".contains(key))) {
            navigate(key);
        }
        return true;
    }

    @Override public boolean dispatchGenericMotionEvent(MotionEvent event) {
        return (!visible() && controls.motion(event)) || super.dispatchGenericMotionEvent(event);
    }

    @Override protected void onActivityResult(int request, int result, Intent data) {
        super.onActivityResult(request, result, data);
        if (request == 1) renderer.files(result == RESULT_OK ? data : null);
    }

    @Override protected void onStart() {
        super.onStart();
        running = true;
        renderer.view.onResume();
        tick();
    }

    @Override protected void onResume() {
        super.onResume();
        resumed = true;
        if (visible()) refresh();
    }

    @Override protected void onPause() {
        resumed = false;
        if (discovery != null) discovery.setVisible(false);
        super.onPause();
    }

    @Override protected void onStop() {
        running = holding = false;
        main.removeCallbacks(ticker);
        main.removeCallbacks(longSelect);
        disconnect();
        renderer.view.onPause();
        super.onStop();
    }

    @Override protected void onDestroy() {
        getSystemService(InputManager.class).unregisterInputDeviceListener(controls);
        renderer.destroy();
        super.onDestroy();
    }
}
