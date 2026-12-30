package org.flippercast.tv;

import android.content.Context;
import android.net.Network;
import android.net.nsd.NsdManager;
import android.net.nsd.NsdManager.RegistrationListener;
import android.net.nsd.NsdServiceInfo;
import android.os.Build;
import java.util.concurrent.Executor;

/** One bound LAN server. All state changes run on the main thread. */
final class PairingDiscovery {
    interface Registrar {
        void register(RegistrationListener listener);
        void unregister(RegistrationListener listener);
    }

    private final Registrar registrar;
    private final Executor main;
    private Attempt current;

    static PairingDiscovery forNetwork(Context app, Network network, Executor main) {
        return new PairingDiscovery(new Registrar() {
            @Override public void register(RegistrationListener listener) {
                NsdServiceInfo service = new NsdServiceInfo();
                service.setServiceName("FlipperCast TV");
                service.setServiceType("_flippercast._tcp");
                service.setPort(LanServer.PORT);
                if (Build.VERSION.SDK_INT >= 33) service.setNetwork(network);
                app.getSystemService(NsdManager.class).registerService(
                        service, NsdManager.PROTOCOL_DNS_SD, listener);
            }

            @Override public void unregister(RegistrationListener listener) {
                app.getSystemService(NsdManager.class).unregisterService(listener);
            }
        }, main);
    }

    PairingDiscovery(Registrar registrar, Executor main) {
        this.registrar = registrar;
        this.main = main;
    }

    void setVisible(boolean visible) {
        if (visible == (current != null)) return;
        if (visible) {
            // Keep a failed attempt until the panel closes. Never retry every UI tick.
            current = new Attempt();
            try {
                registrar.register(current);
            } catch (RuntimeException unavailable) {
                current.finished = true;
            }
        } else {
            Attempt closing = current;
            current = null;
            closing.stop();
        }
    }

    // Each listener owns only its own registration, even across a rapid close/reopen.
    private final class Attempt implements RegistrationListener {
        private boolean finished;
        private boolean stopping;
        private boolean registered;
        private boolean retried;

        void stop() {
            if (finished || stopping) return;
            try {
                registrar.unregister(this);
                stopping = true;
            } catch (RuntimeException unavailable) {
                // Pending registrations retry on late success. For a known active
                // service, allow one more attempt without blocking the UI in a loop.
                if (registered && !retried) {
                    retried = true;
                    main.execute(this::stop);
                }
            }
        }

        @Override public void onServiceRegistered(NsdServiceInfo service) {
            main.execute(() -> {
                registered = true;
                if (current != this) stop();
            });
        }

        @Override public void onRegistrationFailed(NsdServiceInfo service, int error) {
            finish();
        }

        @Override public void onServiceUnregistered(NsdServiceInfo service) {
            finish();
        }

        @Override public void onUnregistrationFailed(NsdServiceInfo service, int error) {
            finish();
        }

        private void finish() {
            main.execute(() -> finished = true);
        }
    }
}
